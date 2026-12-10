import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Login from './Component/Login';
import Register from './Component/Register';
import ProtectedRoute from './Component/ProtectedRoute';
import Dashboard from './Component/Dashboard';
import Landing from './Component/Landing';
import Details from './Component/Details';
import Profile from './Component/Profile';
import Admin from './Component/admin';
import AdminProtectedRoute from './Component/AdminProtectedRoute';
import ForgotPasswordEmail from './Component/ForgotPasswordEmail';
import ResetPassword from './Component/ResetPassword';
import Privacy from './Component/Privacy';
import { useLanguage } from './i18n';

function App() {
  // Subscribing here re-renders every screen when the language changes, without losing form state.
  useLanguage();
  return (
    <Router>
      <div className="min-h-screen bg-gray-50 font-sans antialiased">
        <Routes>
          {/* Public landing page; the directory and member details need a signed-in family account or admin */}
          <Route path="/" index element={<Landing />} />
          <Route
            path="/directory"
            element={
              <ProtectedRoute allowAdmin>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPasswordEmail />} />
          {/* Old "enter code" page: reset now happens only through the emailed link */}
          <Route path="/forgot-password-otp" element={<Navigate to="/forgot-password" replace />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/privacy" element={<Privacy />} />
          {/* One sign-in page for members and admins; old admin URLs redirect there */}
          <Route path="/admin/login" element={<Navigate to="/login" replace />} />
          <Route path="/admin/register" element={<Navigate to="/login" replace />} />
          <Route
            path="/details/:id"
            element={
              <ProtectedRoute allowAdmin>
                <Details />
              </ProtectedRoute>
            }
          />
          <Route
            exact
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
                <AdminProtectedRoute>
                    <Admin />
                </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
                <AdminProtectedRoute>
                    <Admin />
                </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/members"
            element={
                <AdminProtectedRoute>
                    <Admin />
                </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/members/:userId"
            element={
                <AdminProtectedRoute>
                    <Admin />
                </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/admins"
            element={
                <AdminProtectedRoute>
                    <Admin />
                </AdminProtectedRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;