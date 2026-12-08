import React from 'react';
import { LANGUAGES, useLanguage, t } from '../i18n';

// Two-option switch between English and Hindi. `tone="dark"` for dark backgrounds.
const LanguageSwitcher = ({ tone = 'light', className = '' }) => {
    const { lang, setLang } = useLanguage();
    const dark = tone === 'dark';

    return (
        <div
            role="group"
            aria-label={t('common.language')}
            className={`inline-flex items-center rounded-lg p-0.5 ring-1 ring-inset ${
                dark ? 'bg-white/5 ring-white/15' : 'bg-gray-100 ring-gray-200'
            } ${className}`}
        >
            {Object.entries(LANGUAGES).map(([code, info]) => {
                const active = code === lang;
                return (
                    <button
                        key={code}
                        type="button"
                        lang={code}
                        onClick={() => setLang(code)}
                        aria-pressed={active}
                        title={info.label}
                        className={`min-w-[2.25rem] rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                            active
                                ? dark
                                    ? 'bg-white text-brand-900'
                                    : 'bg-white text-brand-800 shadow-xs'
                                : dark
                                ? 'text-white/70 hover:text-white'
                                : 'text-gray-500 hover:text-gray-800'
                        }`}
                    >
                        {info.short}
                    </button>
                );
            })}
        </div>
    );
};

export default LanguageSwitcher;
