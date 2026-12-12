"""Whether a thermostat follows its schedule (#118): what it shows, against what Chauffage expects
(docs/decisions.md, "A thermostat that doesn't follow its schedule")."""

from __future__ import annotations

from collections.abc import Iterable
from datetime import datetime, timedelta
from typing import Any

from ..const import OFF
from .target import Target
from .thermostat import IGNORED_STATES, Thermostat, ignored, left_alone_on_purpose
from .timeline import parse_datetime

# A battery valve may apply a command an hour late: a command sent since less than that is waited
# for, and the thermostat is not said to not follow its schedule meanwhile. Not an option
# The same hour for a thermostat left alone (unavailable, not ready): no warning at Home Assistant's
# start
WAIT_FOR_COMMAND = timedelta(hours=1)


def waits_for_command(sent: Iterable[Any], now: datetime) -> bool:
    """A command not applied yet (the ISO dates of sending) was sent less than an hour ago."""
    limit = now - WAIT_FOR_COMMAND
    return any((when := parse_datetime(date)) is not None and when > limit for date in sent)


def not_ready_cause(thermostat: Thermostat, since: datetime, now: datetime) -> str | None:
    """Why Chauffage leaves a thermostat alone, once it has been so for an hour (`since`: when its
    state last changed): "unavailable" (unavailable or unknown) or "not_ready" (it shows no known
    state yet, or says it is not ready). None before an hour, as at Home Assistant's start, and
    for a thermostat left alone on purpose (turned off when Chauffage doesn't control its HVAC
    mode)."""
    if since > now - WAIT_FOR_COMMAND or left_alone_on_purpose(thermostat):
        return None
    if thermostat.state in IGNORED_STATES:
        return "unavailable"
    return "not_ready" if not thermostat.ready else None


def does_not_follow(expected: Target | None, thermostat: Thermostat | None, cause: str | None,
                    sent: Iterable[Any], now: datetime, shown_hvac_mode: str | None = None) -> bool:
    """The thermostat doesn't follow its schedule: it doesn't show what Chauffage expects (its
    override, else its slot: `expected`, as it is sent), and no command to it is waited for. A
    thermostat that says why it protects itself or is left alone (`cause`: a VTherm's open window,
    its central frost protection) doesn't follow it either, although it is read as it was asked,
    unless its schedule asks off and it shows off (`shown_hvac_mode`).
    Nothing is expected from a thermostat without a slot now, nor from one left alone for no
    known cause (unavailable, not ready)."""
    if expected is None or thermostat is None:
        return False
    if cause is not None:
        return not (expected.get("hvac_mode") == OFF and shown_hvac_mode == OFF)
    if ignored(thermostat):
        return False
    return not expected.followed_by(thermostat) and not waits_for_command(sent, now)
