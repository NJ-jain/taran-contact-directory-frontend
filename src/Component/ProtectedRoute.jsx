import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getUserSession } from '../utils/authToken';

// Family-account pages need a non-expired user token.
function ProtectedRoute({ children }) {
  const location = useLocation();
  if (!getUserSession()) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return children;
}

export default ProtectedRoute;
