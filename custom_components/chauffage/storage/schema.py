"""Validates the data the card and the services send, builds the domain objects from it, and
builds the stored data. Nothing here imports Home Assistant. Vocabulary: docs/glossary.md.

The stored data, as plain JSON-compatible dictionaries:

    schedules:       [{"id": "normal", "name": "Normal", "layers": [layer, …]}, …]   renaming a
                     schedule keeps its id; its layers, top first:
                     {"id": "office_occupied", "name": "Office occupied", "enabled": True,
                      "condition": "{{ … }}" | None}: a layer applies while it is enabled and
                     its condition is true (None: always); its id is unique among all layers
    active_schedule: "normal"
    presets:         [{"id": "comfort", "name": "Confort", "color": "#f57c00", "temperature": 20.0,
                       "cool_temperature": 25.0 (optional), "cool_color": "#0288d1" (optional)}, …]
                     "temperature" is the default when heating, for thermostats driven by
                     temperatures, and "cool_temperature" the default when cooling (#91). Either
                     can be empty ("temperature": None, no "cool_temperature"), not both: a
                     preset is only used in the HVAC modes it has a value for (Preset.value_on).
                     "cool_color" is the color of the preset's cooling slots, when the user chose
                     one: without it, the card derives a cool shade from "color" (#91)
    thermostats:     {climate entity id: scheduled thermostat}, the thermostats Chauffage knows
                     (docs/decisions.md, "Scheduled thermostats"):
        paused:              True: kept, not controlled
        weeks:               {schedule id: [7 days, Monday first]}, one per schedule once it is
                             scheduled ({}: not scheduled); a day is a list of
                             [start "HH:MM", preset id] or [start, preset id, settings] slots,
                             the first one at "00:00"; two slots alike in a row stay two
                             slots. The settings are what the slot sets besides
                             its preset (#91): its HVAC mode ("hvac_mode"), and the fan and the
                             vanes of an air conditioner. The slot chooses the HVAC mode: "heat",
                             "cool" or "heat_cool" with a preset (the preset says how warm, for
                             that HVAC mode), "off", "fan_only", "dry" or "auto" without one
                             ([start, None, {"hvac_mode": "off"}]). An off slot sets nothing
                             else; the other slots without a preset may set the fan and the
                             vanes. A slot on a preset that says no HVAC mode (a week stored
                             before #91) is read as heat on an air conditioner that heats and
                             cools, as cool on one that only cools, and carries none on a
                             heater (slot.slot_hvac_mode)
        layer_weeks:         {layer id: [7 days]}, the thermostat's week in a layer (none:
                             the layer leaves it alone); a slot without a preset nor settings
                             is a gap, where the layer below shows through (layers.is_gap)
        mapping:             {preset id: value}, what a preset means for this thermostat, only
                             what was set by hand: the rest is the preset's default
                             (Preset.value_on). A value is
                             a partial state of the thermostat, as a scene holds it (#91). When
                             the thermostat heats: {"preset_mode": "comfort"} or
                             {"temperature": 20.5}, never both. When it cools: an optional
                             "cool_temperature". Then "fan_mode", "swing_mode" and
                             "swing_horizontal_mode". No "hvac_mode": the slot chooses it
        preset_temperatures: {climate preset: temperature} last seen on the thermostat, while it
                             did not cool
        cool_preset_temperatures: the same, last seen while it cooled (optional: none before
                             it cooled on one of its presets)
        own_settings:        {"fan_mode": "auto", …}: the fan and the vanes the thermostat had
                             before a slot or an override chose others, to give back by the next
                             one that chooses none (optional: none to give back)
        hvac_mode_control:   True or False: whether Chauffage controls the thermostat's HVAC
                             mode (#159), whatever the house's setting says (optional: absent,
                             the thermostat follows the house). Without control, its slots and
                             its override hold no HVAC mode
        name:                the name chosen in the panel (#200), as the `name` option of a card
                             (Home Assistant's `entity_name` selector): a text, or pieces that
                             Home Assistant composes on the climate entity, such as
                             [{"type": "area"}, {"type": "text", "text": "nord"}] (optional:
                             absent, the cards show the climate's own name)
        revision:            increases on every change of its weeks: a card saves against it, so
                             that two cards cannot overwrite each other's changes
    renamed:         {former climate entity id: current one}: a thermostat renamed in Home
                     Assistant, for the cards whose configuration still holds the former id
    overrides:       {climate entity id: {"target": {"temperature": 21.5} | {"preset_mode": "boost"}
                                                    | {"hvac_mode": "off"} (alone: an off
                                                    override sets nothing else) | …,
                                          "preset": "comfort" (optional), "start": ISO datetime,
                                          "end": ISO datetime,
                                          "ends_at": "duration" | "next_slot" |
                                                    "no_next_slot" (optional)}}: the target
                     is what the thermostat is set to; "preset", the Chauffage preset picked
                     (card, service), which the target means on this thermostat (none for a change
                     by hand); "ends_at", the rule that chose the end when Chauffage computed
                     it: after the override duration, at the next slot, or a week later as no
                     slot changes its target (none once a person picks the end, nor before #83)
    pending:         {climate entity id: [{"target": {"temperature": 20.0} | {"preset_mode": "comfort"},
                                           "sent": ISO datetime}, …]}: commands sent that the
                     thermostat does not show yet, oldest first (a battery valve applies them
                     late); dropped once shown, or after a day
    revision:        increases on every change of the schedules or weeks; the card saves the
                     list of schedules against it so that two editors cannot overwrite each other
    rules:           [{"template": "{{ … }}", "schedule": "away" | None}, …]   activation rules, in
                     order: the first that applies gives the schedule; with a schedule, the rule
                     applies while its template is true; without (None), its template gives the
                     schedule (an id or a name) and the rule applies when it names one
    default_schedule: "normal" | None   the schedule when no rule is true (None: no change)
    rules_choice:    the schedule the rules chose last (None: none); a schedule chosen by hand
                     stays until this changes
"""

