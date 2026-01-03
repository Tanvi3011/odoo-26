import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { leaveAPI } from '../../api';
import '../Dashboard.css';

const AdminLeave = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { logout, user } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [actionData, setActionData] = useState({ comments: '' });
  const [processing, setProcessing] = useState(false);
  const basePath = user?.role === 'hr' ? '/hr' : '/admin';

  useEffect(() => {
    fetchLeaves();
  }, [filter]);

  useEffect(() => {
    if (id) {
      fetchLeaveDetail(id);
    }
  }, [id]);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      let response;
      if (filter === 'pending') {
        response = await leaveAPI.getPendingLeaves();
        setPendingLeaves(response.data);
      } else {
        response = await leaveAPI.getAllLeaves({ status: filter !== 'all' ? filter : undefined });
      }
      setLeaves(response.data);
    } catch (error) {
      console.error('Error fetching leaves:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaveDetail = async (leaveId) => {
    // For now, find from existing leaves
    const leave = [...leaves, ...pendingLeaves].find(l => l.id === leaveId);
    if (leave) {
      setSelectedLeave(leave);
    }
  };

  const handleApprove = async (leaveId) => {
    setProcessing(true);
    try {
      await leaveAPI.approveOrRejectLeave(leaveId, {
        status: 'approved',
        admin_comments: actionData.comments,
      });
      alert('Leave approved successfully!');
      setSelectedLeave(null);
      setActionData({ comments: '' });
      fetchLeaves();
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to approve leave');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (leaveId) => {
    if (!actionData.comments) {
      alert('Please provide a reason for rejection');
      return;
    }
    setProcessing(true);
    try {
      await leaveAPI.approveOrRejectLeave(leaveId, {
        status: 'rejected',
        admin_comments: actionData.comments,
      });
      alert('Leave rejected successfully!');
      setSelectedLeave(null);
      setActionData({ comments: '' });
      fetchLeaves();
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to reject leave');
    } finally {
      setProcessing(false);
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

  const displayLeaves = filter === 'pending' ? pendingLeaves : leaves;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">Leave Management</span>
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
        {/* Summary Cards */}
        <div className="stats-section">
          <div className="stat-card clickable" onClick={() => setFilter('pending')}>
            <div className="stat-icon">⏳</div>
            <div className="stat-info">
              <h3>{pendingLeaves.length}</h3>
              <p>Pending Approvals</p>
            </div>
          </div>
          <div className="stat-card clickable" onClick={() => setFilter('approved')}>
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <h3>{leaves.filter(l => l.status === 'approved').length}</h3>
              <p>Approved</p>
            </div>
          </div>
          <div className="stat-card clickable" onClick={() => setFilter('rejected')}>
            <div className="stat-icon">❌</div>
            <div className="stat-info">
              <h3>{leaves.filter(l => l.status === 'rejected').length}</h3>
              <p>Rejected</p>
            </div>
          </div>
          <div className="stat-card clickable" onClick={() => setFilter('all')}>
            <div className="stat-icon">📋</div>
            <div className="stat-info">
              <h3>{leaves.length}</h3>
              <p>Total Requests</p>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="filter-tabs">
          <button 
            className={`tab ${filter === 'pending' ? 'active' : ''}`}
            onClick={() => setFilter('pending')}
          >
            Pending ({pendingLeaves.length})
          </button>
          <button 
            className={`tab ${filter === 'approved' ? 'active' : ''}`}
            onClick={() => setFilter('approved')}
          >
            Approved
          </button>
          <button 
            className={`tab ${filter === 'rejected' ? 'active' : ''}`}
            onClick={() => setFilter('rejected')}
          >
            Rejected
          </button>
          <button 
            className={`tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
        </div>

        {/* Leave Requests */}
        {loading ? (
          <div className="loading">Loading leave requests...</div>
        ) : (
          <div className="two-column-layout">
            {/* Leave List */}
            <div className="leave-list-section">
              <h2>{filter === 'pending' ? 'Pending Approvals' : `${filter.charAt(0).toUpperCase() + filter.slice(1)} Leaves`}</h2>
              {displayLeaves.length > 0 ? (
                <div className="leave-cards">
                  {displayLeaves.map((leave) => (
                    <div 
                      key={leave.id} 
                      className={`leave-card ${selectedLeave?.id === leave.id ? 'selected' : ''}`}
                      onClick={() => setSelectedLeave(leave)}
                    >
                      <div className="leave-card-header">
                        <span className="employee-name">{leave.employee_name || leave.employee_id}</span>
                        <span className={`status-badge ${getStatusClass(leave.status)}`}>
                          {leave.status}
                        </span>
                      </div>
                      <div className="leave-card-body">
                        <span className="leave-type-badge">{leave.leave_type}</span>
                        <span className="leave-dates">
                          {new Date(leave.start_date).toLocaleDateString('en-IN')} - {new Date(leave.end_date).toLocaleDateString('en-IN')}
                        </span>
                        <span className="leave-days">{leave.total_days} day(s)</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <p>No {filter} leave requests found</p>
                </div>
              )}
            </div>

            {/* Leave Details */}
            {selectedLeave && (
              <div className="leave-detail-section">
                <h2>Leave Details</h2>
                <div className="leave-detail-card">
                  <div className="detail-row">
                    <label>Employee</label>
                    <p>{selectedLeave.employee_name || selectedLeave.employee_id}</p>
                  </div>
                  <div className="detail-row">
                    <label>Leave Type</label>
                    <p><span className="leave-type-badge">{selectedLeave.leave_type}</span></p>
                  </div>
                  <div className="detail-row">
                    <label>Duration</label>
                    <p>
                      {new Date(selectedLeave.start_date).toLocaleDateString('en-IN')} to {new Date(selectedLeave.end_date).toLocaleDateString('en-IN')}
                      <br />
                      <strong>({selectedLeave.total_days} day(s))</strong>
                    </p>
                  </div>
                  <div className="detail-row">
                    <label>Reason</label>
                    <p>{selectedLeave.reason}</p>
                  </div>
                  {selectedLeave.remarks && (
                    <div className="detail-row">
                      <label>Remarks</label>
                      <p>{selectedLeave.remarks}</p>
                    </div>
                  )}
                  <div className="detail-row">
                    <label>Applied On</label>
                    <p>{new Date(selectedLeave.applied_on).toLocaleDateString('en-IN')}</p>
                  </div>
                  <div className="detail-row">
                    <label>Status</label>
                    <p><span className={`status-badge ${getStatusClass(selectedLeave.status)}`}>{selectedLeave.status}</span></p>
                  </div>
                  {selectedLeave.admin_comments && (
                    <div className="detail-row">
                      <label>Admin Comments</label>
                      <p>{selectedLeave.admin_comments}</p>
                    </div>
                  )}

                  {selectedLeave.status === 'pending' && (
                    <div className="action-section">
                      <div className="form-group">
                        <label>Comments (required for rejection)</label>
                        <textarea
                          value={actionData.comments}
                          onChange={(e) => setActionData({...actionData, comments: e.target.value})}
                          placeholder="Enter your comments..."
                          rows={3}
                        />
                      </div>
                      <div className="action-buttons">
                        <button 
                          className="btn btn-success"
                          onClick={() => handleApprove(selectedLeave.id)}
                          disabled={processing}
                        >
                          {processing ? 'Processing...' : '✓ Approve'}
                        </button>
                        <button 
                          className="btn btn-danger"
                          onClick={() => handleReject(selectedLeave.id)}
                          disabled={processing}
                        >
                          {processing ? 'Processing...' : '✗ Reject'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminLeave;
