import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { attendanceAPI, profileAPI } from '../../api';
import '../Dashboard.css';

const AdminAttendance = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { logout, user } = useAuth();
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState(searchParams.get('employee') || '');
  const [dateRange, setDateRange] = useState({
    start_date: new Date(new Date().setDate(1)).toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
  });
  const basePath = user?.role === 'hr' ? '/hr' : '/admin';

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchAttendance();
  }, [selectedEmployee, dateRange]);

  const fetchEmployees = async () => {
    try {
      const response = await profileAPI.getAllEmployees();
      setEmployees(response.data);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      let response;
      if (selectedEmployee) {
        response = await attendanceAPI.getEmployeeAttendance(selectedEmployee, dateRange);
      } else {
        response = await attendanceAPI.getAllAttendance(dateRange);
      }
      setAttendanceRecords(response.data);
    } catch (error) {
      console.error('Error fetching attendance:', error);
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

  // Calculate summary
  const summary = {
    total: attendanceRecords.length,
    present: attendanceRecords.filter(r => r.status === 'present').length,
    halfDay: attendanceRecords.filter(r => r.status === 'half_day').length,
    absent: attendanceRecords.filter(r => r.status === 'absent').length,
    leave: attendanceRecords.filter(r => r.status === 'leave').length,
    totalHours: attendanceRecords.reduce((sum, r) => sum + (r.working_hours || 0), 0),
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">Attendance Records</span>
          </div>
          <div className="user-info">
            <button onClick={() => navigate(`${basePath}/dashboard`)} className="btn btn-secondary">
              ← Back to Dashboard
            </button>
            <button onClick={logout} className="btn btn-logout">
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="dashboard-content">
        {/* Filters */}
        <div className="filter-section">
          <h2>Filter Attendance</h2>
          <div className="filter-grid">
            <div className="form-group">
              <label>Employee</label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
              >
                <option value="">All Employees</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.job_details?.employee_id}>
                    {emp.personal_details?.first_name} {emp.personal_details?.last_name} ({emp.job_details?.employee_id})
                  </option>
                ))}
              </select>
            </div>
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

        {/* Summary Cards */}
        <div className="stats-section">
          <div className="stat-card">
            <div className="stat-icon">📊</div>
            <div className="stat-info">
              <h3>{summary.total}</h3>
              <p>Total Records</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <h3>{summary.present}</h3>
              <p>Present</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⏰</div>
            <div className="stat-info">
              <h3>{summary.halfDay}</h3>
              <p>Half Day</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🏖️</div>
            <div className="stat-info">
              <h3>{summary.leave}</h3>
              <p>On Leave</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🕐</div>
            <div className="stat-info">
              <h3>{summary.totalHours.toFixed(1)}</h3>
              <p>Total Hours</p>
            </div>
          </div>
        </div>

        {/* Attendance Table */}
        <div className="table-section">
          <h2>Attendance Records</h2>
          {loading ? (
            <div className="loading">Loading attendance records...</div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Employee ID</th>
                    <th>Employee Name</th>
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
                        <td>{record.employee_id}</td>
                        <td>{record.employee_name || '-'}</td>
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
                      <td colSpan="7" className="no-data">No attendance records found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminAttendance;
