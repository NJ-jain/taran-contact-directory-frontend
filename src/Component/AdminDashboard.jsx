import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { LayoutDashboard, Users, ShieldCheck, LogOut, Menu, X, ExternalLink, ChevronRight } from 'lucide-react';
import TaranMark from './TaranMark';
import LanguageSwitcher from './LanguageSwitcher';
import { logout } from '../features/auth/authSlice';
import { clearAdminData } from '../features/admin/adminSlice';
import { getAdminSession, clearSessions } from '../utils/authToken';
import { t } from '../i18n';

const NAV = [
    {
        get section() { return t('admin.nav.overview'); },
        items: [{ key: 'dashboard', get name() { return t('admin.nav.dashboard'); }, path: '/admin', icon: LayoutDashboard, get hint() { return t('admin.nav.dashboardHint'); } }],
    },
    {
        get section() { return t('admin.nav.manage'); },
        items: [
            { key: 'users', get name() { return t('common.accounts'); }, path: '/admin/users', icon: Users, get hint() { return t('admin.nav.accountsHint'); }, badge: 'pending' },
            { key: 'admins', get name() { return t('admin.nav.roles'); }, path: '/admin/admins', icon: ShieldCheck, get hint() { return t('admin.nav.rolesHint'); } },
        ],
    },
];

const ALL_ITEMS = NAV.flatMap((g) => g.items);

const BrandMark = ({ className = '' }) => (
    <div className={`flex items-center gap-3 ${className}`}>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600">
            <TaranMark className="h-[22px] w-[22px] text-white" />
        </div>
        <div className="leading-tight">
            <p className="font-display text-[15px] font-bold text-white">{t('app.name')}</p>
            <p className="text-[11px] font-medium text-brand-200/80">{t('admin.shell.console')}</p>
        </div>
    </div>
);

const AdminDashboard = ({ children, activePage }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useDispatch();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const users = useSelector((state) => state.admin.users);

    const admin = getAdminSession();
    const adminEmail = admin?.email || 'admin';
    const initial = adminEmail.charAt(0).toUpperCase();
    const current = ALL_ITEMS.find((i) => i.key === activePage) || ALL_ITEMS[0];
    const onDetailPage = location.pathname.startsWith('/admin/members/');

    // Members waiting for approval, shown as a badge next to "Accounts"
    const pendingCount = useMemo(
        () => (users || []).reduce((n, u) => n + (u.members || []).filter((m) => !m.isApproved).length, 0),
        [users]
    );

    useEffect(() => setSidebarOpen(false), [location.pathname]);

    useEffect(() => {
        if (!sidebarOpen) return undefined;
        const onKey = (e) => e.key === 'Escape' && setSidebarOpen(false);
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [sidebarOpen]);

    const handleLogout = () => {
        // Clears both tokens and the cached admin data, so protected pages close immediately
        dispatch(logout());
        dispatch(clearAdminData());
        clearSessions();
        navigate('/login', { replace: true });
    };

    const sidebar = (
        <div className="flex h-full flex-col bg-ink text-gray-300">
            <div className="flex h-16 items-center justify-between px-5">
                <BrandMark />
                <button
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white lg:hidden"
                    aria-label={t('common.closeMenu')}
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 pt-4">
                {NAV.map((group) => (
                    <div key={group.section} className="mb-6">
                        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">{group.section}</p>
                        <ul className="space-y-1">
                            {group.items.map((item) => {
                                const active = item.key === activePage;
                                const badge = item.badge === 'pending' && pendingCount > 0 ? pendingCount : null;
                                return (
                                    <li key={item.key}>
                                        <button
                                            onClick={() => navigate(item.path)}
                                            aria-current={active ? 'page' : undefined}
                                            className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                                                active
                                                    ? 'bg-white/[0.09] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]'
                                                    : 'text-gray-400 hover:bg-white/[0.05] hover:text-gray-100'
                                            }`}
                                        >
                                            {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand-400" />}
                                            <span
                                                className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                                                    active ? 'bg-brand-500/20 text-brand-200' : 'bg-white/[0.04] text-gray-400 group-hover:text-gray-200'
                                                }`}
                                            >
                                                <item.icon className="h-4 w-4" />
                                            </span>
                                            <span className="flex-1 text-left">{item.name}</span>
                                            {badge && (
                                                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-inset ring-amber-400/30">
                                                    {badge}
                                                </span>
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            <div className="space-y-3 p-3">
                <a
                    href="/directory"
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl border border-ink-line px-3 py-2.5 text-sm text-gray-400 transition-colors hover:border-white/20 hover:text-white"
                >
                    {t('admin.shell.viewPublic')}
                    <ExternalLink className="h-4 w-4" />
                </a>
                <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-3 ring-1 ring-inset ring-white/[0.06]">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-marigold-300 text-sm font-bold text-brand-950">
                        {initial}
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white" title={adminEmail}>
                            {adminEmail}
                        </p>
                        <p className="text-[11px] text-gray-500">{t('admin.shell.administrator')}</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        title={t('common.logout')}
                        aria-label={t('common.logout')}
                        className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-500/15 hover:text-red-300"
                    >
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-canvas">
            {/* Mobile drawer */}
            <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? '' : 'pointer-events-none'}`}>
                <div
                    onClick={() => setSidebarOpen(false)}
                    className={`absolute inset-0 bg-ink/60 backdrop-blur-sm transition-opacity ${sidebarOpen ? 'opacity-100' : 'opacity-0'}`}
                />
                <aside
                    className={`absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl transition-transform duration-300 ease-out ${
                        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
                    }`}
                >
                    {sidebar}
                </aside>
            </div>

            {/* Desktop sidebar */}
            <aside className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-[17rem] lg:flex-col">{sidebar}</aside>

            <div className="lg:pl-[17rem]">
                {/* Top bar */}
                <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-gray-200/70 bg-white/75 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
                    <button
                        type="button"
                        className="-ml-1 rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
                        onClick={() => setSidebarOpen(true)}
                        aria-label={t('common.openMenu')}
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-gray-400">
                            <span>{t('admin.shell.admin')}</span>
                            <ChevronRight className="h-3 w-3" />
                            <button onClick={() => navigate(current.path)} className="hover:text-gray-700">
                                {current.name}
                            </button>
                            {onDetailPage && (
                                <>
                                    <ChevronRight className="h-3 w-3" />
                                    <span className="text-gray-500">{t('common.account')}</span>
                                </>
                            )}
                        </div>
                        <p className="truncate text-sm font-semibold text-gray-900">{current.hint}</p>
                    </div>

                    <div className="flex items-center gap-2">
                        <LanguageSwitcher />
                        <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/15 sm:inline-flex">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            {t('admin.shell.signedIn')}
                        </span>
                        <div
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-marigold-300 text-sm font-bold text-brand-950 ring-2 ring-white"
                            title={adminEmail}
                        >
                            {initial}
                        </div>
                    </div>
                </header>

                <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
                    <div className="mx-auto max-w-7xl animate-fade-in">{children}</div>
                </main>
            </div>
        </div>
    );
};

export default AdminDashboard;
