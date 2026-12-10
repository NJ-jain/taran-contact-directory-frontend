import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowRight, ArrowUp, BookOpen, ChevronDown, ChevronLeft, ChevronRight, ExternalLink,
    Lock, MapPin, Maximize2, Menu, Pause, Play, Users, X,
} from 'lucide-react';
import TaranMark from './TaranMark';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage, t } from '../i18n';
import { landingContent, PHOTOS, PHOTO_CREDITS } from '../content/landing';
import { getAdminSession, getUserSession } from '../utils/authToken';

// Public home page: the life and teaching of Shri Guru Taran Taran Swami and the tirth kshetra.
// The member directory is private; the button top-right leads to sign-in (or straight in when signed in).
// Long-form text and photos live in content/landing.js; UI labels in en.json / hi.json under "landing".

const SECTIONS = ['about', 'journey', 'teachings', 'tirth'];

const mapsLink = (q) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const mapsEmbed = (q) => `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=11&output=embed`;

const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ---------- small hooks & helpers ---------- */

// True once the element has scrolled into view (stays true).
const useInView = (options = { threshold: 0.15 }) => {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);
    useEffect(() => {
        const el = ref.current;
        if (!el || inView) return undefined;
        if (!('IntersectionObserver' in window)) {
            setInView(true);
            return undefined;
        }
        const io = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setInView(true);
                io.disconnect();
            }
        }, options);
        io.observe(el);
        return () => io.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [inView]);
    return [ref, inView];
};

// Fades and slides its children in when scrolled into view.
const Reveal = ({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) => {
    const [ref, inView] = useInView();
    return (
        <Tag
            ref={ref}
            className={`reveal ${inView ? 'is-visible' : ''} ${className}`}
            style={{ '--reveal-delay': `${delay}ms` }}
            {...rest}
        >
            {children}
        </Tag>
    );
};

// Counts up to `to` once visible.
const CountUp = ({ to, from = 0, duration = 1400 }) => {
    const [ref, inView] = useInView({ threshold: 0.6 });
    const [value, setValue] = useState(from);
    useEffect(() => {
        if (!inView) return undefined;
        if (prefersReducedMotion()) {
            setValue(to);
            return undefined;
        }
        let raf;
        const start = performance.now();
        const tick = (now) => {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            setValue(Math.round(from + (to - from) * eased));
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [inView, to, from, duration]);
    return <span ref={ref}>{value}</span>;
};

// Scroll position: progress 0..1, whether past the hero, and which section is on screen.
const useScrollState = () => {
    const [state, setState] = useState({ progress: 0, scrolled: false, active: null });
    useEffect(() => {
        let raf = 0;
        const update = () => {
            raf = 0;
            const doc = document.documentElement;
            const max = doc.scrollHeight - window.innerHeight;
            const progress = max > 0 ? window.scrollY / max : 0;
            let active = null;
            for (const id of SECTIONS) {
                const el = document.getElementById(id);
                if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.35) active = id;
            }
            setState({ progress, scrolled: window.scrollY > window.innerHeight * 0.6, active });
        };
        const onScroll = () => {
            if (!raf) raf = requestAnimationFrame(update);
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (raf) cancelAnimationFrame(raf);
        };
    }, []);
    return state;
};

const SectionHeading = ({ eyebrow, title, subtitle, light = false }) => (
    <Reveal className="max-w-2xl">
        <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${light ? 'text-marigold-300' : 'text-brand-600'}`}>
            {eyebrow}
        </p>
        <h2 className={`mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl ${light ? 'text-white' : 'text-gray-900'}`}>
            {title}
        </h2>
        <span className="mt-4 block h-1 w-14 rounded-full bg-marigold-400" />
        {subtitle && <p className={`mt-4 ${light ? 'text-white/75' : 'text-gray-600'}`}>{subtitle}</p>}
    </Reveal>
);

// Photo, or a styled card when a place has no photo yet.
const PlaceImage = ({ place, className = '' }) =>
    place.image ? (
        <img
            src={place.image}
            alt={place.name}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-110 ${className}`}
        />
    ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-900">
            <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-marigold-400/20 transition-transform duration-700 group-hover:scale-150" />
            <div className="absolute -bottom-10 -left-8 h-32 w-32 rounded-full bg-white/5 transition-transform duration-700 group-hover:scale-125" />
            <TaranMark className="relative h-12 w-12 text-white/80 transition-transform duration-500 group-hover:-translate-y-1" />
            <span className="relative mt-3 text-[11px] font-semibold uppercase tracking-widest text-white/50">
                {t('landing.photoSoon')}
            </span>
        </div>
    );

// Full-screen photo viewer.
const Lightbox = ({ photo, onClose }) => {
    useEffect(() => {
        if (!photo) return undefined;
        const onKey = (e) => e.key === 'Escape' && onClose();
        document.addEventListener('keydown', onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prev;
        };
    }, [photo, onClose]);
    if (!photo) return null;
    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={photo.caption}
            onClick={onClose}
            className="fixed inset-0 z-[60] flex animate-fade-in items-center justify-center bg-brand-950/90 p-4 backdrop-blur-sm"
        >
            <button
                type="button"
                onClick={onClose}
                aria-label={t('landing.close')}
                className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20"
            >
                <X className="h-5 w-5" />
            </button>
            <figure className="max-h-full max-w-4xl animate-slide-up" onClick={(e) => e.stopPropagation()}>
                <img src={photo.src} alt={photo.caption} className="max-h-[80vh] w-auto rounded-2xl object-contain shadow-lift" />
                <figcaption className="mt-3 text-center text-sm text-white/80">{photo.caption}</figcaption>
            </figure>
        </div>
    );
};

