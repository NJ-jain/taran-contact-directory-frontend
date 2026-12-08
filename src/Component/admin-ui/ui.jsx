import React from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { t } from '../../i18n';

export const Card = ({ title, subtitle, action, children, className = '' }) => (
    <section className={`rounded-2xl border border-gray-200/70 bg-white shadow-soft ${className}`}>
        <header className="flex items-start justify-between gap-3 px-5 pt-5">
            <div>
                <h2 className="text-[15px] font-bold text-gray-900">{title}</h2>
                {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
            </div>
            {action}
        </header>
        <div className="p-5">{children}</div>
    </section>
);

export const StatusBadge = ({ status }) => {
    const map = {
        approved: [t('common.approved'), 'bg-green-50 text-green-700 ring-green-600/20'],
        pending: [t('common.pending'), 'bg-amber-50 text-amber-700 ring-amber-600/20'],
        empty: [t('admin.status.noMembers'), 'bg-gray-50 text-gray-600 ring-gray-500/20'],
    };
    const [label, cls] = map[status] || map.empty;
    return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}>{label}</span>;
};

export const SortHeader = ({ label, field, sort, onSort, className = '' }) => (
    <th scope="col" className={`px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-500 ${className}`}>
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
