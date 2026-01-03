import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { payrollAPI } from '../../api';
import '../Dashboard.css';

const EmployeePayroll = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [payrolls, setPayrolls] = useState([]);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPayroll();
  }, []);

  const fetchPayroll = async () => {
    try {
      const response = await payrollAPI.getMyPayroll({});
      // Filter only processed/paid payrolls to show to employee
      const visiblePayrolls = response.data.filter(p => 
        p.status === 'processed' || p.status === 'paid'
      );
      setPayrolls(visiblePayrolls);
    } catch (error) {
      console.error('Error fetching payroll:', error);
    } finally {
      setLoading(false);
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

  if (loading) {
    return <div className="loading">Loading payroll...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">My Payroll</span>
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
        {payrolls.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">💰</div>
            <h3>No Payroll Records Available</h3>
            <p>Your payroll will appear here once it's processed by HR/Admin.</p>
          </div>
        ) : (
          <>
            {/* Payroll Cards */}
            <div className="payroll-grid">
              {payrolls.map((payroll) => (
                <div 
                  key={payroll.id} 
                  className={`payroll-card ${selectedPayroll?.id === payroll.id ? 'selected' : ''}`}
                  onClick={() => setSelectedPayroll(payroll)}
                >
                  <div className="payroll-header">
                    <h3>{getMonthName(payroll.month)} {payroll.year}</h3>
                    <span className={`status-badge ${getStatusClass(payroll.status)}`}>
                      {payroll.status}
                    </span>
                  </div>
                  <div className="payroll-amount">
                    <span className="currency">₹</span>
                    <span className="amount">{payroll.net_salary?.toLocaleString('en-IN') || '0'}</span>
                  </div>
                  <p className="payroll-label">Net Salary</p>
                </div>
              ))}
            </div>

            {/* Selected Payroll Details */}
            {selectedPayroll && (
              <div className="payroll-details-section">
                <h2>Salary Slip - {getMonthName(selectedPayroll.month)} {selectedPayroll.year}</h2>
                <div className="salary-slip">
                  <div className="slip-header">
                    <div className="company-info">
                      <h3>🏢 DayFlow HRMS</h3>
                      <p>Salary Slip for {getMonthName(selectedPayroll.month)} {selectedPayroll.year}</p>
                    </div>
                    <div className="employee-info">
                      <p><strong>Employee ID:</strong> {selectedPayroll.employee_id}</p>
                      <p><strong>Employee Name:</strong> {selectedPayroll.employee_name || user?.name}</p>
                      <p><strong>Designation:</strong> {selectedPayroll.designation || '-'}</p>
                    </div>
                  </div>

                  <div className="slip-body">
                    <div className="earnings">
                      <h4>Earnings</h4>
                      <div className="slip-row">
                        <span>Basic Salary</span>
                        <span>₹ {selectedPayroll.basic_salary?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                      <div className="slip-row">
                        <span>HRA</span>
                        <span>₹ {selectedPayroll.hra?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                      <div className="slip-row">
                        <span>DA</span>
                        <span>₹ {selectedPayroll.da?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                      <div className="slip-row">
                        <span>TA</span>
                        <span>₹ {selectedPayroll.ta?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                      <div className="slip-row">
                        <span>Special Allowance</span>
                        <span>₹ {selectedPayroll.special_allowance?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                      <div className="slip-row total">
                        <span>Gross Salary</span>
                        <span>₹ {selectedPayroll.gross_salary?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                    </div>

                    <div className="deductions">
                      <h4>Deductions</h4>
                      <div className="slip-row">
                        <span>Provident Fund (PF)</span>
                        <span>₹ {selectedPayroll.pf?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                      <div className="slip-row">
                        <span>Tax</span>
                        <span>₹ {selectedPayroll.tax?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                      <div className="slip-row">
                        <span>Other Deductions</span>
                        <span>₹ {selectedPayroll.other_deductions?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                      <div className="slip-row total">
                        <span>Total Deductions</span>
                        <span>₹ {selectedPayroll.total_deductions?.toLocaleString('en-IN') || '0'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="slip-footer">
                    <div className="attendance-info">
                      <p><strong>Working Days:</strong> {selectedPayroll.working_days}</p>
                      <p><strong>Present Days:</strong> {selectedPayroll.present_days}</p>
                      <p><strong>Leave Days:</strong> {selectedPayroll.leave_days}</p>
                    </div>
                    <div className="net-salary">
                      <span>Net Salary</span>
                      <span className="net-amount">₹ {selectedPayroll.net_salary?.toLocaleString('en-IN') || '0'}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default EmployeePayroll;
