"""The layers of the active schedule: their conditions are tracked, and the thermostats follow the
layers that apply (docs/decisions.md, "Layers")."""

from __future__ import annotations

from collections.abc import Callable
import copy
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.core import callback
from homeassistant.exceptions import TemplateError
from homeassistant.helpers.template import Template, result_as_boolean

from ..const import EVENT_LAYER_ENDED, EVENT_LAYER_STARTED
from ..domain.plan import Forced
from ..storage import schema
from ..storage.schema import InvalidData

if TYPE_CHECKING:
    from .runtime import ChauffageRuntime

_LOGGER = logging.getLogger(__name__)


class Layers:
    def __init__(self, runtime: ChauffageRuntime) -> None:
        self._runtime = runtime
        self._unsub: Callable[[], None] | None = None
        self.applying: tuple[str, ...] = ()  # the active schedule's layers that apply, top first

    async def set(self, schedule_id: str, layers: Any) -> list[dict[str, Any]]:
        """A schedule's layers, top first (see schema.normalize_layers). A layer removed loses its
        weeks. The thermostats follow the layers of the active schedule at once."""
        installation = self._runtime.installation
        current_layers = installation.layers(schedule_id)
        if current_layers is None:
            raise InvalidData(f"unknown schedule: {schedule_id}")
        current = {layer["id"] for layer in current_layers}
        normalized = schema.normalize_layers(layers, current, installation.layer_ids)
        for layer in normalized:
            if layer["condition"] is not None:
                try:
                    Template(layer["condition"], self._runtime.hass).ensure_valid()
                except TemplateError as err:
                    raise InvalidData(f"{layer['name']}: invalid template: {err}") from err
        installation.drop_layer_weeks(current - {layer["id"] for layer in normalized})
        next(s for s in installation.schedules if s["id"] == schedule_id)["layers"] = normalized
        installation.revision += 1
        installation.changed()
        if schedule_id == installation.active_schedule:
            self.track()
            await self.follow(force=True)
        return copy.deepcopy(normalized)

    @callback
    def track(self) -> None:
        """Watches the entities (and the time) the conditions of the active schedule's layers
        depend on."""
        self.stop()

        @callback
        def changed() -> None:
            runtime = self._runtime
            runtime.entry.async_create_task(runtime.hass, self.follow(), "chauffage layers")

        self._unsub = self._runtime.rules.track_templates(
            [layer["condition"] for layer in self._active() if layer["enabled"] and layer["condition"]], changed)

    @callback
    def stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None

    @callback
    def restart(self) -> None:
        """Another schedule is active, or Home Assistant started: its layers, without sending
        anything (the caller does)."""
        self.track()
        self.applying = self._that_apply()

    async def follow(self, force: bool = False) -> None:
        """The thermostats follow the layers that apply now, when they changed (or `force`)."""
        runtime = self._runtime
        applying = self._that_apply()
        if applying == self.applying and not force:
            return
        before, self.applying = self.applying, applying
        runtime.installation.notify()
        names = {layer["id"]: layer["name"] for layer in self._active()}
        schedule, select = runtime.installation.active_schedule, runtime.read_model.schedule_select()
        for event, layer_ids in ((EVENT_LAYER_ENDED, set(before) - set(applying)), (EVENT_LAYER_STARTED, set(applying) - set(before))):
            for layer_id in sorted(layer_ids):
                name = names.get(layer_id, layer_id)
                _LOGGER.info("Layer %s %s", name, "started" if event == EVENT_LAYER_STARTED else "ended")
                runtime.hass.bus.async_fire(event, {"layer": layer_id, "layer_name": name, "schedule": schedule, "entity_id": select})
        what = ", ".join(names[layer_id] for layer_id in applying) or "none"
        await runtime.scheduler.apply(Forced(f"layers applying: {what}"))

    def _active(self) -> list[dict[str, Any]]:
        installation = self._runtime.installation
        return installation.layers(installation.active_schedule) or []

    def _that_apply(self) -> tuple[str, ...]:
        return tuple(layer["id"] for layer in self._active() if self._applies(layer))

    def _applies(self, layer: dict[str, Any]) -> bool:
        """Enabled, and its condition true (no condition: always). A condition that fails does
        not apply."""
        if not layer["enabled"]:
            return False
        if layer["condition"] is None:
            return True
        try:
            return result_as_boolean(Template(layer["condition"], self._runtime.hass).async_render(parse_result=False))
        except TemplateError as err:
            _LOGGER.warning("Layer %s: %s", layer["name"], err)
            return False
