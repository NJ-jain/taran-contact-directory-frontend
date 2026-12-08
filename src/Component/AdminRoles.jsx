import React, { useEffect, useState } from 'react';
import { ShieldCheck, UserPlus, Trash2, Eye, EyeOff, RefreshCw, X } from 'lucide-react';
import { listAdmins, addAdmin, removeAdmin } from '../api/adminApi';
import { getAdminSession } from '../utils/authToken';
import { Card } from './admin-ui/ui';
import { formatDate } from './admin-ui/adminData';
import { t } from '../i18n';
import { checkName, checkEmail, checkPassword, checkConfirm } from '../utils/validators';
import { errorText } from './FieldError';

const MIN_PASSWORD = 10;
const emptyForm = { username: '', email: '', password: '', confirm: '' };

// Role management: every admin can see all admins, add new ones and remove others.
const AdminRoles = () => {
    const me = getAdminSession();
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState('');
    const [saving, setSaving] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [removingId, setRemovingId] = useState(null);

    const load = async () => {
        setLoading(true);
        setError('');
        try {
            const res = await listAdmins();
            setAdmins(res.admins || []);
        } catch (e) {
            setError(e.message || t('admin.roles.loadError'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

    const onSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        const email = form.email.trim().toLowerCase();
        const problem =
            (form.username.trim() && checkName(form.username)) ||
            checkEmail(email) ||
            (admins.some((a) => a.email === email) && t('admin.roles.alreadyAdmin')) ||
            checkPassword(form.password, { min: MIN_PASSWORD }) ||
            checkConfirm(form.password, form.confirm);
        if (problem) return setFormError(errorText(problem));

        setSaving(true);
        try {
            const res = await addAdmin({ email, username: form.username.trim(), password: form.password });
            setAdmins((list) => [...list, res.admin]);
            setForm(emptyForm);
            setShowForm(false);
            setNotice(t('admin.roles.added', { email: res.admin.email }));
        } catch (err) {
            setFormError(err.message || t('admin.roles.addError'));
        } finally {
            setSaving(false);
        }
    };

    const onRemove = async (admin) => {
        if (!window.confirm(t('admin.roles.confirmRemove', { email: admin.email }))) return;
        setRemovingId(admin.id);
        setNotice('');
        try {
            await removeAdmin(admin.id);
            setAdmins((list) => list.filter((a) => a.id !== admin.id));
            setNotice(t('admin.roles.removed', { email: admin.email }));
        } catch (err) {
            setError(err.message || t('admin.roles.removeError'));
        } finally {
            setRemovingId(null);
        }
    };

    const inputCls =
        'block w-full rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 text-sm transition focus:border-brand-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100';

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{t('admin.nav.roles')}</h1>
                    <p className="mt-1 text-sm text-gray-500">
                        {t('admin.roles.subtitle')}
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={load}
                        disabled={loading}
                        className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-gray-700 shadow-xs ring-1 ring-gray-200 transition hover:bg-gray-50 disabled:opacity-60"
                    >
                        <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> {t('common.refresh')}
                    </button>
                    {!showForm && (
                        <button
                            onClick={() => {
                                setShowForm(true);
                                setNotice('');
                            }}
                            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-700"
                        >
                            <UserPlus className="h-4 w-4" /> {t('admin.roles.addAdmin')}
                        </button>
                    )}
                </div>
            </div>

            {notice && (
                <div className="flex items-start justify-between gap-3 rounded-lg bg-green-50 p-3 text-sm text-green-800 ring-1 ring-green-200">
                    <span>{notice}</span>
                    <button onClick={() => setNotice('')} aria-label={t('common.dismiss')}><X className="h-4 w-4" /></button>
                </div>
            )}
            {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 ring-1 ring-red-200">{error}</div>}

            {showForm && (
                <Card title={t('admin.roles.addTitle')} subtitle="They will sign in on the normal Sign In page with this email and password.">
                    <form onSubmit={onSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2" autoComplete="off">
                        <div>
                            <label htmlFor="admin-username" className="block text-sm font-medium text-gray-700 mb-1">{t('common.name')}</label>
                            <input id="admin-username" name="username" value={form.username} onChange={onChange} className={inputCls} placeholder={t('admin.roles.namePlaceholder')} maxLength={80} />
                        </div>
                        <div>
                            <label htmlFor="admin-email" className="block text-sm font-medium text-gray-700 mb-1">{t('admin.roles.emailLabel')}</label>
                            <input id="admin-email" name="email" type="email" required value={form.email} onChange={onChange} className={inputCls} placeholder="name@example.com" autoComplete="off" />
                        </div>
                        <div>
                            <label htmlFor="admin-password" className="block text-sm font-medium text-gray-700 mb-1">{t('admin.roles.passwordLabel')} <span className="font-normal text-gray-400">{t('admin.roles.minChars', { min: MIN_PASSWORD })}</span></label>
                            <div className="relative">
                                <input
                                    id="admin-password"
                                    name="password"
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={form.password}
                                    onChange={onChange}
                                    className={`${inputCls} pr-10`}
                                    autoComplete="new-password"
                                />
                                <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute inset-y-0 right-0 px-3 text-gray-400 hover:text-gray-600" aria-label={t('common.showPassword')}>
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="admin-confirm" className="block text-sm font-medium text-gray-700 mb-1">{t('admin.roles.confirmPasswordLabel')}</label>
                            <input
                                id="admin-confirm"
                                name="confirm"
                                type={showPassword ? 'text' : 'password'}
                                required
                                value={form.confirm}
                                onChange={onChange}
                                className={inputCls}
                                autoComplete="new-password"
                            />
                        </div>
                        {formError && <p className="sm:col-span-2 text-sm text-red-600">{formError}</p>}
                        <div className="sm:col-span-2 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowForm(false);
                                    setForm(emptyForm);
                                    setFormError('');
                                }}
                                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-gray-700 ring-1 ring-gray-200 transition hover:bg-gray-50"
                            >
                                {t('common.cancel')}
                            </button>
                            <button type="submit" disabled={saving} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-glow transition hover:bg-brand-700 disabled:opacity-60">
                                {saving ? 'Adding…' : t('admin.roles.addAdmin')}
                            </button>
                        </div>
                    </form>
                </Card>
            )}

            <Card title={t('admin.roles.listTitle', { count: admins.length })}>
                {loading && !admins.length ? (
                    <div className="flex justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
                    </div>
                ) : (
                    <ul className="-mx-5 -mb-5 divide-y divide-gray-100">
                        {admins.map((a) => {
                            const isMe = a.id === me?.id;
                            const lastOne = admins.length <= 1;
                            return (
                                <li key={a.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div className="h-10 w-10 shrink-0 rounded-full bg-blue-100 flex items-center justify-center">
                                            <ShieldCheck className="h-5 w-5 text-blue-700" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-medium text-gray-900 truncate">
                                                {a.username || a.email.split('@')[0]}
                                                {isMe && <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20">{t('admin.roles.you')}</span>}
                                            </p>
                                            <p className="text-sm text-gray-500 truncate">{a.email}</p>
                                        </div>
                                    </div>
                                    <div className="text-xs text-gray-500 sm:text-right sm:w-56">
                                        <p>{t('admin.roles.adminSince')} {formatDate(a.createdAt)}</p>
                                        {a.createdBy && <p className="truncate">{t('admin.roles.addedBy')} {a.createdBy}</p>}
                                    </div>
                                    <button
                                        onClick={() => onRemove(a)}
                                        disabled={isMe || lastOne || removingId === a.id}
                                        title={isMe ? t('admin.roles.cannotRemoveSelf') : lastOne ? t('admin.roles.lastAdmin') : t('admin.roles.removeAccess')}
                                        className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 ring-1 ring-red-200 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                                    >
                                        <Trash2 className="h-4 w-4" /> {removingId === a.id ? 'Removing…' : t('common.remove')}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </Card>
        </div>
    );
};

export default AdminRoles;
