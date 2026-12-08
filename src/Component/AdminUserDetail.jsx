import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Mail,
    Phone,
    MapPin,
    Cake,
    Calendar,
    CheckCircle,
    XCircle,
    ExternalLink,
    Copy,
    Check,
    Users,
    Clock,
    Bell,
    Crown,
} from 'lucide-react';
import { getAllUsersThunk, approveMemberThunk } from '../features/admin/adminSlice';
import Avatar from './Avatar';
import { ikUrl } from '../utils/imageUtils';
import { categoryLabel, fullName, formatDate, timeAgo, summarizeUser } from './admin-ui/adminData';
import { t } from '../i18n';

const ageFrom = (dob) => {
    if (!dob) return null;
    const d = new Date(dob);
    if (Number.isNaN(d.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - d.getFullYear();
    if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age -= 1;
    return age >= 0 && age < 130 ? age : null;
};

const CopyButton = ({ value }) => {
    const [done, setDone] = useState(false);
    if (!value) return null;
    return (
        <button
            type="button"
            title={t('common.copy')}
            onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard?.writeText(value).then(() => {
                    setDone(true);
                    setTimeout(() => setDone(false), 1200);
                });
            }}
            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
            {done ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
    );
};

const InfoRow = ({ icon: Icon, label, children }) => (
    <div className="flex items-start gap-2.5 py-1.5">
        <Icon className="h-4 w-4 mt-0.5 shrink-0 text-gray-400" />
        <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-wide text-gray-400">{label}</p>
            <div className="text-sm text-gray-900 break-words">{children || <span className="text-gray-400">{t('common.notProvided')}</span>}</div>
        </div>
    </div>
);

const MemberCard = ({ member, busy, onToggle }) => {
    const age = ageFrom(member.dob);
    return (
        <article
            className={`rounded-2xl bg-white shadow-soft ring-1 transition ${
                member.isApproved ? 'ring-gray-200/80' : 'ring-amber-300 shadow-[0_0_0_4px_rgba(251,191,36,0.12)]'
            }`}
        >
            <div className="flex items-start gap-4 p-5">
                <Avatar src={member.dp} name={fullName(member)} size="xl" />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-gray-900">{fullName(member)}</h3>
                        {member.familyHead && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">
                                <Crown className="h-3 w-3" /> {t('common.familyHead')}
                            </span>
                        )}
                        {member.isApproved ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                                <CheckCircle className="h-3 w-3" /> {t('admin.member.approvedPublic')}
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                                <Clock className="h-3 w-3" /> {t('admin.member.pendingHidden')}
                            </span>
                        )}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">
                        {t('admin.member.added')} {formatDate(member.createdAt)}
                        {member.updatedAt && member.updatedAt !== member.createdAt && <> {t('admin.member.edited')} {timeAgo(member.updatedAt)}</>}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 px-5">
                <InfoRow icon={Phone} label={t('common.phone')}>
                    {member.phoneNumber && (
                        <span className="inline-flex items-center gap-1">
                            <a href={`tel:${member.phoneNumber}`} className="text-blue-600 hover:underline">{member.phoneNumber}</a>
                            <CopyButton value={member.phoneNumber} />
                        </span>
                    )}
                </InfoRow>
                <InfoRow icon={Mail} label={t('common.email')}>
                    {member.email && (
                        <span className="inline-flex items-center gap-1">
                            <a href={`mailto:${member.email}`} className="text-blue-600 hover:underline break-all">{member.email}</a>
                            <CopyButton value={member.email} />
                        </span>
                    )}
                </InfoRow>
                <InfoRow icon={Cake} label={t('common.dateOfBirth')}>
                    {member.dob && (
                        <>
                            {formatDate(member.dob)}
                            {age !== null && <span className="text-gray-500"> · {age} {t('admin.member.years')}</span>}
                        </>
                    )}
                </InfoRow>
                <InfoRow icon={MapPin} label={t('common.address')}>{member.address}</InfoRow>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 px-5 py-3">
                {member.isApproved ? (
                    <button
                        onClick={() => {
                            if (window.confirm(t('admin.member.confirmReject', { name: fullName(member) }))) onToggle(member._id);
                        }}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 ring-1 ring-red-200 transition hover:bg-red-50 disabled:opacity-60"
                    >
                        <XCircle className="h-4 w-4" /> {busy ? 'Updating…' : t('admin.member.reject')}
                    </button>
                ) : (
                    <button
                        onClick={() => onToggle(member._id)}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(5,150,105,0.6)] transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                        <CheckCircle className="h-4 w-4" /> {busy ? 'Approving…' : t('admin.member.approve')}
                    </button>
                )}
                {member.phoneNumber && (
                    <a href={`tel:${member.phoneNumber}`} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-200 transition hover:bg-gray-50">
                        <Phone className="h-4 w-4" /> {t('common.call')}
                    </a>
                )}
                {member.phoneNumber && (
                    <a
                        href={`https://wa.me/${member.phoneNumber.replace(/\D/g, '').replace(/^(\d{10})$/, '91$1')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-200 transition hover:bg-gray-50"
                    >
                        {t('common.whatsapp')}
                    </a>
                )}
                {member.email && (
                    <a href={`mailto:${member.email}`} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-200 transition hover:bg-gray-50">
                        <Mail className="h-4 w-4" /> {t('common.email')}
                    </a>
                )}
                {member.isApproved && (
                    <a
                        href={`/details/${member._id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                    >
                        {t('admin.member.publicProfile')} <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                )}
            </div>
        </article>
    );
};

