import en from '../../../custom_components/chauffage/i18n/en.json' with { type: 'json' };
import fr from '../../../custom_components/chauffage/i18n/fr.json' with { type: 'json' };

// ---------- i18n ----------
// The card's texts: the "card" section of one file per language, in
// custom_components/chauffage/i18n/ (#68). English is the reference: every language has its keys
// and {placeholders}, and a key missing from a language shows the English text. The language
// follows the user's Home Assistant language (see resolveLanguage) unless the card sets
// `language`. Schedule and preset names are data (set by the user): not translated here.
//
// Context for some keys: hvacOff and hvacFan name a slot or an override without a preset (#91);
// slotHeat and slotCool, the HVAC mode a slot on a preset may choose; hvacModes, what an
// override set by hand turns a thermostat on in. expected* and left*: why a thermostat
// doesn't follow its schedule (#118), what Chauffage expects and what it does. cardName and
// cardDescription: the card in Home Assistant's "Add card" dialog; editor*: its visual editor.
export const I18N: Record<string, any> = { en: en.card, fr: fr.card };