from __future__ import annotations

import re
import unicodedata
from typing import Any

from ..const import (
    AIR_KEYS,
    DEFAULT_PRESET_COLOR,
    DEFAULT_PRESET_TEMPERATURE,
    DEFAULT_PRESETS,
    DURATION,
    NEXT_SLOT,
    NO_NEXT_SLOT,
    NO_PRESET_MODES,
    OFF,
    PRESET_NAMES,
    SLOT_HVAC_MODES,
)
from ..domain.preset import Preset
from ..domain.slot import Day, Slot, Week
from ..domain.target import Target

OVERRIDE_ENDS = (DURATION, NEXT_SLOT, NO_NEXT_SLOT)  # the rules that choose the end of an override
HHMM = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
DEFAULT_DAY = [["00:00", "eco"]]
COLOR = re.compile(r"^#[0-9a-fA-F]{6}$")
# The pieces of a name that Home Assistant composes on an entity, besides a text (its frontend's
# `entity_name` selector, #200)
NAME_PIECES = ("floor", "area", "parent_device", "device", "entity")

# How each attribute the card or a service sends is read. A slot's settings: everything but the
# setpoint, which its preset gives (its HVAC mode, the fan and the vanes, #91)
SETTING_KEYS = {"hvac_mode": str, **dict.fromkeys(AIR_KEYS, str)}
# A preset's value on a thermostat: "preset_mode" or "temperature" when the thermostat heats,
# "cool_temperature" when it cools (sent as the temperature in cool), the fan and the vanes
VALUE_KEYS = {"preset_mode": str, "temperature": float, "cool_temperature": float, **dict.fromkeys(AIR_KEYS, str)}
# The target of an override or of a command: it also sets the HVAC mode (a thermostat turned off
# by hand, chauffage.set_override), and holds what its preset means in each HVAC mode: its climate
# preset when cooling, its range in heat/cool
TARGET_KEYS = {**VALUE_KEYS, "cool_preset_mode": str, "target_temp_low": float, "target_temp_high": float,
               "hvac_mode": str}


class InvalidData(ValueError):
    """Data that does not follow the stored format (see above)."""


def slug(name: str) -> str:
    """Id from a name: "Vacances d'été" → "vacances_d_ete"."""
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "_", ascii_name.lower()).strip("_") or "schedule"


def unique_id(name: str, taken: set[str]) -> str:
    """An id from a name, not in `taken`: "Away" → "away", or "away_2" if taken."""
    base = new_id = slug(name)
    n = 2
    while new_id in taken:
        new_id = f"{base}_{n}"
        n += 1
    return new_id


