import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
    Users,
    UserCheck,
    Clock,
    Bell,
    TrendingUp,
    RefreshCw,
    Search,
    ChevronUp,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CheckCircle,
    Eye,
    X,
} from 'lucide-react';
import { getAllUsersThunk, approveMemberThunk } from '../features/admin/adminSlice';
import Avatar from './Avatar';
import { GroupedBarChart, DonutChart, StackedBarList, PercentBars, Legend, COLORS } from './admin-ui/Charts';
import {
    CATEGORY_LABELS,
    categoryLabel,
    fullName,
    formatDate,
    timeAgo,
    flattenMembers,
    summarizeUser,
    lastMonths,
    monthKey,
} from './admin-ui/adminData';

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
    { key: 'all', label: 'All accounts' },
    { key: 'pending', label: 'Has pending members' },
    { key: 'requested', label: 'Requested approval' },
    { key: 'approved', label: 'Fully approved' },
    { key: 'empty', label: 'No members yet' },
];

const Card = ({ title, subtitle, action, children, className = '' }) => (
    <section className={`bg-white rounded-xl shadow-sm ring-1 ring-gray-200 ${className}`}>
        <header className="flex items-start justify-between gap-3 px-5 pt-5">
            <div>
                <h2 className="text-base font-semibold text-gray-900">{title}</h2>
                {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
            </div>
            {action}
        </header>
        <div className="p-5">{children}</div>
    </section>
);

const StatusBadge = ({ status }) => {
    const map = {
        approved: ['Approved', 'bg-green-50 text-green-700 ring-green-600/20'],
        pending: ['Pending', 'bg-amber-50 text-amber-700 ring-amber-600/20'],
        empty: ['No members', 'bg-gray-50 text-gray-600 ring-gray-500/20'],
    };
    const [label, cls] = map[status] || map.empty;
    return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}>{label}</span>;
};

