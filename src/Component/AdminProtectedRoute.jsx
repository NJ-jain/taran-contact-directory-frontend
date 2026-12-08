import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAdminSession } from '../utils/authToken';

// Admin pages need a non-expired token with role "admin". Anything else goes to the sign-in page.
const AdminProtectedRoute = ({ children }) => {
    const location = useLocation();
    if (!getAdminSession()) {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
    }
    return children;
};

export default AdminProtectedRoute;