def attributes(raw: Any, keys: dict[str, type], what: str) -> dict[str, Any]:
    """The known attributes (`keys`: how each one is read), read, in the order of `keys`."""
    if not isinstance(raw, dict):
        raise InvalidData(f"{what} must be a dictionary")
    unknown = set(raw) - set(keys)
    if unknown:
        raise InvalidData(f"unknown attributes in {what}: {sorted(unknown)}")
    out: dict[str, Any] = {}
    for key, read in keys.items():
        if key not in raw:
            continue
        try:
            value = read(raw[key])
        except (TypeError, ValueError) as err:
            raise InvalidData(f"invalid {key}") from err
        if read is str and not value:
            raise InvalidData(f"invalid {key}")
        out[key] = value
    return out


def thermostat_name(raw: Any) -> str | dict[str, str] | list[dict[str, str]] | None:
    """A thermostat's name, from the panel (#200): a text, or pieces as Home Assistant's
    `entity_name` selector gives them (NAME_PIECES, or {"type": "text", "text": …}): one piece alone,
    or a list. None, a blank text or no piece: no name."""
    if raw is None or raw == []:
        return None
    if isinstance(raw, str):
        return raw.strip() or None
    if not isinstance(raw, (dict, list)):
        raise InvalidData("a name is a text or pieces")
    for piece in (raw if isinstance(raw, list) else [raw]):
        if not isinstance(piece, dict):
            raise InvalidData(f"invalid piece of a name: {piece!r}")
        if piece.get("type") == "text":
            if set(piece) != {"type", "text"} or not isinstance(piece["text"], str) or not piece["text"].strip():
                raise InvalidData(f"invalid text in a name: {piece!r}")
        elif set(piece) != {"type"} or piece["type"] not in NAME_PIECES:
            raise InvalidData(f"invalid piece of a name: {piece!r}")
    return [dict(piece) for piece in raw] if isinstance(raw, list) else dict(raw)


def target(raw: Any) -> Target:
    """A target of an override or a command: a partial state of the thermostat with at least one
    known attribute (TARGET_KEYS). No rule between the attributes: a change by hand may write a
    preset and a temperature at once, and the thermostat decides what to do with both
    (docs/decisions.md, "Presets")."""
    out = attributes(raw, TARGET_KEYS, "a target")
    if not out:
        raise InvalidData("a target needs a climate preset, a temperature or an HVAC mode")
    return Target(out)


def settings(raw: Any) -> dict[str, Any]:
    """A slot's settings (SETTING_KEYS), possibly empty. Its HVAC mode is one of
    SLOT_HVAC_MODES. An off slot sets nothing else: the fan and the vanes mean nothing while the
    thermostat is off."""
    out = attributes(raw, SETTING_KEYS, "the settings of a slot")
    mode = out.get("hvac_mode")
    if mode is not None and mode not in SLOT_HVAC_MODES:
        raise InvalidData(f"a slot's HVAC mode is one of {', '.join(SLOT_HVAC_MODES)}: {mode!r}")
    return {"hvac_mode": OFF} if mode == OFF else out


def value(raw: Any) -> dict[str, Any]:
    """A value of a preset on one thermostat, set by hand (VALUE_KEYS): one of its climate
    presets or a temperature, not both (when it heats), with an optional cooling setpoint (when
    it cools), fan and vanes. No HVAC mode: the slot chooses it."""
    out = attributes(raw, VALUE_KEYS, "the value of a preset")
    if not out:
        raise InvalidData("the value of a preset needs a climate preset or a temperature")
    if "preset_mode" in out and "temperature" in out:
        raise InvalidData("the value of a preset is a climate preset or a temperature, not both")
    return out


def mapping(raw: Any, preset_ids: set[str]) -> dict[str, dict[str, Any]]:
    """The mapping of one thermostat: {preset id: value} set by hand."""
    if not isinstance(raw, dict):
        raise InvalidData("a mapping must be a dictionary")
    out: dict[str, dict[str, Any]] = {}
    for preset_id, raw_value in raw.items():
        if preset_id not in preset_ids:
            raise InvalidData(f"unknown preset: {preset_id}")
        try:
            out[preset_id] = value(raw_value)
        except InvalidData as err:
            raise InvalidData(f"{preset_id}: {err}") from err
    return out


