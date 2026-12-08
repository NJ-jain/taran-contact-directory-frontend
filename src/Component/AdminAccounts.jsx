import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, ChevronRight as Arrow, RefreshCw, X } from 'lucide-react';
import { getAllUsersThunk } from '../features/admin/adminSlice';
import Avatar from './Avatar';
import { Card, StatusBadge, SortHeader } from './admin-ui/ui';
import { CATEGORY_LABELS, categoryLabel, fullName, formatDate, summarizeUser } from './admin-ui/adminData';
import { t } from '../i18n';

const PAGE_SIZE = 15;

const STATUS_FILTERS = [
    { key: 'all', get label() { return t('common.all'); } },
    { key: 'pending', get label() { return t('admin.status.hasPending'); } },
    { key: 'requested', get label() { return t('admin.status.requested'); } },
    { key: 'approved', get label() { return t('admin.status.fullyApproved'); } },
    { key: 'empty', get label() { return t('admin.status.noMembersYet'); } },
];

const matchesStatus = (a, status) => {
    if (status === 'all') return true;
    if (status === 'requested') return a.approvalRequested && a.pending > 0;
    return a.status === status;
};

// All family accounts. Filters live in the URL so the dashboard can link here pre-filtered.
const AdminAccounts = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { users, loading, error } = useSelector((state) => state.admin);
    const [params, setParams] = useSearchParams();
    const statusFilter = params.get('status') || 'all';
    const areaFilter = params.get('area') || 'all';
    const [search, setSearch] = useState(params.get('q') || '');
    const [sort, setSort] = useState({ field: 'createdAt', dir: 'desc' });
    const [page, setPage] = useState(1);

    useEffect(() => {
        dispatch(getAllUsersThunk());
    }, [dispatch]);

    useEffect(() => setPage(1), [search, statusFilter, areaFilter, sort]);

    const setFilter = (key, value) => {
        const next = new URLSearchParams(params);
        if (!value || value === 'all') next.delete(key);
        else next.set(key, value);
        setParams(next, { replace: true });
    };

    const accounts = useMemo(() => (users || []).map(summarizeUser), [users]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        const list = accounts.filter((a) => {
            if (areaFilter !== 'all' && (a.category || 'none') !== areaFilter) return false;
            if (!matchesStatus(a, statusFilter)) return false;
            if (!q) return true;
            const hay = [a.email, categoryLabel(a.category), ...(a.members || []).map((m) => `${fullName(m)} ${m.phoneNumber || ''} ${m.email || ''}`)]
                .join(' ')
                .toLowerCase();
            return hay.includes(q);
        });
        const dir = sort.dir === 'asc' ? 1 : -1;
        const val = (a) => {
            switch (sort.field) {
                case 'email':
                    return (a.email || '').toLowerCase();
                case 'category':
                    return categoryLabel(a.category).toLowerCase();
                case 'members':
                    return a.memberCount;
                case 'pending':
                    return a.pending;
                default:
                    return new Date(a.createdAt).getTime() || 0;
            }
        };
        return [...list].sort((x, y) => (val(x) > val(y) ? dir : val(x) < val(y) ? -dir : 0));
    }, [accounts, search, statusFilter, areaFilter, sort]);

    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const onSort = (field) =>
        setSort((s) =>
            s.field === field
                ? { field, dir: s.dir === 'asc' ? 'desc' : 'asc' }
                : { field, dir: field === 'email' || field === 'category' ? 'asc' : 'desc' }
        );

    const openAccount = (id) => navigate(`/admin/members/${id}`);
    const hasFilters = statusFilter !== 'all' || areaFilter !== 'all' || search;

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
                {t('admin.accounts.loadError', { error: error.message || t('common.unknownError') })}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{t('common.accounts')}</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        {t('admin.accounts.subtitle')}
                    </p>
                </div>
                <button
                    onClick={() => dispatch(getAllUsersThunk())}
                    disabled={loading}
                    className="inline-flex items-center gap-2 self-start rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-xs ring-1 ring-gray-200 transition hover:bg-gray-50 disabled:opacity-60"
                >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    {t('common.refresh')}
                </button>
            </div>

            <Card title={t('admin.accounts.countTitle', { shown: filtered.length, total: accounts.length })}>
                <div className="flex flex-col lg:flex-row gap-3 mb-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('admin.accounts.searchPlaceholder')}
                            className="w-full rounded-xl border border-gray-200 bg-gray-50/70 py-2.5 pl-9 pr-3 text-sm transition focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100"
                        />
                    </div>
                    <select
                        value={areaFilter}
                        onChange={(e) => setFilter('area', e.target.value)}
                        className="rounded-xl border border-gray-200 bg-gray-50/70 py-2.5 px-3 text-sm transition focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100"
                    >
                        <option value="all">{t('admin.accounts.allAreas')}</option>
                        {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                                {v}
                            </option>
                        ))}
                        <option value="none">{t('common.notSet')}</option>
                    </select>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                    {STATUS_FILTERS.map((f) => {
                        const count = accounts.filter((a) => matchesStatus(a, f.key)).length;
                        return (
                            <button
                                key={f.key}
                                onClick={() => setFilter('status', f.key)}
                                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition-colors ${
                                    statusFilter === f.key ? 'bg-brand-600 text-white ring-brand-600 shadow-glow' : 'bg-white text-gray-600 ring-gray-300 hover:bg-gray-50'
                                }`}
                            >
                                {f.label} <span className="opacity-60">{count}</span>
                            </button>
                        );
                    })}
                    {hasFilters && (
                        <button
                            onClick={() => {
                                setSearch('');
                                setParams({}, { replace: true });
                            }}
                            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-900"
                        >
                            <X className="h-3 w-3" /> {t('admin.accounts.clearFilters')}
                        </button>
                    )}
                </div>

                <div className="-mx-5 -mb-5 overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-sm">
                        <thead className="bg-gray-50/70">
                            <tr>
                                <SortHeader label={t('common.account')} field="email" sort={sort} onSort={onSort} />
                                <SortHeader label={t('common.area')} field="category" sort={sort} onSort={onSort} className="hidden md:table-cell" />
                                <SortHeader label={t('common.members')} field="members" sort={sort} onSort={onSort} />
                                <SortHeader label={t('common.pending')} field="pending" sort={sort} onSort={onSort} />
                                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 hidden sm:table-cell">{t('common.status')}</th>
                                <SortHeader label={t('common.joined')} field="createdAt" sort={sort} onSort={onSort} className="hidden lg:table-cell" />
                                <th className="w-8" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                            {rows.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                                        {t('admin.accounts.noMatch')}
                                    </td>
                                </tr>
                            )}
                            {rows.map((a) => {
                                const head = (a.members || []).find((m) => m.familyHead) || a.members?.[0];
                                return (
                                    <tr key={a._id} className="group hover:bg-brand-50/50 cursor-pointer transition-colors" onClick={() => openAccount(a._id)}>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar src={head?.dp} name={head ? fullName(head) : a.email} size="sm" />
                                                <div className="min-w-0">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            openAccount(a._id);
                                                        }}
                                                        title={a.email}
                                                        className="block max-w-[16rem] truncate font-medium text-blue-600 hover:text-blue-800 hover:underline text-left"
                                                    >
                                                        {a.email}
                                                    </button>
                                                    <p className="text-xs text-gray-500 truncate">{head ? fullName(head) : t('admin.accounts.noMembersAdded')}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{categoryLabel(a.category)}</td>
                                        <td className="px-4 py-3 tabular-nums text-gray-900">{a.memberCount}</td>
                                        <td className="px-4 py-3 tabular-nums">
                                            {a.pending > 0 ? <span className="font-medium text-amber-700">{a.pending}</span> : <span className="text-gray-400">0</span>}
                                        </td>
                                        <td className="px-4 py-3 hidden sm:table-cell">
                                            <div className="flex flex-wrap gap-1">
                                                <StatusBadge status={a.status} />
                                                {a.approvalRequested && a.pending > 0 && (
                                                    <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
                                                        {t('admin.accounts.requested')}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{formatDate(a.createdAt)}</td>
                                        <td className="pr-4 text-gray-300 group-hover:text-blue-600">
                                            <Arrow className="h-4 w-4" />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>

                    {pageCount > 1 && (
                        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 text-sm text-gray-600">
                            <span>
                                {t('common.rangeOf', { from: (page - 1) * PAGE_SIZE + 1, to: Math.min(page * PAGE_SIZE, filtered.length), total: filtered.length })}
                            </span>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="rounded-md p-1.5 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-40"
                                    aria-label={t('common.previousPage')}
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <span className="px-2">
                                    {t('common.pageOf', { page, total: pageCount })}
                                </span>
                                <button
                                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                                    disabled={page === pageCount}
                                    className="rounded-md p-1.5 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-40"
                                    aria-label={t('common.nextPage')}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </Card>
        </div>
    );
};

export default AdminAccounts;
