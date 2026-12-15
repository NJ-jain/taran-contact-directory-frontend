import React from 'react';
import { t } from '../i18n';

// Last line of defence: if any screen throws while rendering, show a short message with a
// Reload button instead of an empty white page.
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        console.error('App crashed:', error, info?.componentStack);
    }

    render() {
        if (!this.state.hasError) return this.props.children;
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
                <div className="max-w-md w-full rounded-2xl bg-white p-6 text-center shadow-medium">
                    <h1 className="text-xl font-bold text-gray-900">{t('common.crashTitle')}</h1>
                    <p className="mt-2 text-sm text-gray-600">{t('common.crashBody')}</p>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="mt-5 inline-flex items-center justify-center rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
                    >
                        {t('common.reload')}
                    </button>
                </div>
            </div>
        );
    }
}

export default ErrorBoundary;
