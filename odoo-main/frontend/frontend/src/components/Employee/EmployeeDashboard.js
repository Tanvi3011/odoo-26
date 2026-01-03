import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileAPI, attendanceAPI, leaveAPI } from '../../api';
import '../Dashboard.css';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [leaveBalance, setLeaveBalance] = useState(null);
  const [recentLeaves, setRecentLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [profileRes, leaveBalanceRes, leavesRes] = await Promise.all([
        profileAPI.getMyProfile(),
        leaveAPI.getLeaveBalance(user.employee_id),
        leaveAPI.getMyLeaves({ status: 'pending' }),
      ]);

      setProfile(profileRes.data);
      setLeaveBalance(leaveBalanceRes.data);
      setRecentLeaves(leavesRes.data.slice(0, 5));
      
      // Fetch today's attendance
      const today = new Date().toISOString().split('T')[0];
      const attendanceRes = await attendanceAPI.getMyAttendance({
        start_date: today,
        end_date: today,
      });
      setTodayAttendance(attendanceRes.data[0] || null);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, [user.employee_id]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleCheckIn = async () => {
    try {
      await attendanceAPI.checkIn();
      fetchDashboardData();
      alert('Checked in successfully!');
    } catch (error) {
      alert(error.response?.data?.detail || 'Check-in failed');
    }
  };

  const handleCheckOut = async () => {
    try {
      await attendanceAPI.checkOut();
      fetchDashboardData();
      alert('Checked out successfully!');
    } catch (error) {
      alert(error.response?.data?.detail || 'Check-out failed');
    }
  };

  const formatTimeIST = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', { 
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };

  // Helper to ensure balance is not negative
  const displayBalance = (value) => {
    return Math.max(0, value || 0);
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">Employee Dashboard</span>
          </div>
          <div className="user-info">
            <span>Welcome, {profile?.personal_details?.first_name}!</span>
            <button onClick={logout} className="btn btn-logout">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-content">
        {/* Quick Actions */}
        <div className="quick-actions">
          <h2>Quick Actions</h2>
          <div className="action-cards">
            <div className="action-card" onClick={() => navigate('/employee/profile')}>
              <div className="card-icon">👤</div>
              <h3>My Profile</h3>
              <p>View and edit your profile</p>
            </div>

            <div className="action-card" onClick={() => navigate('/employee/attendance')}>
              <div className="card-icon">📅</div>
              <h3>Attendance</h3>
              <p>View attendance records</p>
            </div>

            <div className="action-card" onClick={() => navigate('/employee/leave')}>
              <div className="card-icon">🏖️</div>
              <h3>Leave Requests</h3>
              <p>Apply and manage leaves</p>
            </div>

            <div className="action-card" onClick={() => navigate('/employee/payroll')}>
              <div className="card-icon">💰</div>
              <h3>Payroll</h3>
              <p>View salary details</p>
            </div>
          </div>
        </div>

        {/* Attendance Status */}
        <div className="attendance-section">
          <h2>Today's Attendance</h2>
          <div className="attendance-card">
            {todayAttendance ? (
              <div className="attendance-info">
                <p><strong>Status:</strong> <span className={`status-badge status-${todayAttendance.status === 'present' ? 'approved' : 'pending'}`}>{todayAttendance.status}</span></p>
                {todayAttendance.check_in && (
                  <p><strong>Check-in (IST):</strong> {formatTimeIST(todayAttendance.check_in)}</p>
                )}
                {todayAttendance.check_out && (
                  <p><strong>Check-out (IST):</strong> {formatTimeIST(todayAttendance.check_out)}</p>
                )}
                {todayAttendance.working_hours && (
                  <p><strong>Hours:</strong> {todayAttendance.working_hours.toFixed(2)} hrs</p>
                )}
              </div>
            ) : (
              <p>No attendance record for today</p>
            )}
            
            <div className="attendance-actions">
              {!todayAttendance?.check_in && (
                <button onClick={handleCheckIn} className="btn btn-success">
                  🕐 Check In
                </button>
              )}
              {todayAttendance?.check_in && !todayAttendance?.check_out && (
                <button onClick={handleCheckOut} className="btn btn-warning">
                  🕕 Check Out
                </button>
              )}
              {todayAttendance?.check_out && (
                <span className="completed-badge">✅ Attendance Completed</span>
              )}
            </div>
          </div>
        </div>

        {/* Leave Balance */}
        {leaveBalance && (
          <div className="leave-balance-section">
            <div className="section-header">
              <h2>Leave Balance</h2>
              <button onClick={() => navigate('/employee/leave')} className="btn btn-primary btn-sm">
                + Apply Leave
              </button>
            </div>
            <div className="balance-grid">
              <div className="balance-item">
                <h4>Paid Leave</h4>
                <p className="balance-number">{displayBalance(leaveBalance.paid_leave_balance)}</p>
              </div>
              <div className="balance-item">
                <h4>Sick Leave</h4>
                <p className="balance-number">{displayBalance(leaveBalance.sick_leave_balance)}</p>
              </div>
              <div className="balance-item">
                <h4>Casual Leave</h4>
                <p className="balance-number">{displayBalance(leaveBalance.casual_leave_balance)}</p>
              </div>
              <div className="balance-item">
                <h4>Pending</h4>
                <p className="balance-number">{displayBalance(leaveBalance.leaves_pending)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Recent Leave Requests */}
        {recentLeaves.length > 0 && (
          <div className="recent-leaves-section">
            <h2>Pending Leave Requests</h2>
            <div className="leaves-list">
              {recentLeaves.map((leave) => (
                <div key={leave.id} className="leave-item">
                  <div className="leave-info">
                    <span className="leave-type">{leave.leave_type}</span>
                    <span className="leave-dates">
                      {new Date(leave.start_date).toLocaleDateString()} - {new Date(leave.end_date).toLocaleDateString()}
                    </span>
                  </div>
                  <span className={`status-badge status-${leave.status}`}>
                    {leave.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeDashboard;
