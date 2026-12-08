// Design tokens for the whole app (public site + admin panel).
// "primary" and "blue" share one brand palette (neem green), so every existing blue/primary class picks it up.
// "gray" uses cool slate tones for a cleaner, modern feel.
const brand = {
    // Deep "neem" green: calm, trustworthy, rooted in community tradition.
    50: '#eef7f3',
    100: '#d6ece2',
    200: '#acd7c4',
    300: '#78bca0',
    400: '#459c7d',
    500: '#2b8064',
    600: '#1f6b52',
    700: '#1a5744',
    800: '#164638',
    900: '#12392e',
    950: '#0a211b',
};

// Marigold accent (toran garlands, festive yellow). Use sparingly.
const marigold = {
    50: '#fdf7e8',
    100: '#fbecc4',
    200: '#f6d888',
    300: '#f0bf4a',
    400: '#e9a01b',
    500: '#cf850f',
    600: '#a8660c',
};

// Neutral greys with a faint green cast, so they sit well next to the brand green.
const slate = {
    50: '#f7f8f7',
    100: '#eff1ef',
    200: '#e1e5e2',
    300: '#c9cfcb',
    400: '#959e98',
    500: '#67716b',
    600: '#4b544f',
    700: '#39413c',
    800: '#242b27',
    900: '#161c19',
    950: '#0b0f0d',
};

module.exports = {
    content: ['./src/**/*.{js,ts,jsx,tsx}', './index.html'],
    theme: {
        extend: {
            screens: {
                xs: '375px',
                nj: '425px',
            },
            colors: {
                primary: brand,
                blue: brand,
                brand,
                marigold,
                gray: slate,
                ink: {
                    DEFAULT: '#10201a',
                    soft: '#172b24',
                    line: '#264038',
                },
                canvas: '#f4f6f4',
            },
            fontFamily: {
                sans: ['Mukta', 'system-ui', '-apple-system', 'Segoe UI', 'Noto Sans Devanagari', 'sans-serif'],
                display: ['Mukta', 'system-ui', 'sans-serif'],
            },
            borderRadius: {
                '4xl': '2rem',
            },
            boxShadow: {
                '2xs': '0 1px 1px rgba(16, 32, 26, 0.04)',
                xs: '0 1px 2px rgba(16, 32, 26, 0.05), 0 1px 1px rgba(16, 32, 26, 0.03)',
                soft: '0 1px 2px rgba(16, 32, 26, 0.04), 0 8px 24px -12px rgba(16, 32, 26, 0.12)',
                medium: '0 2px 4px rgba(16, 32, 26, 0.04), 0 16px 40px -16px rgba(16, 32, 26, 0.22)',
                lift: '0 4px 8px rgba(16, 32, 26, 0.04), 0 24px 48px -20px rgba(16, 32, 26, 0.28)',
                glow: '0 1px 2px rgba(16, 32, 26, 0.12)',
            },
            backdropBlur: {
                xs: '2px',
            },
            borderWidth: {
                3: '3px',
            },
            animation: {
                'fade-in': 'fadeIn 0.4s ease-out',
                'slide-up': 'slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%': { transform: 'translateY(8px)', opacity: '0' },
                    '100%': { transform: 'translateY(0)', opacity: '1' },
                },
            },
        },
    },
    plugins: [],
};
