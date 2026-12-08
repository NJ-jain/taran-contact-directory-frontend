import React from 'react';
import { useLocation, useParams } from 'react-router-dom';
import AdminDashboard from './AdminDashboard';
import AdminOverview from './AdminOverview';
import AdminAccounts from './AdminAccounts';
import AdminUserDetail from './AdminUserDetail';
import AdminRoles from './AdminRoles';

// Admin area: Dashboard (charts), Accounts (list -> account detail), Role management (admins).
const Admin = () => {
    const location = useLocation();
    const { userId } = useParams();

    const isAccounts = location.pathname.startsWith('/admin/users') || location.pathname.startsWith('/admin/members');
    const isAdmins = location.pathname.startsWith('/admin/admins');
    const activePage = isAccounts ? 'users' : isAdmins ? 'admins' : 'dashboard';

    let content = <AdminOverview />;
    if (userId) content = <AdminUserDetail />;
    else if (isAccounts) content = <AdminAccounts />;
    else if (isAdmins) content = <AdminRoles />;

    return <AdminDashboard activePage={activePage}>{content}</AdminDashboard>;
};

export default Admin;

