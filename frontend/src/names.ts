import { dataSource } from './client/snapshot.ts';

// =====================================================================
//  The name of a thermostat (#200), the same in every view: the `name` a card gives it, else the
//  name chosen in the panel, else the climate's own name (friendly_name). A name is a text, or
//  pieces of Home Assistant's entity_name selector (the area, the entity…) that Home Assistant
//  makes into a name from the climate (formatEntityName, from 2025.10). Never formatEntityName
//  without pieces: it glues the device's name before the entity's ("Vanne Camille Camille").
// =====================================================================

// A name made into text, or null: empty, or pieces that Home Assistant cannot make (before 2025.10)
function nameText(hass, st, name): string | null {
  if (typeof name === 'string') return name || null;
  if (!name || typeof name !== 'object' || (Array.isArray(name) && !name.length)) return null;
  return (st && hass.formatEntityName && hass.formatEntityName(st, name)) || null;
}

// The name shown for a thermostat. `name`: the name a card gives it, if any
export function thermostatName(hass, entity, name?) {
  const st = hass && hass.states[entity];
  return nameText(hass, st, name) || nameText(hass, st, chosenName(hass, entity))
    || (st && st.attributes.friendly_name) || entity;
}

// The name chosen in the panel, as the integration keeps it: a text, pieces, or null
export const chosenName = (hass, entity) => (hass ? dataSource(hass).chosenName(entity) : null);