def preset(raw: Any, taken_ids: set[str]) -> Preset:
    """A preset; a new preset (no id) gets a unique id from its name."""
    if not isinstance(raw, dict):
        raise InvalidData("a preset must be a dictionary")
    name = str(raw.get("name", "")).strip()
    if not name:
        raise InvalidData("a preset needs a name")
    color = str(raw.get("color", DEFAULT_PRESET_COLOR))
    if not COLOR.match(color):
        raise InvalidData(f"invalid color: {color}")
    # Its default temperature when heating and when cooling: either can be empty, not both (#91)
    try:
        temperature = raw.get("temperature", DEFAULT_PRESET_TEMPERATURE)
        temperature = None if temperature is None else float(temperature)
        cool_temperature = None if raw.get("cool_temperature") is None else float(raw["cool_temperature"])
    except (TypeError, ValueError) as err:
        raise InvalidData("invalid temperature") from err
    if temperature is None and cool_temperature is None:
        raise InvalidData("a preset needs a temperature when heating or when cooling")
    # The color of its cooling slots, when the user chose one (else the card derives it, #91)
    cool_color = raw.get("cool_color")
    if cool_color is not None and not COLOR.match(str(cool_color)):
        raise InvalidData(f"invalid color: {cool_color}")
    return Preset(str(raw.get("id") or unique_id(name, taken_ids)), name, color.lower(), temperature,
                  cool_temperature, None if cool_color is None else str(cool_color).lower())


def day(raw: Any) -> Day:
    """Sorted slots, first one at 00:00, one slot per start time (same rules as the card). Two
    slots in a row that are the same stay two slots: the user cut them, and the second one
    changes nothing on the thermostat (plan.due_targets). A slot is [start, preset] or
    [start, preset, settings] (#91); empty settings are left out. An off, a fan-only, a dry and
    an auto slot have no preset (None). Invalid slots are dropped, invalid settings refused; an
    empty day is eco all day."""
    if not isinstance(raw, list):
        return Day.from_stored(DEFAULT_DAY)
    by_start: dict[str, Slot] = {}
    for slot in raw:
        if isinstance(slot, str):  # package format: "HH:MM preset"
            slot = slot.split()
        if not isinstance(slot, (list, tuple)) or len(slot) not in (2, 3):
            continue
        start = str(slot[0])
        slot_settings = settings(slot[2]) if len(slot) == 3 else {}
        if slot_settings.get("hvac_mode") in NO_PRESET_MODES:
            slot_preset = None  # the user does not choose one: nothing to send
        else:
            slot_preset = str(slot[1]).strip() if slot[1] is not None else ""
            if not slot_preset:
                continue
        if len(start) == 4:  # "6:30"
            start = "0" + start
        if HHMM.match(start):
            by_start[start] = Slot(slot_preset, slot_settings)  # the last one wins
    if not by_start:
        return Day.from_stored(DEFAULT_DAY)
    starts = sorted(by_start)
    return Day(tuple(("00:00" if i == 0 else start, by_start[start]) for i, start in enumerate(starts)))


def week(raw: Any) -> Week:
    if not isinstance(raw, list) or len(raw) != 7:
        raise InvalidData("a week must have 7 days")
    return Week(tuple(day(d) for d in raw))


def override(raw: Any) -> dict[str, Any]:
    """An override as it is stored: a target, a start and an end (ISO datetimes), and the
    Chauffage preset picked and the rule that chose the end, when known."""
    if not isinstance(raw, dict):
        raise InvalidData("an override must be a dictionary")
    # An override sets no fan and no vanes: they stay as the thermostat has them (an override
    # that holds only what was changed would carry them, docs/decisions.md)
    override_target = target(raw.get("target")).without(AIR_KEYS)
    if override_target.get("hvac_mode") == OFF:
        override_target = Target({"hvac_mode": OFF})  # an off override sets nothing else: no setpoint is sent
    start, end = raw.get("start"), raw.get("end")
    if not isinstance(start, str) or not isinstance(end, str):
        raise InvalidData("start and end must be ISO datetimes")
    out: dict[str, Any] = {"target": dict(override_target), "start": start, "end": end}
    if isinstance(override_preset := raw.get("preset"), str) and override_preset:
        out["preset"] = override_preset
    if (ends_at := raw.get("ends_at")) in OVERRIDE_ENDS:
        out["ends_at"] = ends_at
    return out


