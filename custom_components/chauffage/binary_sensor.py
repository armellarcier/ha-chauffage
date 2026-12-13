"""Per-thermostat binary sensors, created and removed with the scheduled thermostats:

- *Override*: on while the thermostat has an override; its attributes say what (its target, the
  preset it was set to) and until when. Unavailable while the thermostat is paused.
- *Not following its schedule* (#118): on while the thermostat doesn't follow its schedule; its
  attributes say what Chauffage expects, what the thermostat does, why when it says it, and since
  when. It reads the value the card shows (Following), so that an automation can tell someone.
  Off while the thermostat is paused (#218): Chauffage asks nothing of it, and Home Assistant's
  Maintenance dashboard lists an unavailable problem sensor as an error.
"""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorDeviceClass, BinarySensorEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from . import ChauffageConfigEntry
from .const import NOT_FOLLOWING_KEY, OVERRIDE_KEY
from .entity import ThermostatSensorEntity, async_follow_thermostats


async def async_setup_entry(
    hass: HomeAssistant, entry: ChauffageConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_follow_thermostats(hass, entry, async_add_entities,
                             lambda runtime, climate: [OverrideSensor(runtime, climate),
                                                       NotFollowingSensor(runtime, climate)])


class OverrideSensor(ThermostatSensorEntity, BinarySensorEntity):
    key = OVERRIDE_KEY

    @property
    def is_on(self) -> bool:
        return self.climate in self.runtime.installation.overrides

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return self.runtime.overrides.info(self.climate)


class NotFollowingSensor(ThermostatSensorEntity, BinarySensorEntity):
    key = NOT_FOLLOWING_KEY
    _attr_device_class = BinarySensorDeviceClass.PROBLEM

    @property
    def available(self) -> bool:
        """Paused too: Following has nothing to say of a paused thermostat, so the sensor is off."""
        return True

    @property
    def is_on(self) -> bool:
        return self.runtime.following.of(self.climate) is not None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        return dict(self.runtime.following.of(self.climate) or {})
