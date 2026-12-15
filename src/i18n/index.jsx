import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from './en.json';
import hi from './hi.json';

// All on-screen text lives in en.json and hi.json. Both files share the same key structure.
// Add a new language by adding another JSON file with the same shape and listing it here.
export const LANGUAGES = {
    en: { label: 'English', short: 'EN', dict: en },
    hi: { label: 'हिन्दी', short: 'हि', dict: hi },
};

const STORAGE_KEY = 'taran.language';
const DEFAULT_LANGUAGE = 'hi';

const readStoredLanguage = () => {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        return LANGUAGES[saved] ? saved : DEFAULT_LANGUAGE;
    } catch {
        return DEFAULT_LANGUAGE;
    }
};

// The language t() reads. LanguageProvider keeps it in sync with React state.
let currentLanguage = readStoredLanguage();

const lookup = (dict, path) =>
    path.split('.').reduce((node, part) => (node && typeof node === 'object' ? node[part] : undefined), dict);

/**
 * Global translate function.
 *   t('directory.title')                      -> "Community Directory" / "समुदाय निर्देशिका"
 *   t('admin.accounts.count', { shown, total }) -> fills {{shown}} and {{total}}
 * Falls back to English, then to the key itself, so a missing key is visible instead of blank.
 */
export function t(path, params) {
    let value = lookup(LANGUAGES[currentLanguage].dict, path);
    if (typeof value !== 'string') value = lookup(en, path);
    if (typeof value !== 'string') {
        if (import.meta.env?.DEV) console.warn(`[i18n] Missing key: ${path}`);
        return path;
    }
    if (!params) return value;
    // Any value (0 included) fills its placeholder; only a missing one leaves {{name}} visible.
    return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, name) => (params[name] != null ? String(params[name]) : match));
}

export const getLanguage = () => currentLanguage;

const LanguageContext = createContext({ lang: currentLanguage, setLang: () => {}, t });

export function LanguageProvider({ children }) {
    const [lang, setLangState] = useState(currentLanguage);

    const setLang = useCallback((next) => {
        if (!LANGUAGES[next]) return;
        currentLanguage = next; // update before re-render so every t() call sees the new language
        try {
            window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
            /* storage unavailable (private mode): the choice lasts for this visit only */
        }
        setLangState(next);
    }, []);

    currentLanguage = lang;

    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);

    const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang]);
    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

/** Subscribe a component to language changes. App uses it, so the whole tree re-renders on switch. */
export const useLanguage = () => useContext(LanguageContext);
