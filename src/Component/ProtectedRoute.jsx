import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getAdminSession, getUserSession } from '../utils/authToken';

// Family-account pages need a non-expired user token.
// `allowAdmin` also lets a signed-in admin through (used for the directory pages).
function ProtectedRoute({ children, allowAdmin = false }) {
  const location = useLocation();
  if (getUserSession() || (allowAdmin && getAdminSession())) {
    return children;
  }
  return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}

export default ProtectedRoute;
