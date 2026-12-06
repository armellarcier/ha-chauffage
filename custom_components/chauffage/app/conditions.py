"""The condition of each thermostat: a template, tracked. While it is false, the thermostat follows
its condition's preset instead of its week; a change of the outcome sets it at once
(docs/decisions.md, "Conditions")."""

from __future__ import annotations

from collections.abc import Callable
import logging
from typing import TYPE_CHECKING, Any

from homeassistant.core import callback
from homeassistant.exceptions import TemplateError
from homeassistant.helpers.template import Template, result_as_boolean

from ..domain.plan import Realign
from ..storage import schema
from ..storage.schema import InvalidData

if TYPE_CHECKING:
    from .runtime import ChauffageRuntime

_LOGGER = logging.getLogger(__name__)


class Conditions:
    def __init__(self, runtime: ChauffageRuntime) -> None:
        self._runtime = runtime
        self._unsub: Callable[[], None] | None = None
        self.held: dict[str, str] = {}  # {thermostat: preset} whose condition is false now
        self.errors: dict[str, str] = {}  # {thermostat: error} whose template fails now

    async def set(self, entity_id: str, condition: Any) -> None:
        """A thermostat's new condition (None, or an empty template: none). It applies at once."""
        installation = self._runtime.installation
        if entity_id not in installation.scheduled:
            raise InvalidData(f"not scheduled: {entity_id}")
        normalized = schema.condition(condition, installation.preset_ids)
        if normalized is not None:
            try:
                Template(normalized["template"], self._runtime.hass).ensure_valid()
            except TemplateError as err:
                raise InvalidData(f"invalid template: {err}") from err
        installation.set_condition(entity_id, normalized)
        installation.changed()
        self.track()
        await self.follow()

    @callback
    def track(self) -> None:
        """Watches the entities (and the time) the templates of the conditions depend on."""
        self.stop()

        @callback
        def changed() -> None:
            runtime = self._runtime
            runtime.entry.async_create_task(runtime.hass, self.follow(), "chauffage conditions")

        templates = [c["template"] for c in self._runtime.installation.conditions.values()]
        self._unsub = self._runtime.rules.track_templates(templates, changed)

    @callback
    def stop(self) -> None:
        if self._unsub:
            self._unsub()
            self._unsub = None

    def _evaluate(self) -> tuple[dict[str, str], dict[str, str]]:
        """(held, errors) now. A template that fails holds nothing: the thermostat follows its
        week."""
        held, errors = {}, {}
        for entity_id, condition in self._runtime.installation.conditions.items():
            try:
                text = Template(condition["template"], self._runtime.hass).async_render(parse_result=False)
            except TemplateError as err:
                errors[entity_id] = str(err)
                continue
            if not result_as_boolean(text):
                held[entity_id] = condition["preset"]
        return held, errors

    async def follow(self, apply: bool = True) -> None:
        """Sets the thermostats whose outcome changed: to their condition's preset, or back to
        their slot. `apply`: False when HA starts, every thermostat is set right after."""
        runtime = self._runtime
        held, errors = self._evaluate()
        for entity_id, error in errors.items():
            if self.errors.get(entity_id) != error:
                _LOGGER.warning("Condition of %s: %s", entity_id, error)
        changed = {e for e in held.keys() | self.held.keys() if held.get(e) != self.held.get(e)}
        notify = changed or errors != self.errors
        self.held, self.errors = held, errors
        if notify:
            runtime.installation.notify()
        if not apply:
            return
        false = frozenset(e for e in changed if e in held)
        true = frozenset(changed - false)
        if false:
            await runtime.scheduler.apply(Realign(false, "condition false"))
        if true:
            await runtime.scheduler.apply(Realign(true, "condition true"))
