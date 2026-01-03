import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { payrollAPI, profileAPI } from '../../api';
import '../Dashboard.css';

const AdminPayroll = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { logout, user } = useAuth();
  const [payrolls, setPayrolls] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [generateForm, setGenerateForm] = useState({
    employee_id: searchParams.get('employee') || '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  });
  const [generating, setGenerating] = useState(false);
  const basePath = user?.role === 'hr' ? '/hr' : '/admin';

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [payrollRes, employeesRes] = await Promise.all([
        payrollAPI.getAllPayroll({}),
        profileAPI.getAllEmployees(),
      ]);
      setPayrolls(payrollRes.data);
      setEmployees(employeesRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePayroll = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const response = await payrollAPI.generatePayroll(
        generateForm.employee_id, 
        { month: generateForm.month, year: generateForm.year }
      );
      alert('Payroll generated successfully!');
      setShowGenerateForm(false);
      setSelectedPayroll(response.data);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to generate payroll');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdatePayroll = async (payrollId, newStatus) => {
    try {
      await payrollAPI.updatePayroll(payrollId, { status: newStatus });
      alert(`Payroll ${newStatus} successfully!`);
      fetchData();
      if (selectedPayroll?.id === payrollId) {
        setSelectedPayroll({...selectedPayroll, status: newStatus});
      }
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to update payroll');
    }
  };

  const getMonthName = (month) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1];
  };

  const getStatusClass = (status) => {
    switch(status) {
      case 'paid': return 'status-approved';
      case 'processed': return 'status-pending';
      case 'draft': return 'status-draft';
      default: return '';
    }
  };

  // Summary stats
  const stats = {
    total: payrolls.length,
    draft: payrolls.filter(p => p.status === 'draft').length,
    processed: payrolls.filter(p => p.status === 'processed').length,
    paid: payrolls.filter(p => p.status === 'paid').length,
    totalAmount: payrolls.reduce((sum, p) => sum + (p.net_salary || 0), 0),
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">Payroll Management</span>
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
        {/* Summary Stats */}
        <div className="stats-section">
          <div className="stat-card">
            <div className="stat-icon">📊</div>
            <div className="stat-info">
              <h3>{stats.total}</h3>
              <p>Total Records</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">📝</div>
            <div className="stat-info">
              <h3>{stats.draft}</h3>
              <p>Draft</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">⏳</div>
            <div className="stat-info">
              <h3>{stats.processed}</h3>
              <p>Processed</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <h3>{stats.paid}</h3>
              <p>Paid</p>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">💰</div>
            <div className="stat-info">
              <h3>₹{(stats.totalAmount / 100000).toFixed(1)}L</h3>
              <p>Total Amount</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="action-bar">
          <button className="btn btn-primary" onClick={() => setShowGenerateForm(true)}>
            + Generate Payroll
          </button>
        </div>

        {/* Generate Payroll Modal */}
        {showGenerateForm && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h2>Generate Payroll</h2>
                <button className="close-btn" onClick={() => setShowGenerateForm(false)}>×</button>
              </div>
              <form onSubmit={handleGeneratePayroll} className="payroll-form">
                <div className="form-group">
                  <label>Select Employee *</label>
                  <select
                    value={generateForm.employee_id}
                    onChange={(e) => setGenerateForm({...generateForm, employee_id: e.target.value})}
                    required
                  >
                    <option value="">-- Select Employee --</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.job_details?.employee_id}>
                        {emp.personal_details?.first_name} {emp.personal_details?.last_name} ({emp.job_details?.employee_id})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Month *</label>
                    <select
                      value={generateForm.month}
                      onChange={(e) => setGenerateForm({...generateForm, month: parseInt(e.target.value)})}
                      required
                    >
                      {[...Array(12)].map((_, i) => (
                        <option key={i + 1} value={i + 1}>{getMonthName(i + 1)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Year *</label>
                    <select
                      value={generateForm.year}
                      onChange={(e) => setGenerateForm({...generateForm, year: parseInt(e.target.value)})}
                      required
                    >
                      {[2024, 2025, 2026].map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-info">
                  <p>ℹ️ Payroll will be auto-calculated based on:</p>
                  <ul>
                    <li>Employee's salary structure</li>
                    <li>Attendance records for the month</li>
                    <li>Leave records</li>
                  </ul>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowGenerateForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={generating}>
                    {generating ? 'Generating...' : 'Generate Payroll'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Payroll Table */}
        <div className="two-column-layout">
          <div className="table-section">
            <h2>All Payroll Records</h2>
            {loading ? (
              <div className="loading">Loading payroll records...</div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Period</th>
                      <th>Gross Salary</th>
                      <th>Deductions</th>
                      <th>Net Salary</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payrolls.length > 0 ? (
                      payrolls.map((payroll) => (
                        <tr 
                          key={payroll.id} 
                          className={selectedPayroll?.id === payroll.id ? 'selected' : ''}
                          onClick={() => setSelectedPayroll(payroll)}
                        >
                          <td>
                            <div className="emp-cell">
                              <span className="emp-name">{payroll.employee_name || payroll.employee_id}</span>
                              <span className="emp-id">{payroll.employee_id}</span>
                            </div>
                          </td>
                          <td>{getMonthName(payroll.month)} {payroll.year}</td>
                          <td>₹ {payroll.gross_salary?.toLocaleString('en-IN')}</td>
                          <td>₹ {payroll.total_deductions?.toLocaleString('en-IN')}</td>
                          <td className="net-salary">₹ {payroll.net_salary?.toLocaleString('en-IN')}</td>
                          <td>
                            <span className={`status-badge ${getStatusClass(payroll.status)}`}>
                              {payroll.status}
                            </span>
                          </td>
                          <td>
                            <button 
                              className="btn btn-sm btn-primary"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPayroll(payroll);
                              }}
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="no-data">No payroll records found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payroll Details Panel */}
          {selectedPayroll && (
            <div className="payroll-detail-section">
              <h2>Payroll Details</h2>
              <div className="salary-slip">
                <div className="slip-header">
                  <div className="company-info">
                    <h3>🏢 DayFlow HRMS</h3>
                    <p>Salary Slip - {getMonthName(selectedPayroll.month)} {selectedPayroll.year}</p>
                  </div>
                  <div className="employee-info">
                    <p><strong>Employee ID:</strong> {selectedPayroll.employee_id}</p>
                    <p><strong>Name:</strong> {selectedPayroll.employee_name}</p>
                    <p><strong>Designation:</strong> {selectedPayroll.designation || '-'}</p>
                  </div>
                </div>

                <div className="slip-body">
                  <div className="earnings">
                    <h4>Earnings</h4>
                    <div className="slip-row">
                      <span>Basic Salary</span>
                      <span>₹ {selectedPayroll.basic_salary?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="slip-row">
                      <span>HRA</span>
                      <span>₹ {selectedPayroll.hra?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="slip-row">
                      <span>DA</span>
                      <span>₹ {selectedPayroll.da?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="slip-row">
                      <span>TA</span>
                      <span>₹ {selectedPayroll.ta?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="slip-row">
                      <span>Special Allowance</span>
                      <span>₹ {selectedPayroll.special_allowance?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="slip-row total">
                      <span>Gross Salary</span>
                      <span>₹ {selectedPayroll.gross_salary?.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div className="deductions">
                    <h4>Deductions</h4>
                    <div className="slip-row">
                      <span>PF</span>
                      <span>₹ {selectedPayroll.pf?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="slip-row">
                      <span>Tax</span>
                      <span>₹ {selectedPayroll.tax?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="slip-row">
                      <span>Other</span>
                      <span>₹ {selectedPayroll.other_deductions?.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="slip-row total">
                      <span>Total Deductions</span>
                      <span>₹ {selectedPayroll.total_deductions?.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                <div className="slip-footer">
                  <div className="attendance-info">
                    <p><strong>Working Days:</strong> {selectedPayroll.working_days}</p>
                    <p><strong>Present:</strong> {selectedPayroll.present_days}</p>
                    <p><strong>Leave:</strong> {selectedPayroll.leave_days}</p>
                  </div>
                  <div className="net-salary">
                    <span>Net Salary</span>
                    <span className="net-amount">₹ {selectedPayroll.net_salary?.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="slip-status">
                  <span className={`status-badge large ${getStatusClass(selectedPayroll.status)}`}>
                    {selectedPayroll.status}
                  </span>
                </div>

                {/* Action Buttons based on status */}
                <div className="slip-actions">
                  {selectedPayroll.status === 'draft' && (
                    <button 
                      className="btn btn-primary"
                      onClick={() => handleUpdatePayroll(selectedPayroll.id, 'processed')}
                    >
                      Process Payroll
                    </button>
                  )}
                  {selectedPayroll.status === 'processed' && (
                    <button 
                      className="btn btn-success"
                      onClick={() => handleUpdatePayroll(selectedPayroll.id, 'paid')}
                    >
                      Mark as Paid
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminPayroll;
