import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileAPI } from '../../api';
import '../Dashboard.css';

const AdminEmployees = () => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({});
  const basePath = user?.role === 'hr' ? '/hr' : '/admin';

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const response = await profileAPI.getAllEmployees();
      setEmployees(response.data);
    } catch (error) {
      console.error('Error fetching employees:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewEmployee = async (employeeId) => {
    try {
      const response = await profileAPI.getEmployeeProfile(employeeId);
      setSelectedEmployee(response.data);
      setEditForm({
        department: response.data.job_details?.department || '',
        designation: response.data.job_details?.designation || '',
        basic_salary: response.data.salary_structure?.basic_salary || 0,
        hra: response.data.salary_structure?.hra || 0,
        da: response.data.salary_structure?.da || 0,
        ta: response.data.salary_structure?.ta || 0,
        special_allowance: response.data.salary_structure?.special_allowance || 0,
        pf: response.data.salary_structure?.pf || 0,
        tax: response.data.salary_structure?.tax || 0,
      });
    } catch (error) {
      console.error('Error fetching employee:', error);
    }
  };

  const handleUpdateEmployee = async (e) => {
    e.preventDefault();
    try {
      await profileAPI.updateEmployeeProfile(selectedEmployee.job_details.employee_id, {
        job_details: {
          ...selectedEmployee.job_details,
          department: editForm.department,
          designation: editForm.designation,
        },
        salary_structure: {
          basic_salary: parseFloat(editForm.basic_salary),
          hra: parseFloat(editForm.hra),
          da: parseFloat(editForm.da),
          ta: parseFloat(editForm.ta),
          special_allowance: parseFloat(editForm.special_allowance),
          pf: parseFloat(editForm.pf),
          tax: parseFloat(editForm.tax),
        }
      });
      alert('Employee updated successfully!');
      setShowEditModal(false);
      fetchEmployees();
      handleViewEmployee(selectedEmployee.job_details.employee_id);
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to update employee');
    }
  };

  const filteredEmployees = employees.filter(emp => 
    emp.personal_details?.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.personal_details?.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.job_details?.employee_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return <div className="loading">Loading employees...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">Manage Employees</span>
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
        <div className="page-header">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search employees by name, ID, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <span className="employee-count">{filteredEmployees.length} employees found</span>
        </div>

        <div className="two-column-layout">
          {/* Employee List */}
          <div className="employee-list-section">
            <div className="employees-grid compact">
              {filteredEmployees.map((employee) => (
                <div 
                  key={employee.id} 
                  className={`employee-card ${selectedEmployee?.id === employee.id ? 'selected' : ''}`}
                  onClick={() => handleViewEmployee(employee.job_details?.employee_id)}
                >
                  <div className="employee-avatar">
                    {employee.personal_details?.first_name?.[0]}{employee.personal_details?.last_name?.[0]}
                  </div>
                  <div className="employee-info">
                    <h4>{employee.personal_details?.first_name} {employee.personal_details?.last_name}</h4>
                    <p>{employee.job_details?.designation || 'Employee'}</p>
                    <p className="employee-id">{employee.job_details?.employee_id}</p>
                  </div>
                  <span className={`status-badge ${employee.is_active ? 'status-active' : 'status-inactive'}`}>
                    {employee.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Employee Details */}
          {selectedEmployee && (
            <div className="employee-details-section">
              <div className="details-header">
                <div className="profile-avatar large">
                  {selectedEmployee.personal_details?.first_name?.[0]}{selectedEmployee.personal_details?.last_name?.[0]}
                </div>
                <div>
                  <h2>{selectedEmployee.personal_details?.first_name} {selectedEmployee.personal_details?.last_name}</h2>
                  <p>{selectedEmployee.job_details?.designation || 'Employee'}</p>
                  <p className="emp-id">{selectedEmployee.job_details?.employee_id}</p>
                </div>
              </div>

              <div className="details-content">
                <div className="detail-section">
                  <h3>Personal Information</h3>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <label>Email</label>
                      <p>{selectedEmployee.email}</p>
                    </div>
                    <div className="detail-item">
                      <label>Phone</label>
                      <p>{selectedEmployee.personal_details?.phone || '-'}</p>
                    </div>
                    <div className="detail-item">
                      <label>Gender</label>
                      <p>{selectedEmployee.personal_details?.gender || '-'}</p>
                    </div>
                    <div className="detail-item">
                      <label>Date of Birth</label>
                      <p>{selectedEmployee.personal_details?.date_of_birth ? new Date(selectedEmployee.personal_details.date_of_birth).toLocaleDateString('en-IN') : '-'}</p>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Job Information</h3>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <label>Department</label>
                      <p>{selectedEmployee.job_details?.department || '-'}</p>
                    </div>
                    <div className="detail-item">
                      <label>Designation</label>
                      <p>{selectedEmployee.job_details?.designation || '-'}</p>
                    </div>
                    <div className="detail-item">
                      <label>Date of Joining</label>
                      <p>{selectedEmployee.job_details?.date_of_joining ? new Date(selectedEmployee.job_details.date_of_joining).toLocaleDateString('en-IN') : '-'}</p>
                    </div>
                    <div className="detail-item">
                      <label>Role</label>
                      <p className="role-badge">{selectedEmployee.role}</p>
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Salary Structure</h3>
                  {selectedEmployee.salary_structure ? (
                    <div className="salary-grid">
                      <div className="salary-item">
                        <label>Basic Salary</label>
                        <p>₹ {selectedEmployee.salary_structure.basic_salary?.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="salary-item">
                        <label>HRA</label>
                        <p>₹ {selectedEmployee.salary_structure.hra?.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="salary-item">
                        <label>DA</label>
                        <p>₹ {selectedEmployee.salary_structure.da?.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="salary-item">
                        <label>TA</label>
                        <p>₹ {selectedEmployee.salary_structure.ta?.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="salary-item">
                        <label>Special Allowance</label>
                        <p>₹ {selectedEmployee.salary_structure.special_allowance?.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="salary-item">
                        <label>PF Deduction</label>
                        <p>₹ {selectedEmployee.salary_structure.pf?.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="salary-item">
                        <label>Tax Deduction</label>
                        <p>₹ {selectedEmployee.salary_structure.tax?.toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="no-data">No salary structure defined</p>
                  )}
                </div>

                <div className="detail-actions">
                  <button className="btn btn-primary" onClick={() => setShowEditModal(true)}>
                    Edit Employee
                  </button>
                  <button className="btn btn-secondary" onClick={() => navigate(`${basePath}/attendance?employee=${selectedEmployee.job_details?.employee_id}`)}>
                    View Attendance
                  </button>
                  <button className="btn btn-secondary" onClick={() => navigate(`${basePath}/payroll?employee=${selectedEmployee.job_details?.employee_id}`)}>
                    View Payroll
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Edit Modal */}
        {showEditModal && (
          <div className="modal-overlay">
            <div className="modal-content large">
              <div className="modal-header">
                <h2>Edit Employee</h2>
                <button className="close-btn" onClick={() => setShowEditModal(false)}>×</button>
              </div>
              <form onSubmit={handleUpdateEmployee}>
                <div className="form-section">
                  <h3>Job Details</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Department</label>
                      <input
                        type="text"
                        value={editForm.department}
                        onChange={(e) => setEditForm({...editForm, department: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label>Designation</label>
                      <input
                        type="text"
                        value={editForm.designation}
                        onChange={(e) => setEditForm({...editForm, designation: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h3>Salary Structure</h3>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Basic Salary (₹)</label>
                      <input
                        type="number"
                        value={editForm.basic_salary}
                        onChange={(e) => setEditForm({...editForm, basic_salary: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label>HRA (₹)</label>
                      <input
                        type="number"
                        value={editForm.hra}
                        onChange={(e) => setEditForm({...editForm, hra: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>DA (₹)</label>
                      <input
                        type="number"
                        value={editForm.da}
                        onChange={(e) => setEditForm({...editForm, da: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label>TA (₹)</label>
                      <input
                        type="number"
                        value={editForm.ta}
                        onChange={(e) => setEditForm({...editForm, ta: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Special Allowance (₹)</label>
                      <input
                        type="number"
                        value={editForm.special_allowance}
                        onChange={(e) => setEditForm({...editForm, special_allowance: e.target.value})}
                      />
                    </div>
                    <div className="form-group">
                      <label>PF Deduction (₹)</label>
                      <input
                        type="number"
                        value={editForm.pf}
                        onChange={(e) => setEditForm({...editForm, pf: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Tax Deduction (₹)</label>
                      <input
                        type="number"
                        value={editForm.tax}
                        onChange={(e) => setEditForm({...editForm, tax: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowEditModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Changes
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminEmployees;
