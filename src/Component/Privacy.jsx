import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import TaranMark from './TaranMark';
import LanguageSwitcher from './LanguageSwitcher';
import { t } from '../i18n';

// Public privacy policy (linked from the Google OAuth consent screen and the sign-in pages).
// All text lives under "privacy" in en.json / hi.json.
const SECTIONS = ['collect', 'use', 'visible', 'email', 'storage', 'choices', 'contact'];

const Privacy = () => {
    const navigate = useNavigate();
    const email = t('privacy.contactEmail');

    return (
        <div className="min-h-screen bg-canvas">
            <header className="hero-band">
                <div className="relative z-10 mx-auto flex max-w-3xl items-center justify-between px-4 py-5 sm:px-6">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="flex items-center gap-3 text-left"
                    >
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/20">
                            <TaranMark className="h-6 w-6 text-white" />
                        </span>
                        <span className="text-base font-bold text-white">{t('app.name')}</span>
                    </button>
                    <LanguageSwitcher tone="dark" />
                </div>
            </header>

            <main className="mx-auto max-w-3xl px-4 pb-16 pt-12 sm:px-6">
                <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-800"
                >
                    <ArrowLeft className="h-4 w-4" />
                    {t('privacy.back')}
                </button>

                <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">{t('privacy.title')}</h1>
                <p className="mt-2 text-sm text-gray-500">{t('privacy.updated')}</p>
                <p className="mt-6 max-w-prose text-base leading-relaxed text-gray-700">{t('privacy.intro')}</p>

                <div className="mt-10 space-y-8">
                    {SECTIONS.map((key) => (
                        <section key={key} className="max-w-prose">
                            <h2 className="text-lg font-bold text-gray-900">{t(`privacy.sections.${key}.title`)}</h2>
                            <p className="mt-2 leading-relaxed text-gray-700">
                                {key === 'contact' ? (
                                    <>
                                        {t('privacy.sections.contact.body', { email: '' })}
                                        <a href={`mailto:${email}`} className="font-medium text-brand-700 underline underline-offset-2">
                                            {email}
                                        </a>
                                    </>
                                ) : (
                                    t(`privacy.sections.${key}.body`)
                                )}
                            </p>
                        </section>
                    ))}
                </div>
            </main>
        </div>
    );
};

export default Privacy;
