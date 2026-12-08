import { en } from './en.ts';
import { fr } from './fr.ts';
import { ru } from './ru.ts';

// ---------- i18n ----------
// UI texts in English, French and Russian. The language follows the user's Home Assistant
// language (French for any "fr*" language, Russian for any "ru*" language, English otherwise) unless the card sets `language`.
// Schedule and preset names are data (set by the user): not translated here.
export const I18N = { en, fr, ru };
