import React, { createContext, useContext, useEffect, useMemo } from "react";
import { createTranslator } from "../lib/i18n.js";
const Context = createContext({ language: "en", t: createTranslator() });
export const useI18n = () => useContext(Context);
export function I18nProvider({ language, children }) {
  const value = useMemo(() => ({ language, t: createTranslator(language) }), [language]);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function LanguageSwitch({ language, onChange }) {
  const { t } = useI18n();
  return <label className="rg-language-switch">{t("Language")} <select aria-label="Language / மொழி" value={language} onChange={e => onChange(e.target.value)}>
    <option value="en" lang="en">English</option><option value="ta" lang="ta">தமிழ்</option>
  </select></label>;
}