def make_schedules(names: list[str]) -> list[dict[str, str]]:
    """Schedules with unique ids, in the given order (duplicate names are dropped)."""
    schedules: list[dict[str, str]] = []
    for name in names:
        name = str(name).strip()
        if not name or any(s["name"] == name for s in schedules):
            continue
        schedules.append({"id": unique_id(name, {s["id"] for s in schedules}), "name": name, "layers": []})
    return schedules


def plan_schedules(items: Any, current: list[dict[str, str]], active: str) -> tuple[list[dict[str, str]], dict[str, str | None]]:
    """The new ordered list of schedules from the card's list: `{"id"}` keeps a schedule (with
    `"name"`: renamed), `{"name", "copy_of"?}` creates one, a missing id deletes one. Returns the
    list and the created ids with what they copy (None: empty)."""
    if not isinstance(items, list) or not items:
        raise InvalidData("at least one schedule is needed")
    names = {s["id"]: s["name"] for s in current}
    layers = {s["id"]: s.get("layers", []) for s in current}
    taken = set(names)
    schedules: list[dict[str, str]] = []
    created: dict[str, str | None] = {}
    for item in items:
        if not isinstance(item, dict):
            raise InvalidData(f"invalid schedule: {item!r}")
        schedule_id = item.get("id")
        if schedule_id is not None and (schedule_id not in names or any(s["id"] == schedule_id for s in schedules)):
            raise InvalidData(f"unknown or repeated schedule: {schedule_id}")
        name = item.get("name", names.get(schedule_id))
        if not isinstance(name, str) or not name.strip():
            raise InvalidData("a schedule needs a name")
        name = name.strip()
        if any(s["name"].casefold() == name.casefold() for s in schedules):
            raise InvalidData(f"two schedules named {name}")
        if schedule_id is None:
            source = item.get("copy_of")
            if source is not None and source not in names:
                raise InvalidData(f"unknown schedule to copy: {source}")
            schedule_id = unique_id(name, taken)
            taken.add(schedule_id)
            created[schedule_id] = source
        schedules.append({"id": schedule_id, "name": name, "layers": layers.get(schedule_id, [])})
    if active not in {s["id"] for s in schedules}:
        raise InvalidData("the active schedule cannot be deleted")
    return schedules, created


def default_presets(language: str, extra: list[str] | None = None) -> list[dict[str, Any]]:
    """The four default presets named in `language`, then `extra` preset ids (found in existing
    weeks, kept so that nothing changes for those thermostats)."""
    names = PRESET_NAMES.get((language or "en").split("-")[0], PRESET_NAMES["en"])
    presets = [{"id": i, "name": names[i], "color": c, "temperature": t} | ({} if cool is None else {"cool_temperature": cool})
               for i, c, t, cool in DEFAULT_PRESETS]
    for preset_id in extra or []:
        if not any(preset["id"] == preset_id for preset in presets):
            presets.append({"id": preset_id, "name": preset_id, "color": DEFAULT_PRESET_COLOR,
                            "temperature": DEFAULT_PRESET_TEMPERATURE})
    return presets


def used_presets(weeks: dict[str, Any]) -> list[str]:
    """Preset ids used in the weeks, in order of appearance (an off or a fan-only slot has none)."""
    seen: list[str] = []
    for by_schedule in weeks.values():
        for week in by_schedule.values():
            for day in week:
                for slot in day:
                    if slot[1] is not None and slot[1] not in seen:
                        seen.append(slot[1])
    return seen


def new_thermostat(weeks: dict[str, Any] | None = None, mapping: dict[str, Any] | None = None,
                   preset_temperatures: dict[str, float] | None = None) -> dict[str, Any]:
    """A scheduled thermostat, active."""
    return {"paused": False, "weeks": weeks or {}, "layer_weeks": {}, "mapping": mapping or {},
            "preset_temperatures": preset_temperatures or {}, "revision": 0}


def empty_week(preset_ids: list[str]) -> list[list[list[str]]]:
    """The week of a new schedule: eco all week (or the first preset, without eco)."""
    fill = "eco" if "eco" in preset_ids else preset_ids[0]
    return [[["00:00", fill]] for _ in range(7)]


