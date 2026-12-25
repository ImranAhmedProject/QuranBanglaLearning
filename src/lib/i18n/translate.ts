import { LOCALES, type Locale } from "./config";
import { messages, type MessageKey } from "./messages";

export const translator = (lang: Locale) => {
  const index = LOCALES.indexOf(lang);
  return (key: MessageKey): string => messages[key][index];
};
