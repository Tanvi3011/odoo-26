import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { leaveAPI } from '../../api';
import '../Dashboard.css';

const EmployeeLeave = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [leaveBalance, setLeaveBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [formData, setFormData] = useState({
    leave_type: 'casual',
    start_date: '',
    end_date: '',
    reason: '',
    remarks: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchLeaveData();
  }, []);

  const fetchLeaveData = async () => {
    try {
      const [leavesRes, balanceRes] = await Promise.all([
        leaveAPI.getMyLeaves({}),
        leaveAPI.getLeaveBalance(user.employee_id),
      ]);
      setLeaves(leavesRes.data);
      setLeaveBalance(balanceRes.data);
    } catch (error) {
      console.error('Error fetching leave data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await leaveAPI.applyLeave({
        employee_id: user.employee_id,
        ...formData,
      });
      alert('Leave applied successfully!');
      setShowApplyForm(false);
      setFormData({
        leave_type: 'casual',
        start_date: '',
        end_date: '',
        reason: '',
        remarks: '',
      });
      fetchLeaveData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to apply leave');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async (leaveId) => {
    if (window.confirm('Are you sure you want to cancel this leave request?')) {
      try {
        await leaveAPI.cancelLeave(leaveId);
        alert('Leave cancelled successfully!');
        fetchLeaveData();
      } catch (error) {
        alert(error.response?.data?.detail || 'Failed to cancel leave');
      }
    }
  };

  const getStatusClass = (status) => {
    switch(status) {
      case 'approved': return 'status-approved';
      case 'pending': return 'status-pending';
      case 'rejected': return 'status-rejected';
      case 'cancelled': return 'status-cancelled';
      default: return '';
    }
  };

  // Helper to ensure balance is not negative
  const displayBalance = (value) => {
    return Math.max(0, value || 0);
  };

  if (loading) {
    return <div className="loading">Loading leave data...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">Leave Management</span>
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
        {/* Leave Balance */}
        <div className="leave-balance-section">
          <div className="section-header">
            <h2>Leave Balance</h2>
            <button className="btn btn-primary" onClick={() => setShowApplyForm(true)}>
              + Apply for Leave
            </button>
          </div>
          {leaveBalance && (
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
                <h4>Total Available</h4>
                <p className="balance-number total">
                  {displayBalance(
                    (leaveBalance.paid_leave_balance || 0) + 
                    (leaveBalance.sick_leave_balance || 0) + 
                    (leaveBalance.casual_leave_balance || 0)
                  )}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Apply Leave Form Modal */}
        {showApplyForm && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h2>Apply for Leave</h2>
                <button className="close-btn" onClick={() => setShowApplyForm(false)}>×</button>
              </div>
              <form onSubmit={handleApplyLeave} className="leave-form">
                <div className="form-group">
                  <label>Leave Type *</label>
                  <select
                    value={formData.leave_type}
                    onChange={(e) => setFormData({...formData, leave_type: e.target.value})}
                    required
                  >
                    <option value="casual">Casual Leave</option>
                    <option value="sick">Sick Leave</option>
                    <option value="paid">Paid Leave</option>
                    <option value="unpaid">Unpaid Leave</option>
                    <option value="maternity">Maternity Leave</option>
                    <option value="paternity">Paternity Leave</option>
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Start Date *</label>
                    <input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData({...formData, start_date: e.target.value})}
                      min={new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>End Date *</label>
                    <input
                      type="date"
                      value={formData.end_date}
                      onChange={(e) => setFormData({...formData, end_date: e.target.value})}
                      min={formData.start_date || new Date().toISOString().split('T')[0]}
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Reason *</label>
                  <textarea
                    value={formData.reason}
                    onChange={(e) => setFormData({...formData, reason: e.target.value})}
                    placeholder="Enter reason for leave"
                    required
                    rows={3}
                  />
                </div>
                <div className="form-group">
                  <label>Additional Remarks</label>
                  <textarea
                    value={formData.remarks}
                    onChange={(e) => setFormData({...formData, remarks: e.target.value})}
                    placeholder="Any additional information"
                    rows={2}
                  />
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowApplyForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Submitting...' : 'Submit Application'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Leave History */}
        <div className="table-section">
          <h2>Leave History</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {leaves.length > 0 ? (
                  leaves.map((leave) => (
                    <tr key={leave.id}>
                      <td><span className="leave-type-badge">{leave.leave_type}</span></td>
                      <td>{new Date(leave.start_date).toLocaleDateString('en-IN')}</td>
                      <td>{new Date(leave.end_date).toLocaleDateString('en-IN')}</td>
                      <td>{leave.total_days}</td>
                      <td className="reason-cell">{leave.reason}</td>
                      <td>
                        <span className={`status-badge ${getStatusClass(leave.status)}`}>
                          {leave.status}
                        </span>
                      </td>
                      <td>
                        {leave.status === 'pending' && (
                          <button 
                            className="btn btn-sm btn-danger"
                            onClick={() => handleCancelLeave(leave.id)}
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="no-data">No leave records found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeLeave;