const SortHeader = ({ label, field, sort, onSort, className = '' }) => (
    <th scope="col" className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 ${className}`}>
        <button type="button" onClick={() => onSort(field)} className="inline-flex items-center gap-1 hover:text-gray-900">
            {label}
            {sort.field === field ? (
                sort.dir === 'asc' ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />
            ) : (
                <ChevronDown className="h-3.5 w-3.5 opacity-20" />
            )}
        </button>
    </th>
);

const AdminOverview = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { users, loading, error, approvingIds = [] } = useSelector((state) => state.admin);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [months, setMonths] = useState('all');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [areaFilter, setAreaFilter] = useState('all');
    const [sort, setSort] = useState({ field: 'createdAt', dir: 'desc' });
    const [page, setPage] = useState(1);
    const [pendingSearch, setPendingSearch] = useState('');
    const tableRef = useRef(null);

    const refresh = () => dispatch(getAllUsersThunk()).then(() => setLastUpdated(new Date()));

    useEffect(() => {
        refresh();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => setPage(1), [search, statusFilter, areaFilter, sort]);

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
                label: key === 'none' ? 'Not set' : categoryLabel(key),
                parts: [
                    { key: 'approved', label: 'Approved', value: v.approved, color: COLORS.approved },
                    { key: 'pending', label: 'Pending', value: v.pending, color: COLORS.pending },
                ],
            }))
            .sort((a, b) => b.parts[0].value + b.parts[1].value - (a.parts[0].value + a.parts[1].value));
    }, [accounts, members]);

    const completeness = useMemo(() => {
        const total = members.length;
        const has = (fn) => members.filter(fn).length;
        return [
            { key: 'dp', label: 'Profile photo', value: has((m) => !!m.dp), total },
            { key: 'phone', label: 'Phone number', value: has((m) => !!m.phoneNumber), total },
            { key: 'email', label: 'Email', value: has((m) => !!m.email), total },
            { key: 'dob', label: 'Date of birth', value: has((m) => !!m.dob), total },
            { key: 'address', label: 'Address', value: has((m) => !!m.address), total },
        ];
    }, [members]);

    const accountStatus = useMemo(
        () => [
            { key: 'approved', label: 'Fully approved', value: accounts.filter((a) => a.status === 'approved').length, color: COLORS.approved },
            { key: 'pending', label: 'Has pending members', value: accounts.filter((a) => a.status === 'pending').length, color: COLORS.pending },
            { key: 'empty', label: 'No members yet', value: accounts.filter((a) => a.status === 'empty').length, color: COLORS.empty },
        ],
        [accounts]
    );

    const pendingMembers = useMemo(() => {
        const q = pendingSearch.trim().toLowerCase();
        const requestedIds = new Set(accounts.filter((a) => a.approvalRequested).map((a) => a._id));
        return members
            .filter((m) => !m.isApproved)
            .filter((m) => !q || `${fullName(m)} ${m.userEmail} ${m.phoneNumber || ''}`.toLowerCase().includes(q))
            .map((m) => ({ ...m, requested: requestedIds.has(m.userId) }))
            .sort((a, b) => Number(b.requested) - Number(a.requested) || new Date(b.createdAt) - new Date(a.createdAt));
    }, [members, accounts, pendingSearch]);

    const filteredAccounts = useMemo(() => {
        const q = search.trim().toLowerCase();
        const list = accounts.filter((a) => {
            if (areaFilter !== 'all' && (a.category || 'none') !== areaFilter) return false;
            if (statusFilter === 'requested' && !(a.approvalRequested && a.pending > 0)) return false;
            if (['pending', 'approved', 'empty'].includes(statusFilter) && a.status !== statusFilter) return false;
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

    const pageCount = Math.max(1, Math.ceil(filteredAccounts.length / PAGE_SIZE));
    const pageRows = filteredAccounts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const onSort = (field) =>
        setSort((s) => (s.field === field ? { field, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { field, dir: field === 'email' || field === 'category' ? 'asc' : 'desc' }));

    const focusTable = (patch) => {
        if (patch.status !== undefined) setStatusFilter(patch.status);
        if (patch.area !== undefined) setAreaFilter(patch.area);
        tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const openAccount = (userId) => navigate(`/admin/members/${userId}`);
    const approve = (memberId) => dispatch(approveMemberThunk(memberId));

    const kpis = [
        { name: 'Accounts', value: stats.accounts, hint: `+${stats.newAccounts} in last 30 days`, icon: Users, color: 'bg-blue-600', onClick: () => focusTable({ status: 'all', area: 'all' }) },
        { name: 'Members', value: stats.members, hint: `+${stats.newMembers} in last 30 days · ${stats.avgFamily} per family`, icon: TrendingUp, color: 'bg-teal-600', onClick: () => navigate('/admin/members') },
        { name: 'Approved', value: stats.approved, hint: `${stats.approvalRate}% of all members`, icon: UserCheck, color: 'bg-green-600', onClick: () => focusTable({ status: 'approved' }) },
        { name: 'Pending approval', value: stats.pending, hint: 'Members not yet visible publicly', icon: Clock, color: 'bg-amber-500', onClick: () => document.getElementById('pending-approvals')?.scrollIntoView({ behavior: 'smooth' }) },
        { name: 'Approval requests', value: stats.requested, hint: 'Families waiting on you', icon: Bell, color: 'bg-rose-500', onClick: () => focusTable({ status: 'requested' }) },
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
                Could not load dashboard data: {error.message || 'unknown error'}
                <button onClick={refresh} className="ml-3 underline">Try again</button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Dashboard</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        Growth, approvals and data quality across the directory.
                        {lastUpdated && <span className="ml-1 text-gray-400">Updated {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}.</span>}
                    </p>
                </div>
                <button
                    onClick={refresh}
                    disabled={loading}
                    className="inline-flex items-center gap-2 self-start rounded-lg bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-60"
                >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </button>
            </div>

            {/* KPI cards */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
                {kpis.map((k) => (
                    <button
                        key={k.name}
                        type="button"
                        onClick={k.onClick}
                        className="group text-left rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-blue-300"
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">{k.name}</p>
                            <span className={`rounded-lg p-1.5 ${k.color}`}>
                                <k.icon className="h-4 w-4 text-white" />
                            </span>
                        </div>
                        <p className="mt-2 text-2xl sm:text-3xl font-semibold tabular-nums text-gray-900">{k.value}</p>
                        <p className="mt-1 text-xs text-gray-500 line-clamp-2">{k.hint}</p>
                    </button>
                ))}
            </div>

            {/* Growth + account status */}
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <Card
                    className="xl:col-span-2"
                    title="Sign-ups over time"
                    subtitle="New family accounts and members added each month. Hover a month for exact numbers."
                    action={
                        <div className="inline-flex rounded-lg ring-1 ring-gray-200 p-0.5 text-xs">
                            {[6, 12, 'all'].map((n) => (
                                <button
                                    key={n}
                                    onClick={() => setMonths(n)}
                                    className={`px-2.5 py-1 rounded-md ${months === n ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'}`}
                                >
                                    {n === 'all' ? 'All time' : `${n}m`}
                                </button>
                            ))}
                        </div>
                    }
                >
                    <Legend items={[{ label: 'Accounts', color: COLORS.accounts }, { label: 'Members', color: COLORS.members }]} />
                    <div className="mt-3">
                        <GroupedBarChart
                            data={growth}
                            series={[
                                { key: 'accounts', label: 'Accounts', color: COLORS.accounts },
                                { key: 'members', label: 'Members', color: COLORS.members },
                            ]}
                        />
                    </div>
                </Card>

                <Card title="Accounts by status" subtitle="Click a segment to filter the accounts table.">
                    <DonutChart
                        segments={accountStatus}
                        centerValue={stats.accounts}
                        centerLabel="accounts"
                        active={statusFilter}
                        onSegmentClick={(key) => focusTable({ status: statusFilter === key ? 'all' : key })}
                    />
                </Card>
            </div>

            {/* Areas + completeness */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card
                    title="Members by area"
                    subtitle="Click an area to filter the accounts table."
                    action={<Legend items={[{ label: 'Approved', color: COLORS.approved }, { label: 'Pending', color: COLORS.pending }]} />}
                >
                    <StackedBarList
                        rows={byArea}
                        active={areaFilter}
                        onRowClick={(key) => focusTable({ area: areaFilter === key ? 'all' : key })}
                    />
                </Card>
                <Card title="Profile completeness" subtitle="Share of members who have filled in each field.">
                    <PercentBars rows={completeness} />
                </Card>
            </div>

            {/* Pending approvals */}
            <div id="pending-approvals" className="scroll-mt-20">
                <Card
                    title={`Pending approvals (${pendingMembers.length})`}
                    subtitle="Members not yet shown in the public directory. Families that clicked “Request approval” are listed first."
                    action={
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                            <input
                                value={pendingSearch}
                                onChange={(e) => setPendingSearch(e.target.value)}
                                placeholder="Search pending…"
                                className="w-40 sm:w-56 rounded-lg border border-gray-300 py-2 pl-8 pr-3 text-sm focus:border-blue-500 focus:ring-blue-500"
                            />
                        </div>
                    }
                >
                    {pendingMembers.length === 0 ? (
                        <div className="flex items-center gap-2 text-sm text-green-700">
                            <CheckCircle className="h-5 w-5" /> Nothing waiting. Every member is approved.
                        </div>
                    ) : (
                        <div className="-mx-5 -mb-5 overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Member</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Account</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 hidden md:table-cell">Area</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 hidden lg:table-cell">Added</th>
                                        <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 bg-white">
                                    {pendingMembers.slice(0, 50).map((m) => {
                                        const busy = approvingIds.includes(m._id);
                                        return (
                                            <tr key={m._id} className="hover:bg-gray-50">
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar src={m.dp} name={fullName(m)} size="sm" />
                                                        <div className="min-w-0">
                                                            <p className="font-medium text-gray-900 truncate">
                                                                {fullName(m)}
                                                                {m.familyHead && <span className="ml-1.5 text-[10px] uppercase tracking-wide text-blue-600">Head</span>}
                                                            </p>
                                                            <p className="text-xs text-gray-500 truncate">{m.phoneNumber || m.email || 'No contact info'}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <button onClick={() => openAccount(m.userId)} title={m.userEmail} className="block max-w-[14rem] truncate text-blue-600 hover:text-blue-800 hover:underline text-left">
                                                        {m.userEmail}
                                                    </button>
                                                    {m.requested && (
                                                        <span className="ml-1.5 inline-flex items-center rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
                                                            Requested
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 text-gray-600 hidden md:table-cell">{categoryLabel(m.userCategory)}</td>
                                                <td className="px-4 py-3 text-gray-500 hidden lg:table-cell" title={formatDate(m.createdAt)}>{timeAgo(m.createdAt)}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end gap-2">
                                                        <button
                                                            onClick={() => openAccount(m.userId)}
                                                            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
                                                        >
                                                            <Eye className="h-3.5 w-3.5" /> Review
                                                        </button>
                                                        <button
                                                            onClick={() => approve(m._id)}
                                                            disabled={busy}
                                                            className="inline-flex items-center gap-1 rounded-md bg-green-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-60"
                                                        >
                                                            <CheckCircle className="h-3.5 w-3.5" /> {busy ? 'Approving…' : 'Approve'}
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            {pendingMembers.length > 50 && (
                                <p className="px-4 py-3 text-xs text-gray-500">Showing the first 50. Use search to narrow down.</p>
                            )}
                        </div>
                    )}
                </Card>
            </div>

            {/* Accounts table */}
            <div ref={tableRef} className="scroll-mt-20">
                <Card
                    title={`Family accounts (${filteredAccounts.length})`}
                    subtitle="Click an email to open the account, see every member and approve them."
                >
                    <div className="flex flex-col lg:flex-row gap-3 mb-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by email, member name, phone…"
                                className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:ring-blue-500"
                            />
                        </div>
                        <select
                            value={areaFilter}
                            onChange={(e) => setAreaFilter(e.target.value)}
                            className="rounded-lg border border-gray-300 py-2 px-3 text-sm focus:border-blue-500 focus:ring-blue-500"
                        >
                            <option value="all">All areas</option>
                            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>{v}</option>
                            ))}
                            <option value="none">Not set</option>
                        </select>
                    </div>
                    <div className="flex flex-wrap gap-2 mb-4">
                        {STATUS_FILTERS.map((f) => (
                            <button
                                key={f.key}
                                onClick={() => setStatusFilter(f.key)}
                                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition-colors ${
                                    statusFilter === f.key ? 'bg-gray-900 text-white ring-gray-900' : 'bg-white text-gray-600 ring-gray-300 hover:bg-gray-50'
                                }`}
                            >
                                {f.label}
                            </button>
                        ))}
                        {(statusFilter !== 'all' || areaFilter !== 'all' || search) && (
                            <button
                                onClick={() => {
                                    setStatusFilter('all');
                                    setAreaFilter('all');
                                    setSearch('');
                                }}
                                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-gray-500 hover:text-gray-900"
                            >
                                <X className="h-3 w-3" /> Clear filters
                            </button>
                        )}
                    </div>

                    <div className="-mx-5 overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    <SortHeader label="Email" field="email" sort={sort} onSort={onSort} />
                                    <SortHeader label="Area" field="category" sort={sort} onSort={onSort} className="hidden md:table-cell" />
                                    <SortHeader label="Members" field="members" sort={sort} onSort={onSort} />
                                    <SortHeader label="Pending" field="pending" sort={sort} onSort={onSort} />
                                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 hidden sm:table-cell">Status</th>
                                    <SortHeader label="Joined" field="createdAt" sort={sort} onSort={onSort} className="hidden lg:table-cell" />
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 bg-white">
                                {pageRows.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-10 text-center text-gray-500">No accounts match these filters.</td>
                                    </tr>
                                )}
                                {pageRows.map((a) => {
                                    const head = (a.members || []).find((m) => m.familyHead) || a.members?.[0];
                                    return (
                                        <tr key={a._id} className="hover:bg-blue-50/40 cursor-pointer" onClick={() => openAccount(a._id)}>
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
                                                        <p className="text-xs text-gray-500 truncate">{head ? fullName(head) : 'No members added'}</p>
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
                                                            Requested
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-gray-500 hidden lg:table-cell">{formatDate(a.createdAt)}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {pageCount > 1 && (
                        <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
                            <span>
                                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredAccounts.length)} of {filteredAccounts.length}
                            </span>
                            <div className="flex gap-1">
                                <button
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="rounded-md p-1.5 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-40"
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <span className="px-2 py-1">Page {page} of {pageCount}</span>
                                <button
                                    onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                                    disabled={page === pageCount}
                                    className="rounded-md p-1.5 ring-1 ring-gray-300 hover:bg-gray-50 disabled:opacity-40"
                                    aria-label="Next page"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </Card>
            </div>
        </div>
    );
};

export default AdminOverview;