def without_hvac_modes(week: list[list[list[Any]]], preset_ids: list[str]) -> list[list[list[Any]]]:
    """A week for a thermostat whose HVAC mode Chauffage does not control (#159). A slot without a
    preset (off, fan only, dry, auto) is removed: the slot before it continues, from the day
    before when it started the day. The other slots lose their HVAC mode, and keep their preset,
    their fan and their vanes. A week left without a slot is the week of a new schedule."""
    def kept(raw: list[Any]) -> list[Any]:
        settings = {key: value for key, value in (raw[2] if len(raw) > 2 else {}).items() if key != "hvac_mode"}
        return [raw[0], raw[1], settings] if settings else [raw[0], raw[1]]

    days = [[kept(raw) for raw in day if raw[1] is not None] for day in week]
    if not any(days):
        return empty_week(preset_ids)
    out = []
    for index, day in enumerate(days):
        if not day or day[0][0] != "00:00":
            before = next(d for d in (days[(index - back) % 7] for back in range(1, 8)) if d)
            day = [["00:00", *before[-1][1:]], *day]
        out.append(day)
    return out


def layer_without_hvac_modes(week: list[list[list[Any]]]) -> list[list[list[Any]]]:
    """A layer's week for a thermostat whose HVAC mode Chauffage does not control (#159), as
    without_hvac_modes: a slot without a preset becomes a gap, the others lose their HVAC mode."""
    def kept(raw: list[Any]) -> list[Any]:
        if raw[1] is None:
            return [raw[0], None]
        return [raw[0], raw[1], {k: v for k, v in (raw[2] if len(raw) > 2 else {}).items() if k != "hvac_mode"}]

    return [layer_day([kept(raw) for raw in day]) for day in week]


def complete_weeks(weeks: dict[str, Any], schedule_ids: list[str], preset_ids: list[str]) -> dict[str, Any]:
    """A scheduled thermostat's weeks, one per schedule: a schedule it has none in gets the week of
    a new schedule (docs/decisions.md, "Scheduled thermostats")."""
    return {schedule_id: weeks[schedule_id] if schedule_id in weeks else empty_week(preset_ids)
            for schedule_id in schedule_ids}


def default_data(schedule_names: list[str], language: str = "en") -> dict[str, Any]:
    schedules = make_schedules(schedule_names)
    return {"schedules": schedules, "active_schedule": schedules[0]["id"], "presets": default_presets(language),
            "thermostats": {}, "renamed": {}, "overrides": {}, "pending": {}, "revision": 0,
            "rules": [], "default_schedule": None, "rules_choice": None}


def normalize_rules(rules: Any, default: Any, schedule_ids: set[str]) -> list[dict[str, Any]]:
    """Validated activation rules (the templates themselves are checked by the runtime, with HA)."""
    if not isinstance(rules, list):
        raise InvalidData("rules must be a list")
    out: list[dict[str, Any]] = []
    for rule in rules:
        if not isinstance(rule, dict):
            raise InvalidData(f"invalid rule: {rule!r}")
        template, schedule = rule.get("template"), rule.get("schedule")
        if not isinstance(template, str) or not template.strip():
            raise InvalidData("a rule needs a template")
        if schedule is not None and schedule not in schedule_ids:
            raise InvalidData(f"unknown schedule: {schedule}")
        out.append({"template": template.strip(), "schedule": schedule})
    if default is not None and default not in schedule_ids:
        raise InvalidData(f"unknown schedule: {default}")
    return out


def layer_day(raw: Any) -> list[list[Any]]:
    """A layer's day: its slots as a schedule's (day), and its gaps: a slot without a
    preset nor settings, where the layer below shows through (layers.is_gap). Nothing set at
    midnight is a gap until the first slot; gaps in a row are one; an empty day is a gap all day."""
    by_start: dict[str, list[Any] | None] = {}
    for slot in raw if isinstance(raw, list) else []:
        if not isinstance(slot, (list, tuple)) or len(slot) not in (2, 3):
            continue
        start = str(slot[0])
        if len(start) == 4:  # "6:30"
            start = "0" + start
        if not HHMM.match(start):
            continue
        if slot[1] is None and not (len(slot) == 3 and slot[2]):
            by_start[start] = None
            continue
        if slot[1] is not None and not str(slot[1]).strip():
            continue
        by_start[start] = day([["00:00", *slot[1:]]]).to_stored()[0][1:]
    out: list[list[Any]] = []
    for start in sorted(by_start):
        value = by_start[start]
        if value is None and out and out[-1][1:] == [None]:
            continue
        out.append([start, None] if value is None else [start, *value])
    if not out or out[0][0] != "00:00":
        out.insert(0, ["00:00", None])
    return out


