import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

// Auth Components
import Login from './components/Auth/Login';
import Signup from './components/Auth/Signup';

// Employee Components
import EmployeeDashboard from './components/Employee/EmployeeDashboard';
import EmployeeProfile from './components/Employee/EmployeeProfile';
import EmployeeAttendance from './components/Employee/EmployeeAttendance';
import EmployeeLeave from './components/Employee/EmployeeLeave';
import EmployeePayroll from './components/Employee/EmployeePayroll';

// Admin Components
import AdminDashboard from './components/Admin/AdminDashboard';
import AdminEmployees from './components/Admin/AdminEmployees';
import AdminAttendance from './components/Admin/AdminAttendance';
import AdminLeave from './components/Admin/AdminLeave';
import AdminPayroll from './components/Admin/AdminPayroll';

// HR Components
import HRDashboard from './components/HR/HRDashboard';

import './App.css';

// Protected Route Component
const ProtectedRoute = ({ children, requireAdmin = false, requireHR = false }) => {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && user.role !== 'admin') {
    if (user.role === 'hr') {
      return <Navigate to="/hr/dashboard" replace />;
    }
    return <Navigate to="/employee/dashboard" replace />;
  }

  if (requireHR && user.role !== 'hr' && user.role !== 'admin') {
    return <Navigate to="/employee/dashboard" replace />;
  }

  return children;
};

// Public Route (redirect if already logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (user) {
    if (user.role === 'admin') {
      return <Navigate to="/admin/dashboard" replace />;
    }
    if (user.role === 'hr') {
      return <Navigate to="/hr/dashboard" replace />;
    }
    return <Navigate to="/employee/dashboard" replace />;
  }

  return children;
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              }
            />
            <Route
              path="/signup"
              element={
                <PublicRoute>
                  <Signup />
                </PublicRoute>
              }
            />

            {/* Employee Routes */}
            <Route
              path="/employee/dashboard"
              element={
                <ProtectedRoute>
                  <EmployeeDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee/profile"
              element={
                <ProtectedRoute>
                  <EmployeeProfile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee/attendance"
              element={
                <ProtectedRoute>
                  <EmployeeAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee/leave"
              element={
                <ProtectedRoute>
                  <EmployeeLeave />
                </ProtectedRoute>
              }
            />
            <Route
              path="/employee/payroll"
              element={
                <ProtectedRoute>
                  <EmployeePayroll />
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/employees"
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminEmployees />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/employees/:id"
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminEmployees />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/attendance"
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/leave"
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminLeave />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/leave/:id"
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminLeave />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payroll"
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminPayroll />
                </ProtectedRoute>
              }
            />

            {/* HR Routes */}
            <Route
              path="/hr/dashboard"
              element={
                <ProtectedRoute requireHR={true}>
                  <HRDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hr/employees"
              element={
                <ProtectedRoute requireHR={true}>
                  <AdminEmployees />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hr/employees/:id"
              element={
                <ProtectedRoute requireHR={true}>
                  <AdminEmployees />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hr/attendance"
              element={
                <ProtectedRoute requireHR={true}>
                  <AdminAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hr/leave"
              element={
                <ProtectedRoute requireHR={true}>
                  <AdminLeave />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hr/leave/:id"
              element={
                <ProtectedRoute requireHR={true}>
                  <AdminLeave />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hr/payroll"
              element={
                <ProtectedRoute requireHR={true}>
                  <AdminPayroll />
                </ProtectedRoute>
              }
            />

            {/* Default Route */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            
            {/* 404 Route */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;