/* ---------- page ---------- */

const Landing = () => {
    const { lang } = useLanguage();
    const navigate = useNavigate();
    const c = landingContent[lang] || landingContent.en;
    const { progress, scrolled, active } = useScrollState();

    const [menuOpen, setMenuOpen] = useState(false);
    const [activePlace, setActivePlace] = useState(c.places[0].id);
    const [step, setStep] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [mat, setMat] = useState(0);
    const [photo, setPhoto] = useState(null);
    const [heroOffset, setHeroOffset] = useState(0);

    const place = c.places.find((p) => p.id === activePlace) || c.places[0];
    const steps = c.journey.steps;
    const group = c.teachings.groups[mat];

    const signedIn = !!getUserSession() || !!getAdminSession();
    const openDirectory = () => navigate(signedIn ? '/directory' : '/login', { state: { from: '/directory' } });

    const scrollTo = (id) => {
        setMenuOpen(false);
        document.getElementById(id)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    };

    // Gentle parallax on the hero photo
    useEffect(() => {
        if (prefersReducedMotion()) return undefined;
        let raf = 0;
        const onScroll = () => {
            if (raf) return;
            raf = requestAnimationFrame(() => {
                raf = 0;
                setHeroOffset(Math.min(window.scrollY, 800));
            });
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            if (raf) cancelAnimationFrame(raf);
        };
    }, []);

    // Journey autoplay: advance every 4 s, stop at the end
    useEffect(() => {
        if (!playing) return undefined;
        const id = setTimeout(() => {
            if (step < steps.length - 1) setStep(step + 1);
            else setPlaying(false);
        }, 4000);
        return () => clearTimeout(id);
    }, [playing, step, steps.length]);

    const goStep = useCallback(
        (n) => {
            setPlaying(false);
            setStep(Math.max(0, Math.min(steps.length - 1, n)));
        },
        [steps.length]
    );

    const togglePlay = () => {
        if (!playing && step === steps.length - 1) setStep(0);
        setPlaying((p) => !p);
    };

    const nisaiPhoto = { src: PHOTOS.nisai, caption: t('landing.samadhiCaption') };

    return (
        <div className="min-h-screen bg-canvas text-gray-800">
            {/* Header */}
            <header
                className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
                    scrolled || menuOpen ? 'bg-brand-900/95 shadow-medium backdrop-blur-md' : 'bg-gradient-to-b from-brand-950/70 to-transparent'
                }`}
            >
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <button type="button" onClick={() => scrollTo('top')} className="group flex items-center gap-3 text-left">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/20 transition-transform duration-300 group-hover:rotate-6">
                            <TaranMark className="h-6 w-6 text-white" />
                        </span>
                        <span className="leading-tight">
                            <span className="block text-base font-bold text-white">{t('landing.brand')}</span>
                            <span className="hidden text-xs text-white/60 sm:block" lang="hi">{t('taran.greeting')}</span>
                        </span>
                    </button>

                    <nav className="hidden items-center gap-1 lg:flex">
                        {SECTIONS.map((id) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => scrollTo(id)}
                                aria-current={active === id ? 'true' : undefined}
                                className={`relative rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                                    active === id ? 'text-white' : 'text-white/70 hover:text-white'
                                }`}
                            >
                                {t(`landing.nav.${id}`)}
                                <span
                                    className={`absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-marigold-400 transition-transform duration-300 ${
                                        active === id ? 'scale-x-100' : 'scale-x-0'
                                    }`}
                                />
                            </button>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <LanguageSwitcher tone="dark" className="hidden sm:inline-flex" />
                        <button
                            type="button"
                            onClick={openDirectory}
                            className="group inline-flex items-center gap-2 rounded-xl bg-marigold-400 px-3.5 py-2 text-sm font-semibold text-brand-950 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-marigold-300 hover:shadow-medium"
                        >
                            {signedIn ? <Users className="h-4 w-4" /> : <Lock className="h-4 w-4 transition-transform group-hover:-rotate-12" />}
                            <span className="hidden xs:inline">{signedIn ? t('landing.openDirectory') : t('landing.memberLogin')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMenuOpen((o) => !o)}
                            className="rounded-lg p-2 text-white/80 hover:bg-white/10 lg:hidden"
                            aria-label={t('common.openMenu')}
                            aria-expanded={menuOpen}
                        >
                            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
                {/* Reading progress */}
                <div className="absolute inset-x-0 bottom-0 h-0.5 bg-transparent">
                    <div className="h-full origin-left bg-marigold-400 transition-transform duration-150" style={{ transform: `scaleX(${progress})` }} />
                </div>
                {menuOpen && (
                    <div className="animate-slide-up border-t border-white/10 px-4 pb-4 pt-2 lg:hidden">
                        {SECTIONS.map((id) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => scrollTo(id)}
                                className={`block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium hover:bg-white/10 ${
                                    active === id ? 'text-marigold-300' : 'text-white/85'
                                }`}
                            >
                                {t(`landing.nav.${id}`)}
                            </button>
                        ))}
                        <div className="px-3 pt-2 sm:hidden">
                            <LanguageSwitcher tone="dark" />
                        </div>
                    </div>
                )}
            </header>

            {/* Hero */}
            {/* no overflow-hidden here: the marigold toran edge hangs below the band */}
            <section id="top" className="hero-band relative flex min-h-[92vh] items-center">
                <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute inset-0" style={{ transform: `translate3d(0, ${heroOffset * 0.35}px, 0)` }}>
                        <img src={PHOTOS.betwaAshoknagar} alt="" aria-hidden="true" className="ken-burns h-full w-full object-cover" />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-b from-brand-950/80 via-brand-900/70 to-brand-900/95" />
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(10,33,27,0.55)_75%)]" />
                </div>

                <div
                    className="relative z-10 mx-auto w-full max-w-5xl px-4 pb-24 pt-28 text-center sm:px-6"
                    style={{ opacity: Math.max(0, 1 - heroOffset / 600) }}
                >
                    <div className="float-slow mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10 ring-1 ring-inset ring-white/25 backdrop-blur-sm glow-ring">
                        <TaranMark className="h-12 w-12 text-white" />
                    </div>
                    <p className="animate-fade-in text-base font-semibold tracking-wide text-marigold-300" lang="hi">{t('taran.mantra')}</p>
                    <p className="mt-3 animate-fade-in text-xs font-semibold uppercase tracking-[0.25em] text-white/70">{c.hero.kicker}</p>
                    <h1 className="mt-3 animate-slide-up text-4xl font-extrabold tracking-tight text-white drop-shadow-lg sm:text-5xl lg:text-7xl">
                        {c.hero.title}
                    </h1>
                    <p className="mx-auto mt-6 max-w-2xl animate-slide-up text-base leading-relaxed text-white/85 sm:text-lg">
                        {c.hero.subtitle}
                    </p>
                    <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
                        <button
                            type="button"
                            onClick={() => scrollTo('about')}
                            className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-brand-900 shadow-medium transition-all hover:-translate-y-0.5 hover:shadow-lift sm:w-auto"
                        >
                            <BookOpen className="h-4 w-4" />
                            {t('landing.readHisLife')}
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </button>
                        <button
                            type="button"
                            onClick={() => scrollTo('tirth')}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/5 px-6 py-3.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/30 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:bg-white/15 sm:w-auto"
                        >
                            <MapPin className="h-4 w-4" />
                            {t('landing.visitTirth')}
                        </button>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => scrollTo('about')}
                    className="absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-xs font-medium text-white/60 transition-colors hover:text-white"
                >
                    {t('landing.scrollDown')}
                    <ChevronDown className="h-5 w-5 animate-bounce" />
                </button>
            </section>

            {/* Biography */}
            <section id="about" className="scroll-mt-16 py-20 sm:py-28">
                <div className="mx-auto grid max-w-6xl items-start gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
                    <div className="lg:col-span-5">
                        <SectionHeading eyebrow={t('landing.nav.about')} title={c.biography.title} />
                        <Reveal delay={100} className="mt-8">
                            <button
                                type="button"
                                onClick={() => setPhoto(nisaiPhoto)}
                                className="group relative block w-full overflow-hidden rounded-3xl shadow-lift ring-1 ring-black/5"
                                aria-label={t('landing.viewPhoto')}
                            >
                                <div className="aspect-[4/5] w-full overflow-hidden">
                                    <img
                                        src={PHOTOS.nisai}
                                        alt={nisaiPhoto.caption}
                                        loading="lazy"
                                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                                    />
                                </div>
                                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-950/90 via-brand-950/40 to-transparent p-5 pt-16 text-left">
                                    <p className="text-sm font-semibold text-white">{nisaiPhoto.caption}</p>
                                </div>
                                <span className="absolute right-4 top-4 rounded-full bg-white/85 p-2 text-brand-800 opacity-0 shadow-medium transition-opacity group-hover:opacity-100">
                                    <Maximize2 className="h-4 w-4" />
                                </span>
                            </button>
                        </Reveal>
                    </div>

                    <div className="lg:col-span-7 lg:pt-16">
                        <div className="space-y-5 text-base leading-relaxed text-gray-700 sm:text-lg">
                            {c.biography.paragraphs.map((p, i) => (
                                <Reveal as="p" key={i} delay={i * 120} className={i === 0 && lang === 'en' ? 'first-letter:float-left first-letter:mr-2 first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.85] first-letter:text-brand-700' : ''}>
                                    {p}
                                </Reveal>
                            ))}
                        </div>
                        <Reveal delay={200} className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
                            {[
                                { label: t('landing.facts.born'), to: 1448, from: 1400 },
                                { label: t('landing.facts.samadhi'), to: 1515, from: 1448 },
                                { label: t('landing.facts.granths'), to: 14 },
                                { label: t('landing.facts.tirth'), to: c.places.length },
                            ].map((f) => (
                                <div
                                    key={f.label}
                                    className="rounded-2xl border border-brand-100 bg-white p-4 text-center shadow-xs transition-all hover:-translate-y-1 hover:border-brand-300 hover:shadow-soft"
                                >
                                    <p className="text-3xl font-extrabold tabular-nums text-brand-800">
                                        <CountUp to={f.to} from={f.from} />
                                    </p>
                                    <p className="mt-1 text-xs font-medium text-gray-500">{f.label}</p>
                                </div>
                            ))}
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* Journey: interactive timeline */}
            <section id="journey" className="relative scroll-mt-16 overflow-hidden bg-brand-900 py-20 sm:py-28">
                <img src={PHOTOS.betwa} alt="" aria-hidden="true" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-20" />
                <div className="absolute inset-0 bg-gradient-to-br from-brand-950/90 via-brand-900/85 to-brand-800/80" />

                <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-wrap items-end justify-between gap-6">
                        <SectionHeading light eyebrow={t('landing.nav.journey')} title={c.journey.title} subtitle={c.journey.subtitle} />
                        <Reveal>
                            <button
                                type="button"
                                onClick={togglePlay}
                                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 transition-colors hover:bg-white/20"
                            >
                                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                                {playing ? t('landing.pause') : t('landing.autoplay')}
                            </button>
                        </Reveal>
                    </div>

                    {/* Track */}
                    <Reveal delay={100} className="relative mt-14">
                        <div className="absolute left-0 right-0 top-5 h-1 rounded-full bg-white/15" />
                        <div
                            className="absolute left-0 top-5 h-1 rounded-full bg-marigold-400 transition-all duration-700"
                            style={{ width: `${(step / (steps.length - 1)) * 100}%` }}
                        />
                        <ol className="relative flex justify-between">
                            {steps.map((s, i) => {
                                const done = i <= step;
                                return (
                                    <li key={i} className="flex flex-col items-center">
                                        <button
                                            type="button"
                                            onClick={() => goStep(i)}
                                            aria-label={s.title}
                                            aria-current={i === step ? 'step' : undefined}
                                            className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ${
                                                i === step
                                                    ? 'scale-110 bg-marigold-400 text-brand-950 ring-4 ring-marigold-400/30'
                                                    : done
                                                    ? 'bg-white text-brand-800 hover:scale-105'
                                                    : 'bg-brand-800 text-white/70 ring-1 ring-white/20 hover:bg-brand-700 hover:text-white'
                                            }`}
                                        >
                                            {i + 1}
                                        </button>
                                        <span
                                            className={`mt-3 hidden text-xs font-semibold sm:block ${
                                                i === step ? 'text-marigold-300' : 'text-white/60'
                                            }`}
                                        >
                                            {s.year}
                                        </span>
                                    </li>
                                );
                            })}
                        </ol>
                    </Reveal>

                    {/* Active step */}
                    <Reveal delay={150} className="mt-10">
                        <div className="grid items-stretch gap-6 overflow-hidden rounded-3xl bg-white/[0.07] p-2 ring-1 ring-inset ring-white/15 backdrop-blur-md md:grid-cols-5">
                            <div key={`text-${step}-${lang}`} className="animate-slide-up p-6 sm:p-8 md:col-span-3">
                                <div className="flex items-center gap-3">
                                    <span className="rounded-full bg-marigold-400 px-3 py-1 text-xs font-bold text-brand-950">{steps[step].year}</span>
                                    <span className="text-xs font-medium text-white/50">
                                        {t('landing.stepOf', { n: step + 1, total: steps.length })}
                                    </span>
                                </div>
                                <h3 className="mt-5 text-2xl font-extrabold text-white sm:text-3xl">{steps[step].title}</h3>
                                <p className="mt-3 text-base leading-relaxed text-white/80 sm:text-lg">{steps[step].text}</p>
                                <div className="mt-8 flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => goStep(step - 1)}
                                        disabled={step === 0}
                                        aria-label={t('landing.prev')}
                                        className="rounded-xl bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                        <ChevronLeft className="h-5 w-5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => goStep(step + 1)}
                                        disabled={step === steps.length - 1}
                                        aria-label={t('landing.next')}
                                        className="rounded-xl bg-white/10 p-2.5 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                        <ChevronRight className="h-5 w-5" />
                                    </button>
                                    {playing && (
                                        <span key={`bar-${step}`} className="ml-3 h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                                            <span className="block h-full origin-left animate-[grow_4s_linear] bg-marigold-400" />
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="relative hidden min-h-[16rem] overflow-hidden rounded-2xl md:col-span-2 md:block">
                                {step === steps.length - 1 ? (
                                    <img key="nisai" src={PHOTOS.nisai} alt={nisaiPhoto.caption} className="absolute inset-0 h-full w-full animate-fade-in object-cover" />
                                ) : (
                                    <div key={`art-${step}`} className="absolute inset-0 flex animate-fade-in items-center justify-center bg-gradient-to-br from-brand-700 to-brand-900">
                                        <span className="select-none text-[9rem] font-extrabold leading-none text-white/10">{step + 1}</span>
                                        <TaranMark className="absolute h-16 w-16 text-white/70" />
                                    </div>
                                )}
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* Teachings: tabs by mat */}
            <section id="teachings" className="scroll-mt-16 py-20 sm:py-28">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    <SectionHeading eyebrow={t('landing.nav.teachings')} title={c.teachings.title} subtitle={c.teachings.subtitle} />

                    <Reveal delay={100} className="mt-10">
                        <div role="tablist" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
                            {c.teachings.groups.map((g, i) => (
                                <button
                                    key={g.name}
                                    type="button"
                                    role="tab"
                                    aria-selected={i === mat}
                                    onClick={() => setMat(i)}
                                    className={`flex flex-shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                                        i === mat
                                            ? 'bg-brand-800 text-white shadow-medium'
                                            : 'bg-white text-gray-700 ring-1 ring-inset ring-gray-200 hover:ring-brand-300'
                                    }`}
                                >
                                    {g.name}
                                    <span className={`rounded-full px-1.5 text-xs ${i === mat ? 'bg-white/20' : 'bg-gray-100 text-gray-500'}`}>
                                        {g.books.length}
                                    </span>
                                </button>
                            ))}
                        </div>

                        <div className="mt-6 grid gap-6 rounded-3xl border border-brand-100 bg-white p-6 shadow-soft sm:p-8 md:grid-cols-3">
                            <div key={`mat-${mat}-${lang}`} className="animate-fade-in md:border-r md:border-gray-100 md:pr-6">
                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                                    <BookOpen className="h-7 w-7" />
                                </div>
                                <h3 className="mt-4 text-2xl font-extrabold text-gray-900">{group.name}</h3>
                                <p className="mt-1 text-sm text-gray-500">{t('landing.granthCount', { count: group.books.length })}</p>
                            </div>
                            <ul className="grid content-start gap-3 sm:grid-cols-2 md:col-span-2">
                                {group.books.map((b, i) => (
                                    <li
                                        key={`${mat}-${b}`}
                                        className="flex animate-slide-up items-center gap-3 rounded-2xl bg-canvas px-4 py-3.5 transition-colors hover:bg-brand-50"
                                        style={{ animationDelay: `${i * 70}ms`, animationFillMode: 'backwards' }}
                                    >
                                        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-marigold-100 text-xs font-bold text-marigold-600">
                                            {i + 1}
                                        </span>
                                        <span className="font-semibold text-gray-800">{b}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* Tirth kshetra + map */}
            <section id="tirth" className="scroll-mt-16 border-t border-gray-200/70 bg-white py-20 sm:py-28">
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                    <SectionHeading eyebrow={t('landing.nav.tirth')} title={c.tirth.title} subtitle={c.tirth.subtitle} />

                    <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {c.places.map((p, i) => {
                            const isActive = p.id === place.id;
                            return (
                                <Reveal key={p.id} delay={i * 90}>
                                    <div
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => setActivePlace(p.id)}
                                        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setActivePlace(p.id))}
                                        aria-pressed={isActive}
                                        className={`group h-full cursor-pointer overflow-hidden rounded-3xl border bg-white text-left transition-all duration-300 hover:-translate-y-1.5 ${
                                            isActive ? 'border-brand-500 shadow-lift ring-2 ring-brand-200' : 'border-gray-200 shadow-xs hover:shadow-medium'
                                        }`}
                                    >
                                        <div className="relative aspect-[4/3] w-full overflow-hidden">
                                            <PlaceImage place={p} />
                                            {p.image && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setPhoto({ src: p.image, caption: `${p.name} · ${p.place}` });
                                                    }}
                                                    aria-label={t('landing.viewPhoto')}
                                                    className="absolute right-3 top-3 rounded-full bg-white/85 p-2 text-brand-800 opacity-0 shadow-medium transition-opacity group-hover:opacity-100 focus:opacity-100"
                                                >
                                                    <Maximize2 className="h-4 w-4" />
                                                </button>
                                            )}
                                            {isActive && (
                                                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-marigold-400 px-2.5 py-1 text-[11px] font-bold text-brand-950 shadow-sm">
                                                    <MapPin className="h-3 w-3" />
                                                </span>
                                            )}
                                        </div>
                                        <div className="p-5">
                                            <h3 className="font-bold text-gray-900 transition-colors group-hover:text-brand-700">{p.name}</h3>
                                            <p className="mt-1 flex items-start gap-1 text-xs text-gray-500">
                                                <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
                                                {p.place}
                                            </p>
                                            <p className="mt-2 text-sm leading-relaxed text-gray-600">{p.text}</p>
                                        </div>
                                    </div>
                                </Reveal>
                            );
                        })}
                    </div>

                    <Reveal delay={100} className="mt-8 overflow-hidden rounded-3xl border border-gray-200 bg-canvas shadow-soft">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-5 py-3">
                            <p key={place.id} className="animate-fade-in text-sm font-semibold text-gray-900">
                                <MapPin className="mr-1.5 inline h-4 w-4 text-brand-600" />
                                {place.name}
                                <span className="ml-2 font-normal text-gray-500">{place.place}</span>
                            </p>
                            <a
                                href={mapsLink(place.mapQuery)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                            >
                                {t('landing.openInMaps')}
                                <ExternalLink className="h-4 w-4" />
                            </a>
                        </div>
                        <iframe
                            key={place.id}
                            title={place.name}
                            src={mapsEmbed(place.mapQuery)}
                            className="h-80 w-full animate-fade-in sm:h-96"
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                        />
                    </Reveal>
                </div>
            </section>

            {/* Directory call-to-action */}
            <section className="px-4 py-20 sm:px-6 lg:px-8">
                <Reveal className="relative mx-auto max-w-5xl overflow-hidden rounded-4xl bg-brand-900 px-6 py-14 text-center shadow-lift sm:px-12">
                    <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-marigold-400/15 blur-2xl" />
                    <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-brand-500/30 blur-2xl" />
                    <div className="relative">
                        <div className="float-slow mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-inset ring-white/20">
                            <Users className="h-7 w-7 text-marigold-300" />
                        </div>
                        <h2 className="mt-5 text-2xl font-extrabold text-white sm:text-3xl">{t('landing.cta.title')}</h2>
                        <p className="mx-auto mt-3 max-w-xl text-white/75">{t('landing.cta.text')}</p>
                        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                            <button
                                type="button"
                                onClick={openDirectory}
                                className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-marigold-400 px-6 py-3.5 text-sm font-semibold text-brand-950 transition-all hover:-translate-y-0.5 hover:bg-marigold-300 hover:shadow-medium sm:w-auto"
                            >
                                {signedIn ? t('landing.openDirectory') : t('landing.memberLogin')}
                                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                            </button>
                            {!signedIn && (
                                <button
                                    type="button"
                                    onClick={() => navigate('/register')}
                                    className="inline-flex w-full items-center justify-center rounded-xl px-6 py-3.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/30 transition-colors hover:bg-white/10 sm:w-auto"
                                >
                                    {t('landing.cta.register')}
                                </button>
                            )}
                        </div>
                    </div>
                </Reveal>
            </section>

            <footer className="border-t border-gray-200 bg-white">
                <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                    <div className="flex flex-col items-center justify-between gap-3 text-sm text-gray-500 sm:flex-row">
                        <p className="flex items-center gap-2">
                            <TaranMark className="h-4 w-4 text-brand-700" />
                            <span lang="hi">{t('taran.mantra')}</span>
                            <span>· {t('landing.brand')}</span>
                        </p>
                        <button type="button" onClick={() => navigate('/privacy')} className="hover:text-brand-700 hover:underline">
                            {t('privacy.linkLabel')}
                        </button>
                    </div>
                    <p className="mt-4 text-center text-[11px] leading-relaxed text-gray-400 sm:text-left">
                        {t('landing.photoCredits')}:{' '}
                        {PHOTO_CREDITS.map((cr, i) => (
                            <span key={cr.url}>
                                {i > 0 && ' · '}
                                <a href={cr.url} target="_blank" rel="noreferrer" className="hover:text-brand-700 hover:underline">
                                    {cr.what}, {cr.author}
                                </a>{' '}
                                ({cr.license})
                            </span>
                        ))}
                    </p>
                </div>
            </footer>

            {/* Back to top */}
            <button
                type="button"
                onClick={() => scrollTo('top')}
                aria-label={t('landing.backToTop')}
                className={`fixed bottom-6 right-6 z-30 rounded-full bg-brand-800 p-3 text-white shadow-lift transition-all duration-300 hover:-translate-y-1 hover:bg-brand-700 ${
                    scrolled ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
                }`}
            >
                <ArrowUp className="h-5 w-5" />
            </button>

            <Lightbox photo={photo} onClose={() => setPhoto(null)} />
        </div>
    );
};

export default Landing;
