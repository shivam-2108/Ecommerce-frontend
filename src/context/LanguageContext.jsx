import { useCallback, useEffect, useState } from "react";
import { LanguageContext } from "./contexts";
import en from "../i18n/locales/en.json";
import hi from "../i18n/locales/hi.json";
import hinglish from "../i18n/locales/hinglish.json";
import bn from "../i18n/locales/bn.json";
import ta from "../i18n/locales/ta.json";

const STORAGE_KEY = "shopease_language";

const RESOURCES = { en, hi, hinglish, bn, ta };

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "hinglish", label: "Hinglish", nativeLabel: "Hinglish" },
  { code: "bn", label: "Bengali", nativeLabel: "বাংলা" },
  { code: "ta", label: "Tamil", nativeLabel: "தமிழ்" },
];

function getNestedValue(obj, path) {
  return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && RESOURCES[saved] ? saved : "en";
  });

  const setLanguage = useCallback((langCode) => {
    if (RESOURCES[langCode]) {
      localStorage.setItem(STORAGE_KEY, langCode);
      setLanguageState(langCode);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language === "hinglish" ? "en-IN" : language;
  }, [language]);

  const t = useCallback(
    (key, vars = {}) => {
      const dict = RESOURCES[language] || en;
      let text = getNestedValue(dict, key);
      if (text === undefined) {
        text = getNestedValue(en, key);
      }
      if (typeof text !== "string") {
        return key;
      }
      return text.replace(/\{(\w+)\}/g, (_, k) =>
        vars[k] !== undefined ? String(vars[k]) : `{${k}}`
      );
    },
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        languages: SUPPORTED_LANGUAGES,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}
