// A thermostat that doesn't follow its schedule (#118). The integration decides it, and says what
// Chauffage expects, what the thermostat does and why, when the thermostat says it: the card
// compares nothing itself.
import { MANUAL_PRESETS, NO_PRESET_MODES, parseDate, rangeText } from './common.ts';
import { modeName } from './hvac.ts';
import { capitalize } from './i18n/locale.ts';
import { whenText } from './override-edit.ts';
import { overrideLabel } from './override.ts';
import { presetsOf } from './presets.ts';

// Why a thermostat protects itself or is left alone (a Versatile Thermostat's window, auto
// start/stop, central frost protection or timed preset): its text
const CAUSES = { window: 'offWindow', auto_start_stop: 'offAutoStop', central_frost: 'centralFrost', timed_preset: 'timedPreset',
  unavailable: 'leftUnavailable', not_ready: 'leftNotReady' };
// A thermostat left alone for an hour: what it shows says nothing
const LEFT_ALONE = ['unavailable', 'not_ready'];

// The setpoint a thermostat shows: its range in heat/cool, else its temperature
function setpointText(actual, loc) {
  if (actual.hvac_mode === 'heat_cool' && actual.target_temp_low != null && actual.target_temp_high != null) {
    return rangeText(actual.target_temp_low, actual.target_temp_high, loc);
  }
  return actual.temperature != null ? `${loc.number(actual.temperature)} ${loc.unit}` : '';
}

// What a thermostat does, in a word: its HVAC mode when it takes no preset (off, fan only…), else
// its own preset, named as the Chauffage preset it gives on this thermostat, else its setpoint
function actualText(actual, src, climate, loc, presets) {
  if (NO_PRESET_MODES.includes(actual.hvac_mode)) return modeName(loc, actual.hvac_mode);
  const own = actual.preset_mode;
  if (own && !MANUAL_PRESETS.includes(String(own).toLowerCase())) {
    const targets = src.targets(climate);
    const preset = presets.find((p) => targets[p.id] && targets[p.id].preset_mode === own);
    return preset ? preset.name : loc.preset(own);
  }
  return setpointText(actual, loc);
}

// { short, long, cause } texts of a thermostat that doesn't follow its schedule, or null: "⚠ Expected
// Comfort · actual Eco", or "Window open · expected Comfort · actual Off" when it says why. `short`
// marks it next to its name.
export function notFollowingText(src, climate, loc) {
  const value = src.notFollowing(climate);
  if (!value) return null;
  const presets = presetsOf(src, loc);
  let expected = overrideLabel({ target: value.expected || {}, preset: value.preset }, loc, presets);
  const actual = value.actual || {};
  let doing = actualText(actual, src, climate, loc, presets);
  // Another HVAC mode than the one expected: the HVAC modes say the difference, "Cool · Comfort"
  // against "Heat"
  const mode = value.expected && value.expected.hvac_mode;
  if (mode && actual.hvac_mode && mode !== actual.hvac_mode && !NO_PRESET_MODES.includes(mode)
    && !NO_PRESET_MODES.includes(actual.hvac_mode)) {
    expected = `${modeName(loc, mode)} · ${expected}`;
    doing = modeName(loc, actual.hvac_mode);
  }
  // The same preset at another setpoint, as a window's frost setpoint: the setpoint says it
  if (doing === expected) doing = setpointText(actual, loc) || doing;
  const what = LEFT_ALONE.includes(value.cause) ? loc.t('expectedOnly', { expected })
    : loc.t('expectedActual', { expected, actual: doing });
  const cause = CAUSES[value.cause];
  // Until when, when the thermostat says it: the end of a VTherm's timed preset (#101)
  const time = value.until ? whenText(parseDate(value.until), loc) : '';
  return {
    short: cause ? loc.t(`${cause}Short`) : '⚠',
    long: cause ? `${loc.t(cause, { time })} · ${what}` : `⚠ ${capitalize(what)}`,
    cause: value.cause || null,
  };
}
