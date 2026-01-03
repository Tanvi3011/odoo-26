import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { attendanceAPI } from '../../api';
import '../Dashboard.css';

const EmployeeAttendance = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({
    start_date: new Date(new Date().setDate(1)).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchAttendance();
  }, [dateRange]);

  const fetchAttendance = async () => {
    try {
      const response = await attendanceAPI.getMyAttendance(dateRange);
      setAttendanceRecords(response.data);
      
      // Find today's attendance
      const today = new Date().toISOString().split('T')[0];
      const todayRecord = response.data.find(r => 
        new Date(r.date).toISOString().split('T')[0] === today
      );
      setTodayAttendance(todayRecord || null);
    } catch (error) {
      console.error('Error fetching attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    try {
      await attendanceAPI.checkIn();
      fetchAttendance();
      alert('Checked in successfully!');
    } catch (error) {
      alert(error.response?.data?.detail || 'Check-in failed');
    }
  };

  const handleCheckOut = async () => {
    try {
      await attendanceAPI.checkOut();
      fetchAttendance();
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

  const formatDateIST = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', { 
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const getStatusClass = (status) => {
    switch(status) {
      case 'present': return 'status-approved';
      case 'half_day': return 'status-pending';
      case 'absent': return 'status-rejected';
      case 'leave': return 'status-leave';
      default: return '';
    }
  };

  if (loading) {
    return <div className="loading">Loading attendance...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">My Attendance</span>
          </div>
          <div className="user-info">
            <button onClick={() => navigate('/employee/dashboard')} className="btn btn-secondary">
              ← Back to Dashboard
            </button>
            <button onClick={logout} className="btn btn-logout">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-content">
        {/* Today's Attendance Card */}
        <div className="attendance-section">
          <h2>Today's Attendance</h2>
          <div className="today-attendance-card">
            <div className="attendance-status-display">
              <div className="current-time">
                <span className="time-label">Current Time (IST)</span>
                <span className="time-value">{new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}</span>
              </div>
              <div className="attendance-times">
                <div className="time-block">
                  <span className="label">Check In</span>
                  <span className="value">{todayAttendance?.check_in ? formatTimeIST(todayAttendance.check_in) : '--:--'}</span>
                </div>
                <div className="time-block">
                  <span className="label">Check Out</span>
                  <span className="value">{todayAttendance?.check_out ? formatTimeIST(todayAttendance.check_out) : '--:--'}</span>
                </div>
                <div className="time-block">
                  <span className="label">Working Hours</span>
                  <span className="value">{todayAttendance?.working_hours ? `${todayAttendance.working_hours.toFixed(2)} hrs` : '--'}</span>
                </div>
                <div className="time-block">
                  <span className="label">Status</span>
                  <span className={`status-badge ${getStatusClass(todayAttendance?.status)}`}>
                    {todayAttendance?.status || 'Not Marked'}
                  </span>
                </div>
              </div>
            </div>
            <div className="attendance-actions">
              {!todayAttendance?.check_in && (
                <button onClick={handleCheckIn} className="btn btn-success btn-large">
                  🕐 Check In
                </button>
              )}
              {todayAttendance?.check_in && !todayAttendance?.check_out && (
                <button onClick={handleCheckOut} className="btn btn-warning btn-large">
                  🕕 Check Out
                </button>
              )}
              {todayAttendance?.check_out && (
                <span className="completed-badge">✅ Attendance Completed</span>
              )}
            </div>
          </div>
        </div>

        {/* Date Filter */}
        <div className="filter-section">
          <h2>Attendance History</h2>
          <div className="date-filters">
            <div className="form-group">
              <label>From Date</label>
              <input
                type="date"
                value={dateRange.start_date}
                onChange={(e) => setDateRange({...dateRange, start_date: e.target.value})}
              />
            </div>
            <div className="form-group">
              <label>To Date</label>
              <input
                type="date"
                value={dateRange.end_date}
                onChange={(e) => setDateRange({...dateRange, end_date: e.target.value})}
              />
            </div>
          </div>
        </div>

        {/* Attendance Records Table */}
        <div className="table-section">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check In (IST)</th>
                  <th>Check Out (IST)</th>
                  <th>Working Hours</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendanceRecords.length > 0 ? (
                  attendanceRecords.map((record) => (
                    <tr key={record.id}>
                      <td>{formatDateIST(record.date)}</td>
                      <td>{formatTimeIST(record.check_in)}</td>
                      <td>{formatTimeIST(record.check_out)}</td>
                      <td>{record.working_hours ? `${record.working_hours.toFixed(2)} hrs` : '-'}</td>
                      <td>
                        <span className={`status-badge ${getStatusClass(record.status)}`}>
                          {record.status}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="no-data">No attendance records found for this period</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary */}
        <div className="summary-section">
          <h3>Monthly Summary</h3>
          <div className="summary-grid">
            <div className="summary-item">
              <span className="summary-value">{attendanceRecords.filter(r => r.status === 'present').length}</span>
              <span className="summary-label">Present Days</span>
            </div>
            <div className="summary-item">
              <span className="summary-value">{attendanceRecords.filter(r => r.status === 'half_day').length}</span>
              <span className="summary-label">Half Days</span>
            </div>
            <div className="summary-item">
              <span className="summary-value">{attendanceRecords.filter(r => r.status === 'leave').length}</span>
              <span className="summary-label">Leave Days</span>
            </div>
            <div className="summary-item">
              <span className="summary-value">
                {attendanceRecords.reduce((sum, r) => sum + (r.working_hours || 0), 0).toFixed(1)}
              </span>
              <span className="summary-label">Total Hours</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeAttendance;
