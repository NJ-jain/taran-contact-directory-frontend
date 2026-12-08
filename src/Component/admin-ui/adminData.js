
import { t, getLanguage } from '../../i18n';// Shared helpers for the admin dashboard: labels, flattening and date buckets.

export const CATEGORY_LABELS = {
    get ashoka_garden() { return t('areas.ashoka_garden'); },
    get kolar() { return t('areas.kolar'); },
    get mandideep() { return t('areas.mandideep'); },
    get pansheel_nagar() { return t('areas.pansheel_nagar'); },
    get mangalvara() { return t('areas.mangalvara'); },
};

export const categoryLabel = (key) => (key ? CATEGORY_LABELS[key] || key : t('common.notSet'));

export const fullName = (m) => [m?.firstName, m?.lastName].filter(Boolean).join(' ') || t('common.unnamed');

export const formatDate = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime())
        ? '—'
        : d.toLocaleDateString(getLanguage() === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const timeAgo = (value) => {
    if (!value) return '';
    const diff = Date.now() - new Date(value).getTime();
    const day = 86400000;
    if (diff < 3600000) return t('common.ago.minutes', { n: Math.max(1, Math.round(diff / 60000)) });
    if (diff < day) return t('common.ago.hours', { n: Math.round(diff / 3600000) });
    if (diff < 30 * day) return t('common.ago.days', { n: Math.round(diff / day) });
    if (diff < 365 * day) return t('common.ago.months', { n: Math.round(diff / (30 * day)) });
    return t('common.ago.years', { n: Math.round(diff / (365 * day)) });
};

// Every member, with the owning account attached.
export const flattenMembers = (users = []) =>
    users.flatMap((u) =>
        (u.members || []).map((m) => ({
            ...m,
            userId: u._id,
            userEmail: u.email,
            userCategory: u.category,
        }))
    );

// Per-account summary used by the tables.
export const summarizeUser = (u) => {
    const members = u.members || [];
    const approved = members.filter((m) => m.isApproved).length;
    const pending = members.length - approved;
    let status = 'empty';
    if (members.length && pending === 0) status = 'approved';
    else if (pending > 0) status = 'pending';
    return { ...u, memberCount: members.length, approved, pending, status };
};

// Last `count` calendar months, oldest first: [{ key: '2026-07', label: 'Jul' }, ...]
export const lastMonths = (count) => {
    const now = new Date();
    return Array.from({ length: count }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleDateString(getLanguage() === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short' });
        return { key, label, year: d.getFullYear() };
    });
};

export const monthKey = (value) => {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