def normalize_weeks(weeks: Any, schedule_ids: set[str], preset_ids: set[str] | None = None) -> dict[str, dict[str, Any]]:
    """Validated copy of the weeks sent by the card or an import."""
    if not isinstance(weeks, dict):
        raise InvalidData("weeks must be a dictionary")
    out: dict[str, dict[str, Any]] = {}
    for entity_id, by_schedule in weeks.items():
        if not isinstance(entity_id, str) or not entity_id.startswith("climate."):
            raise InvalidData(f"not a climate entity: {entity_id}")
        if not isinstance(by_schedule, dict):
            raise InvalidData(f"{entity_id}: the weeks by schedule must be a dictionary")
        unknown = set(by_schedule) - schedule_ids
        if unknown:
            raise InvalidData(f"{entity_id}: unknown schedules {sorted(unknown)}")
        out[entity_id] = {schedule: week(raw_week).to_stored() for schedule, raw_week in by_schedule.items()}
    if preset_ids is not None:
        unknown_presets = set(used_presets(out)) - preset_ids
        if unknown_presets:
            raise InvalidData(f"unknown presets {sorted(unknown_presets)}")
    return out


def normalize_layers(layers: Any, current: set[str], taken: set[str]) -> list[dict[str, Any]]:
    """Validated layers of a schedule, top first (the templates themselves are checked by the
    runtime, with HA). `{"id"}` keeps one of the schedule's `current` layers; without an id, a
    layer is new and gets an id not in `taken` (the ids of every layer)."""
    if not isinstance(layers, list):
        raise InvalidData("layers must be a list")
    taken = set(taken)
    out: list[dict[str, Any]] = []
    for layer in layers:
        if not isinstance(layer, dict):
            raise InvalidData(f"invalid layer: {layer!r}")
        name, enabled, condition = layer.get("name"), layer.get("enabled", True), layer.get("condition")
        if not isinstance(name, str) or not name.strip():
            raise InvalidData("a layer needs a name")
        name = name.strip()
        if any(other["name"].casefold() == name.casefold() for other in out):
            raise InvalidData(f"two layers named {name}")
        if not isinstance(enabled, bool):
            raise InvalidData(f"{name}: enabled must be true or false")
        if condition is not None and not isinstance(condition, str):
            raise InvalidData(f"{name}: the condition must be a template")
        layer_id = layer.get("id")
        if layer_id is None:
            layer_id = unique_id(name, taken)
            taken.add(layer_id)
        elif layer_id not in current or any(other["id"] == layer_id for other in out):
            raise InvalidData(f"unknown or repeated layer: {layer_id}")
        out.append({"id": layer_id, "name": name, "enabled": enabled, "condition": (condition or "").strip() or None})
    return out


def normalize_layer_weeks(weeks: Any, layer_ids: set[str], preset_ids: set[str]) -> dict[str, dict[str, Any]]:
    """Validated copy of the layer weeks sent by the card: {thermostat: {layer id: week}}."""
    if not isinstance(weeks, dict):
        raise InvalidData("layer weeks must be a dictionary")
    out: dict[str, dict[str, Any]] = {}
    for entity_id, by_layer in weeks.items():
        if not isinstance(entity_id, str) or not entity_id.startswith("climate."):
            raise InvalidData(f"not a climate entity: {entity_id}")
        if not isinstance(by_layer, dict):
            raise InvalidData(f"{entity_id}: the weeks by layer must be a dictionary")
        if set(by_layer) - layer_ids:
            raise InvalidData(f"{entity_id}: unknown layers {sorted(set(by_layer) - layer_ids)}")
        out[entity_id] = {}
        for layer_id, week in by_layer.items():
            if not isinstance(week, list) or len(week) != 7:
                raise InvalidData("a week must have 7 days")
            out[entity_id][layer_id] = [layer_day(raw) for raw in week]
    unknown = {preset for by_layer in out.values() for week in by_layer.values()
               for day in week for slot in day if (preset := slot[1]) is not None} - preset_ids
    if unknown:
        raise InvalidData(f"unknown presets {sorted(unknown)}")
    return out
