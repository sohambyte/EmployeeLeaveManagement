import React, { useEffect, useRef, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import BackendHealthStatus from './components/BackendHealthStatus';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';
import ApplyLeave from './pages/ApplyLeave';
import MyLeaves from './pages/MyLeaves';
import AdminLeaves from './pages/AdminLeaves';
import AdminEmployees from './pages/AdminEmployees';
import { setNavigate, triggerSessionExpired } from './api';
import { checkBackendHealth, HEALTH_POLL_INTERVAL_MS } from './services/healthService';

function SessionManager() {
  const navigate = useNavigate();
  const location = useLocation();
  const tokenRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    setNavigate(navigate);
  }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem('token');

    if (!token) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      tokenRef.current = null;
      return;
    }

    if (tokenRef.current === token && timerRef.current) {
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    tokenRef.current = token;

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (!payload || !payload.exp) return;

      const expiryTime = payload.exp * 1000;
      const currentTime = Date.now();
      const remainingTime = expiryTime - currentTime;

      if (remainingTime <= 0) {
        triggerSessionExpired();
        return;
      }

      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        triggerSessionExpired();
      }, remainingTime);
    } catch (error) {
      console.error('Invalid token', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }, [location.pathname]);

  return null;
}

// Helper component to redirect to the correct dashboard based on role
function DefaultRedirect() {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  const user = userStr ? JSON.parse(userStr) : null;

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  const isAdmin = user.role === 'ROLE_ADMIN' || user.role === 'ADMIN';
  return <Navigate to={isAdmin ? '/admin-dashboard' : '/dashboard'} replace />;
}

function AppContent({ healthStatus }) {
  useLocation();
  const hasToken = Boolean(localStorage.getItem('token'));

  return (
    <div className="min-vh-100 bg-light">
      {hasToken ? (
        <Navbar healthStatus={healthStatus} />
      ) : (
        <div
          className="position-fixed"
          style={{ top: '16px', right: '20px', zIndex: 1030 }}
        >
          <BackendHealthStatus status={healthStatus} />
        </div>
      )}
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Employee-only Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute employeeOnly={true}>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/apply-leave"
          element={
            <ProtectedRoute employeeOnly={true}>
              <ApplyLeave />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-leaves"
          element={
            <ProtectedRoute employeeOnly={true}>
              <MyLeaves />
            </ProtectedRoute>
          }
        />

        {/* Admin-only Routes */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute adminOnly={true}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin-leaves"
          element={
            <ProtectedRoute adminOnly={true}>
              <AdminLeaves />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin-employees"
          element={
            <ProtectedRoute adminOnly={true}>
              <AdminEmployees />
            </ProtectedRoute>
          }
        />

        {/* Default: redirect based on role */}
        <Route path="*" element={<DefaultRedirect />} />
      </Routes>
    </div>
  );
}

function App() {
  const [healthStatus, setHealthStatus] = useState('loading');

  useEffect(() => {
    let isMounted = true;
    let isChecking = false;
    let activeController = null;

    const runHealthCheck = async () => {
      if (isChecking) return;
      isChecking = true;
      const controller = new AbortController();
      activeController = controller;

      const result = await checkBackendHealth({ signal: controller.signal });

      if (activeController === controller) {
        activeController = null;
      }
      isChecking = false;

      if (!isMounted || result.status === 'ABORTED') return;
      setHealthStatus(result.connected ? 'connected' : 'disconnected');
    };

    runHealthCheck();
    const intervalId = setInterval(runHealthCheck, HEALTH_POLL_INTERVAL_MS);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      if (activeController) {
        activeController.abort();
      }
    };
  }, []);

  return (
    <Router>
      <SessionManager />
      <AppContent healthStatus={healthStatus} />
    </Router>
  );
}

export default App;