const AdminUserDetail = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { userId } = useParams();
    const { users, loading, error, approvingIds = [], approvalError } = useSelector((state) => state.admin);
    const [tab, setTab] = useState('all');

    useEffect(() => {
        if (!users?.length) dispatch(getAllUsersThunk());
    }, [dispatch, users?.length]);

    useEffect(() => {
        setTab('all');
        window.scrollTo({ top: 0 });
    }, [userId]);

    const account = useMemo(() => {
        const u = (users || []).find((x) => x._id === userId);
        return u ? summarizeUser(u) : null;
    }, [users, userId]);

    // Previous / next account in the same order as the dashboard (newest first)
    const { prevId, nextId, position } = useMemo(() => {
        const ids = (users || []).map((u) => u._id);
        const i = ids.indexOf(userId);
        return { prevId: i > 0 ? ids[i - 1] : null, nextId: i >= 0 && i < ids.length - 1 ? ids[i + 1] : null, position: i + 1 };
    }, [users, userId]);

    const toggle = (memberId) => dispatch(approveMemberThunk(memberId));

    const approveAll = () => {
        const pending = (account?.members || []).filter((m) => !m.isApproved && !approvingIds.includes(m._id));
        if (!pending.length) return;
        if (!window.confirm(t('admin.member.confirmApproveAll', { count: pending.length, email: account.email }))) return;
        pending.forEach((m) => dispatch(approveMemberThunk(m._id)));
    };

    if (loading && !users?.length) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
            </div>
        );
    }

    if (!account) {
        return (
            <div className="text-center py-16">
                <h3 className="text-lg font-medium text-gray-900">{t('admin.member.notFound')}</h3>
                <p className="text-sm text-gray-500 mt-1">{error?.message || t('admin.member.notFoundHint')}</p>
                <button onClick={() => navigate('/admin')} className="mt-4 text-blue-600 hover:underline text-sm">{t('admin.member.backToDashboard')}</button>
            </div>
        );
    }

    const members = [...(account.members || [])].sort((a, b) => Number(b.familyHead) - Number(a.familyHead) || Number(a.isApproved) - Number(b.isApproved));
    const shown = members.filter((m) => tab === 'all' || (tab === 'pending' ? !m.isApproved : m.isApproved));
    const pendingBusy = members.some((m) => !m.isApproved && approvingIds.includes(m._id));

    return (
        <div className="space-y-6">
            {/* Top navigation */}
            <div className="flex items-center justify-between gap-2">
                <button onClick={() => navigate('/admin/users')} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900">
                    <ArrowLeft className="h-4 w-4" /> {t('admin.member.allAccounts')}
                </button>
                <div className="flex items-center gap-1 text-sm text-gray-500">
                    <span className="hidden sm:inline mr-1">{t('admin.member.positionOf', { position, total: users.length })}</span>
                    <button
                        onClick={() => prevId && navigate(`/admin/members/${prevId}`, { replace: true })}
                        disabled={!prevId}
                        className="rounded-md p-1.5 ring-1 ring-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40"
                        aria-label={t('admin.member.previousAccount')}
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => nextId && navigate(`/admin/members/${nextId}`, { replace: true })}
                        disabled={!nextId}
                        className="rounded-md p-1.5 ring-1 ring-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40"
                        aria-label={t('admin.member.nextAccount')}
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>
            </div>

            {/* Account header */}
            <section className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-soft">
                <div
                    className="hero-band h-28 sm:h-36 bg-cover bg-center"
                    style={account.banner ? { backgroundImage: `url(${ikUrl(account.banner, { w: 1600 })})` } : undefined}
                />
                <div className="p-5 sm:p-6">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                        <div className="min-w-0">
                            <div className="flex items-center gap-1">
                                <a href={`mailto:${account.email}`} className="text-xl sm:text-2xl font-bold text-gray-900 hover:text-blue-700 break-all">
                                    {account.email}
                                </a>
                                <CopyButton value={account.email} />
                            </div>
                            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-500">
                                <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {categoryLabel(account.category)}</span>
                                <span className="text-gray-300">·</span>
                                <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" /> {t('common.joined')} {formatDate(account.createdAt)}</span>
                                {account.approvalRequested && account.pending > 0 && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
                                        <Bell className="h-3 w-3" /> {t('admin.status.requested')}
                                    </span>
                                )}
                            </div>
                            {account.aboutUs && <p className="mt-3 max-w-2xl text-sm text-gray-700 whitespace-pre-line">{account.aboutUs}</p>}
                        </div>

                        <div className="flex flex-col items-stretch sm:items-end gap-3 shrink-0">
                            <div className="grid grid-cols-3 gap-2 text-center">
                                <div className="rounded-lg bg-gray-50 px-4 py-2">
                                    <p className="text-xs text-gray-500 flex items-center justify-center gap-1"><Users className="h-3 w-3" /> {t('common.members')}</p>
                                    <p className="text-xl font-semibold tabular-nums">{account.memberCount}</p>
                                </div>
                                <div className="rounded-lg bg-green-50 px-4 py-2">
                                    <p className="text-xs text-green-700">{t('common.approved')}</p>
                                    <p className="text-xl font-semibold tabular-nums text-green-700">{account.approved}</p>
                                </div>
                                <div className="rounded-lg bg-amber-50 px-4 py-2">
                                    <p className="text-xs text-amber-700">{t('common.pending')}</p>
                                    <p className="text-xl font-semibold tabular-nums text-amber-700">{account.pending}</p>
                                </div>
                            </div>
                            {account.pending > 0 && (
                                <button
                                    onClick={approveAll}
                                    disabled={pendingBusy}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(5,150,105,0.6)] transition hover:bg-emerald-700 disabled:opacity-60"
                                >
                                    <CheckCircle className="h-4 w-4" />
                                    {pendingBusy ? 'Approving…' : t('admin.member.approveAllPending', { count: account.pending })}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {approvalError && (
                <div className="rounded-md bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">
                    {t('admin.member.updateError')} {approvalError.message || t('common.unknownError')}
                </div>
            )}

            {/* Members */}
            <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h2 className="text-lg font-semibold text-gray-900">{t('common.familyMembers')}</h2>
                    <div className="inline-flex rounded-xl bg-gray-100 p-1 text-sm">
                        {[
                            ['all', t('admin.member.tabAll', { count: account.memberCount })],
                            ['pending', t('admin.member.tabPending', { count: account.pending })],
                            ['approved', t('admin.member.tabApproved', { count: account.approved })],
                        ].map(([key, label]) => (
                            <button
                                key={key}
                                onClick={() => setTab(key)}
                                className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${tab === key ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'}`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                {shown.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-white/60 p-10 text-center text-sm text-gray-500">
                        {account.memberCount === 0 ? t('admin.member.noMembers') : t('admin.member.noMembersInView')}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        {shown.map((m) => (
                            <MemberCard key={m._id} member={m} busy={approvingIds.includes(m._id)} onToggle={toggle} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AdminUserDetail;
