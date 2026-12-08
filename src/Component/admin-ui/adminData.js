// Shared helpers for the admin dashboard: labels, flattening and date buckets.

export const CATEGORY_LABELS = {
    ashoka_garden: 'Ashoka Garden',
    kolar: 'Kolar',
    mandideep: 'Mandideep',
    pansheel_nagar: 'Pansheel Nagar',
    mangalvara: 'Mangalvara',
};

export const categoryLabel = (key) => (key ? CATEGORY_LABELS[key] || key : 'Not set');

export const fullName = (m) => [m?.firstName, m?.lastName].filter(Boolean).join(' ') || 'Unnamed';

export const formatDate = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime())
        ? '—'
        : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const timeAgo = (value) => {
    if (!value) return '';
    const diff = Date.now() - new Date(value).getTime();
    const day = 86400000;
    if (diff < 3600000) return `${Math.max(1, Math.round(diff / 60000))} min ago`;
    if (diff < day) return `${Math.round(diff / 3600000)} h ago`;
    if (diff < 30 * day) return `${Math.round(diff / day)} d ago`;
    if (diff < 365 * day) return `${Math.round(diff / (30 * day))} mo ago`;
    return `${Math.round(diff / (365 * day))} y ago`;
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
        const label = d.toLocaleDateString('en-IN', { month: 'short' });
        return { key, label, year: d.getFullYear() };
    });
};

export const monthKey = (value) => {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};
