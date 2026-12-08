import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Users, UserCheck, Clock, Bell, TrendingUp, RefreshCw } from 'lucide-react';
import { getAllUsersThunk } from '../features/admin/adminSlice';
import { GroupedBarChart, DonutChart, StackedBarList, PercentBars, Legend, COLORS } from './admin-ui/Charts';
import { Card } from './admin-ui/ui';
import { categoryLabel, flattenMembers, summarizeUser, lastMonths, monthKey } from './admin-ui/adminData';
import { t, getLanguage } from '../i18n';

const AdminOverview = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { users, loading, error } = useSelector((state) => state.admin);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [months, setMonths] = useState('all');
    const refresh = () => dispatch(getAllUsersThunk()).then(() => setLastUpdated(new Date()));

    useEffect(() => {
        refresh();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const hour = new Date().getHours();
    const greeting = hour < 12 ? t('admin.overview.goodMorning') : hour < 17 ? t('admin.overview.goodAfternoon') : t('admin.overview.goodEvening');

    const accounts = useMemo(() => (users || []).map(summarizeUser), [users]);
    const members = useMemo(() => flattenMembers(users || []), [users]);

    const stats = useMemo(() => {
        const approved = members.filter((m) => m.isApproved).length;
        const pending = members.length - approved;
        const requested = accounts.filter((a) => a.approvalRequested && a.pending > 0).length;
        const monthAgo = Date.now() - 30 * 86400000;
        const newAccounts = accounts.filter((a) => new Date(a.createdAt).getTime() > monthAgo).length;
        const newMembers = members.filter((m) => new Date(m.createdAt).getTime() > monthAgo).length;
        return {
            accounts: accounts.length,
            members: members.length,
            approved,
            pending,
            requested,
            newAccounts,
            newMembers,
            approvalRate: members.length ? Math.round((approved / members.length) * 100) : 0,
            avgFamily: accounts.length ? (members.length / accounts.length).toFixed(1) : '0',
        };
    }, [accounts, members]);

    // Months from the first sign-up until now (at least 6, at most 36)
    const allTimeMonths = useMemo(() => {
        const times = [...accounts, ...members].map((x) => new Date(x.createdAt).getTime()).filter((t) => !Number.isNaN(t));
        if (!times.length) return 6;
        const first = new Date(Math.min(...times));
        const now = new Date();
        const diff = (now.getFullYear() - first.getFullYear()) * 12 + now.getMonth() - first.getMonth() + 1;
        return Math.min(36, Math.max(6, diff));
    }, [accounts, members]);

    const growth = useMemo(() => {
        const span = months === 'all' ? allTimeMonths : months;
        const buckets = lastMonths(span).map((m) => ({ ...m, values: { accounts: 0, members: 0 } }));
        const index = Object.fromEntries(buckets.map((b, i) => [b.key, i]));
        accounts.forEach((a) => {
            const i = index[monthKey(a.createdAt)];
            if (i !== undefined) buckets[i].values.accounts += 1;
        });
        members.forEach((m) => {
            const i = index[monthKey(m.createdAt)];
            if (i !== undefined) buckets[i].values.members += 1;
        });
        return buckets.map((b) => ({
            ...b,
            title: `${b.label} ${b.year}`,
            shortLabel: span > 12 ? `${b.label} '${String(b.year).slice(2)}` : b.label,
        }));
    }, [accounts, members, months, allTimeMonths]);

    const byArea = useMemo(() => {
        const map = {};
        members.forEach((m) => {
            const key = m.userCategory || 'none';
            map[key] = map[key] || { approved: 0, pending: 0 };
            map[key][m.isApproved ? 'approved' : 'pending'] += 1;
        });
        accounts.forEach((a) => {
            const key = a.category || 'none';
            map[key] = map[key] || { approved: 0, pending: 0 };
        });
        return Object.entries(map)
            .map(([key, v]) => ({
                key,
                label: key === 'none' ? t('common.notSet') : categoryLabel(key),
                parts: [
                    { key: 'approved', label: t('common.approved'), value: v.approved, color: COLORS.approved },
                    { key: 'pending', label: t('common.pending'), value: v.pending, color: COLORS.pending },
                ],
            }))
            .sort((a, b) => b.parts[0].value + b.parts[1].value - (a.parts[0].value + a.parts[1].value));
    }, [accounts, members]);

    const completeness = useMemo(() => {
        const total = members.length;
        const has = (fn) => members.filter(fn).length;
        return [
            { key: 'dp', label: t('admin.overview.fieldPhoto'), value: has((m) => !!m.dp), total },
            { key: 'phone', label: t('common.phoneNumber'), value: has((m) => !!m.phoneNumber), total },
            { key: 'email', label: t('common.email'), value: has((m) => !!m.email), total },
            { key: 'dob', label: t('common.dateOfBirth'), value: has((m) => !!m.dob), total },
            { key: 'address', label: t('common.address'), value: has((m) => !!m.address), total },
        ];
    }, [members]);

    const accountStatus = useMemo(
        () => [
            { key: 'approved', label: t('admin.status.fullyApproved'), value: accounts.filter((a) => a.status === 'approved').length, color: COLORS.approved },
            { key: 'pending', label: t('admin.status.hasPending'), value: accounts.filter((a) => a.status === 'pending').length, color: COLORS.pending },
            { key: 'empty', label: t('admin.status.noMembersYet'), value: accounts.filter((a) => a.status === 'empty').length, color: COLORS.empty },
        ],
        [accounts]
    );

    // Dashboard tiles and charts link to the Accounts page, pre-filtered
    const goAccounts = (filters = {}) => {
        const qs = new URLSearchParams(Object.entries(filters).filter(([, v]) => v && v !== 'all')).toString();
        navigate(`/admin/users${qs ? `?${qs}` : ''}`);
    };

    const kpis = [
        { name: t('common.accounts'), value: stats.accounts, hint: t('admin.overview.newInLast30', { count: stats.newAccounts }), icon: Users, color: 'bg-brand-50 text-brand-600 ring-brand-100', onClick: () => goAccounts() },
        { name: t('common.members'), value: stats.members, hint: t('admin.overview.newMembersHint', { count: stats.newMembers, avg: stats.avgFamily }), icon: TrendingUp, color: 'bg-teal-50 text-teal-600 ring-teal-100', onClick: () => goAccounts() },
        { name: t('common.approved'), value: stats.approved, hint: t('admin.overview.approvalRateHint', { rate: stats.approvalRate }), icon: UserCheck, color: 'bg-emerald-50 text-emerald-600 ring-emerald-100', onClick: () => goAccounts({ status: 'approved' }) },
        { name: t('admin.overview.pendingApproval'), value: stats.pending, hint: t('admin.overview.pendingApprovalHint'), icon: Clock, color: 'bg-amber-50 text-amber-600 ring-amber-100', onClick: () => goAccounts({ status: 'pending' }) },
        { name: t('admin.overview.approvalRequests'), value: stats.requested, hint: t('admin.overview.approvalRequestsHint'), icon: Bell, color: 'bg-rose-50 text-rose-600 ring-rose-100', onClick: () => goAccounts({ status: 'requested' }) },
    ];

    if (loading && !users?.length) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
            </div>
        );
    }

    if (error && !users?.length) {
        return (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 text-sm text-red-700">
                {t('admin.overview.loadError', { error: error.message || t('common.unknownError') })}
                <button onClick={refresh} className="ml-3 underline">{t('common.tryAgain')}</button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Welcome banner */}
            <section className="hero-band rounded-3xl px-6 py-7 shadow-medium sm:px-8">
                <div className="relative z-10 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="text-sm font-medium text-brand-100/90"><span lang="hi" className="text-marigold-300">{t('taran.greeting')}</span>, {greeting.toLowerCase()}</p>
                        <h1 className="mt-1 text-2xl font-extrabold tracking-tight !text-white sm:text-3xl">{t('admin.overview.title')}</h1>
                        <p className="mt-2 max-w-xl text-sm text-brand-100/80">
                            {stats.pending > 0
                                ? t(stats.pending > 1 ? 'admin.overview.pendingMany' : 'admin.overview.pendingOne', { count: stats.pending }) + (stats.requested ? t(stats.requested > 1 ? 'admin.overview.acrossFamilies' : 'admin.overview.acrossFamily', { count: stats.requested }) : '') + '.'
                                : t('admin.overview.allApproved')}
                            {lastUpdated && <span className="ml-1 text-brand-200/70">{t('admin.overview.updated')} {lastUpdated.toLocaleTimeString(getLanguage() === 'hi' ? 'hi-IN' : 'en-IN', { hour: '2-digit', minute: '2-digit' })}.</span>}
                        </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                        {stats.pending > 0 && (
                            <button
                                onClick={() => goAccounts({ status: 'pending' })}
                                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 shadow-soft transition hover:-translate-y-0.5 hover:bg-brand-50"
                            >
                                <Clock className="h-4 w-4" /> {t('admin.overview.reviewPending')}
                            </button>
                        )}
                        <button
                            onClick={refresh}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 backdrop-blur transition hover:bg-white/20 disabled:opacity-60"
                        >
                            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> {t('common.refresh')}
                        </button>
                    </div>
                </div>
            </section>

            {/* KPI cards */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                {kpis.map((k) => (
                    <button
                        key={k.name}
                        type="button"
                        onClick={k.onClick}
                        className="group relative overflow-hidden text-left rounded-2xl border border-gray-200/70 bg-white p-5 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-medium"
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">{k.name}</p>
                            <span className={`rounded-xl p-2 ring-1 ring-inset ${k.color}`}>
                                <k.icon className="h-4 w-4" />
                            </span>
                        </div>
                        <p className="mt-3 font-display text-3xl font-extrabold tabular-nums tracking-tight text-gray-900">{k.value}</p>
                        <p className="mt-1 text-xs text-gray-500 line-clamp-2">{k.hint}</p>
                    </button>
                ))}
            </div>

            {/* Growth + account status */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <Card
                    className="xl:col-span-2"
                    title={t('admin.overview.signupsTitle')}
                    subtitle="New family accounts and members added each month. Hover a month for exact numbers."
                    action={
                        <div className="inline-flex rounded-xl bg-gray-100 p-1 text-xs">
                            {[6, 12, 'all'].map((n) => (
                                <button
                                    key={n}
                                    onClick={() => setMonths(n)}
                                    className={`whitespace-nowrap px-2.5 py-1 rounded-lg font-medium transition-colors ${months === n ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'}`}
                                >
                                    {n === 'all' ? t('admin.overview.allTime') : `${n}m`}
                                </button>
                            ))}
                        </div>
                    }
                >
                    <Legend items={[{ label: t('common.accounts'), color: COLORS.accounts }, { label: t('common.members'), color: COLORS.members }]} />
                    <div className="mt-3">
                        <GroupedBarChart
                            data={growth}
                            series={[
                                { key: 'accounts', label: t('common.accounts'), color: COLORS.accounts },
                                { key: 'members', label: t('common.members'), color: COLORS.members },
                            ]}
                        />
                    </div>
                </Card>

                <Card title={t('admin.overview.byStatusTitle')} subtitle="Click a segment to see those accounts.">
                    <DonutChart
                        segments={accountStatus}
                        centerValue={stats.accounts}
                        centerLabel="accounts"
                        onSegmentClick={(key) => goAccounts({ status: key })}
                    />
                </Card>
            </div>

            {/* Areas + completeness */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card
                    title={t('admin.overview.byAreaTitle')}
                    subtitle="Click an area to see its accounts."
                    action={<Legend items={[{ label: t('common.approved'), color: COLORS.approved }, { label: t('common.pending'), color: COLORS.pending }]} />}
                >
                    <StackedBarList
                        rows={byArea}
                        onRowClick={(key) => goAccounts({ area: key })}
                    />
                </Card>
                <Card title={t('admin.overview.completenessTitle')} subtitle="Share of members who have filled in each field.">
                    <PercentBars rows={completeness} />
                </Card>
            </div>

        </div>
    );
};

export default AdminOverview;
