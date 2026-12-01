"""Repairs. A scheduled thermostat whose entity is gone from Home Assistant (docs/decisions.md,
"Scheduled thermostats"), answered from Settings → Repairs: forget it, or keep it (an entity made
again with the same id). And the old attributes of the *Planned preset* sensor: a warning
lists the automations and the scripts that read them (#125).

The issues themselves are raised and closed by the runtime.
"""

from __future__ import annotations

import re
from typing import Any

from homeassistant.components.repairs import RepairsFlow
from homeassistant.core import HomeAssistant, callback
from homeassistant.data_entry_flow import FlowResult
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN

MISSING = "missing"


@callback
def raise_missing(hass: HomeAssistant, entity_id: str) -> None:
    ir.async_create_issue(
        hass, DOMAIN, f"{MISSING}_{entity_id}", is_fixable=True, is_persistent=False,
        severity=ir.IssueSeverity.WARNING, translation_key=MISSING,
        translation_placeholders={"entity_id": entity_id}, data={"entity_id": entity_id},
    )


@callback
def close_missing(hass: HomeAssistant, entity_id: str) -> None:
    ir.async_delete_issue(hass, DOMAIN, f"{MISSING}_{entity_id}")


DEPRECATED_ATTRIBUTES_ISSUE = "deprecated_planned_preset_attributes"
# The attributes of the *Planned preset* sensor that go away (#125, docs/decisions.md, "Entities")
DEPRECATED_ATTRIBUTES = frozenset({"next_preset", "next_start", "target", "temperatures"})
# An attribute read in a template: attributes.x, attributes['x'], attributes.get('x'), state_attr(…, 'x')
_READ_IN_TEMPLATE = re.compile(
    r"""attributes(?:\.get\(\s*|\[\s*)?['"]?\.?(\w+)|state_attr\(\s*['"][\w.]+['"]\s*,\s*['"](\w+)['"]""")


def raw_configs(hass: HomeAssistant, sensors: list[str]) -> dict[str, Any]:
    """{automation or script: its configuration}, for those that use one of the sensors."""
    from homeassistant.components.automation import automations_with_entity
    from homeassistant.components.script import scripts_with_entity

    configs = {}
    for domain, users_of in (("automation", automations_with_entity), ("script", scripts_with_entity)):
        component = hass.data.get(domain)
        for sensor in sensors:
            for user in users_of(hass, sensor):
                entity = component.get_entity(user) if component is not None else None
                configs[user] = getattr(entity, "raw_config", None) or {}
    return configs


def deprecated_attributes_read(config: Any) -> set[str]:
    """The deprecated attributes a configuration reads: in a trigger or a condition
    (`attribute:`), or in a template. A service call's `target:` is not an attribute."""
    if isinstance(config, dict):
        found = {config["attribute"]} & DEPRECATED_ATTRIBUTES if isinstance(config.get("attribute"), str) else set()
        return found.union(*(deprecated_attributes_read(value) for value in config.values()))
    if isinstance(config, list):
        return set().union(*(deprecated_attributes_read(value) for value in config))
    if isinstance(config, str):
        return {name for match in _READ_IN_TEMPLATE.findall(config) for name in match} & DEPRECATED_ATTRIBUTES
    return set()


@callback
def check_planned_preset(hass: HomeAssistant, sensors: list[str]) -> None:
    """A warning while an automation or a script reads a deprecated attribute of an enabled
    *Planned preset* sensor (`sensors`). The sensor itself stays."""
    users = {user: read for user, config in raw_configs(hass, sensors).items()
             if (read := deprecated_attributes_read(config))}
    if not users:
        ir.async_delete_issue(hass, DOMAIN, DEPRECATED_ATTRIBUTES_ISSUE)
        return
    # Created again with the same id: the issue keeps the user's *Ignore*
    ir.async_create_issue(
        hass, DOMAIN, DEPRECATED_ATTRIBUTES_ISSUE, is_fixable=False, is_persistent=False,
        severity=ir.IssueSeverity.WARNING, translation_key=DEPRECATED_ATTRIBUTES_ISSUE,
        translation_placeholders={"users": "\n".join(
            f"- {user}: {', '.join(sorted(read))}" for user, read in sorted(users.items()))},
    )


class MissingFlow(RepairsFlow):
    """A menu of what to do with a thermostat whose entity is gone."""

    def __init__(self, entity_id: str) -> None:
        self.entity_id = entity_id

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        return self.async_show_menu(
            step_id="init", menu_options=["forget", "keep"], description_placeholders={"entity_id": self.entity_id},
        )

    async def async_step_forget(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        from .services import loaded_runtime  # the integration's runtime, once loaded

        runtime = loaded_runtime(self.hass)
        if self.entity_id in runtime.installation.thermostats:
            await runtime.registry.forget(self.entity_id)
        return self.async_create_entry(data={})

    async def async_step_keep(self, user_input: dict[str, Any] | None = None) -> FlowResult:
        close_missing(self.hass, self.entity_id)  # asked again at the next start
        return self.async_create_entry(data={})


async def async_create_fix_flow(hass: HomeAssistant, issue_id: str, data: dict[str, Any] | None) -> RepairsFlow:
    return MissingFlow((data or {})["entity_id"])
