"""A day with a schedule's layers over it (docs/decisions.md, "Layers")."""

from __future__ import annotations

from typing import Any


def is_gap(raw: list[Any]) -> bool:
    """A slot of a layer where the layer has nothing: no preset and no settings (an off slot
    has no preset but its HVAC mode). The layer below shows through."""
    return raw[1] is None and not (len(raw) > 2 and raw[2])


def merge_days(days: list[list[list[Any]]]) -> list[list[Any]]:
    """One day from days stacked top first: at each time, the slot of the top day that has one
    there, with its settings (the last day, the schedule's, has no gaps). Two slots in a row
    asking the same are one slot."""
    def raw_at(day: list[list[Any]], hhmm: str) -> list[Any] | None:
        found = None
        for raw in day:
            if raw[0] <= hhmm:
                found = raw
        return found

    merged: list[list[Any]] = []
    for start in sorted({raw[0] for day in days for raw in day}):
        raw = next(r for r in (raw_at(day, start) for day in days) if r is not None and not is_gap(r))
        slot = [start, *raw[1:]]
        if not merged or merged[-1][1:] != slot[1:]:
            merged.append(slot)
    return merged
