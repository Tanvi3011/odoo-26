import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileAPI, leaveAPI, attendanceAPI } from '../../api';
import '../Dashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    pendingLeaves: 0,
    absentToday: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [employeesRes, leavesRes, attendanceRes] = await Promise.all([
        profileAPI.getAllEmployees(),
        leaveAPI.getPendingLeaves(),
        attendanceAPI.getAllAttendance(),
      ]);

      const employeeList = employeesRes.data;
      const pendingLeaveList = leavesRes.data;
      const attendanceList = attendanceRes.data;

      setEmployees(employeeList);
      setPendingLeaves(pendingLeaveList.slice(0, 5));
      setTodayAttendance(attendanceList);

      // Calculate stats
      const presentCount = attendanceList.filter(a => a.status === 'present').length;
      const absentCount = employeeList.length - attendanceList.length;

      setStats({
        totalEmployees: employeeList.length,
        presentToday: presentCount,
        pendingLeaves: pendingLeaveList.length,
        absentToday: absentCount > 0 ? absentCount : 0,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimeIST = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', { 
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard admin-dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">Admin Dashboard</span>
          </div>
          <div className="user-info">
            <span>Welcome, {user?.name || 'Admin'}!</span>
            <button onClick={logout} className="btn btn-logout">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-content">
        {/* Statistics */}
        <div className="stats-section">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div className="stat-info">
              <h3>{stats.totalEmployees}</h3>
              <p>Total Employees</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <h3>{stats.presentToday}</h3>
              <p>Present Today</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">⏰</div>
            <div className="stat-info">
              <h3>{stats.pendingLeaves}</h3>
              <p>Pending Leaves</p>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon">❌</div>
            <div className="stat-info">
              <h3>{stats.absentToday}</h3>
              <p>Absent Today</p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions">
          <h2>Quick Actions</h2>
          <div className="action-cards">
            <div className="action-card" onClick={() => navigate('/admin/employees')}>
              <div className="card-icon">👥</div>
              <h3>Manage Employees</h3>
              <p>View and edit employee profiles</p>
            </div>

            <div className="action-card" onClick={() => navigate('/admin/attendance')}>
              <div className="card-icon">📊</div>
              <h3>Attendance Records</h3>
              <p>View all attendance data</p>
            </div>

            <div className="action-card" onClick={() => navigate('/admin/leave')}>
              <div className="card-icon">📝</div>
              <h3>Leave Approvals</h3>
              <p>Approve or reject leaves</p>
            </div>

            <div className="action-card" onClick={() => navigate('/admin/payroll')}>
              <div className="card-icon">💵</div>
              <h3>Payroll Management</h3>
              <p>Generate and manage payroll</p>
            </div>
          </div>
        </div>

        {/* Pending Leave Approvals */}
        {pendingLeaves.length > 0 && (
          <div className="pending-leaves-section">
            <div className="section-header">
              <h2>Pending Leave Approvals</h2>
              <button onClick={() => navigate('/admin/leave')} className="btn btn-link">
                View All →
              </button>
            </div>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Type</th>
                    <th>Dates</th>
                    <th>Days</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingLeaves.map((leave) => (
                    <tr key={leave.id}>
                      <td>{leave.employee_name || leave.employee_id}</td>
                      <td><span className="leave-type-badge">{leave.leave_type}</span></td>
                      <td>
                        {new Date(leave.start_date).toLocaleDateString()} - {new Date(leave.end_date).toLocaleDateString()}
                      </td>
                      <td>{leave.total_days}</td>
                      <td>
                        <button 
                          className="btn btn-sm btn-primary"
                          onClick={() => navigate(`/admin/leave/${leave.id}`)}
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Recent Employees */}
        <div className="employees-section">
          <div className="section-header">
            <h2>Employees ({employees.length})</h2>
            <button onClick={() => navigate('/admin/employees')} className="btn btn-link">
              View All →
            </button>
          </div>
          <div className="employees-grid">
            {employees.slice(0, 6).map((employee) => (
              <div 
                key={employee.id} 
                className="employee-card"
                onClick={() => navigate(`/admin/employees/${employee.job_details.employee_id}`)}
              >
                <div className="employee-avatar">
                  {employee.personal_details.first_name[0]}{employee.personal_details.last_name[0]}
                </div>
                <h4>{employee.personal_details.first_name} {employee.personal_details.last_name}</h4>
                <p>{employee.job_details.designation || 'Employee'}</p>
                <p className="employee-id">{employee.job_details.employee_id}</p>
                <span className={`status-badge ${employee.is_active ? 'status-active' : 'status-inactive'}`}>
                  {employee.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
