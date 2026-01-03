import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileAPI } from '../../api';
import '../Dashboard.css';

const EmployeeProfile = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await profileAPI.getMyProfile();
      setProfile(response.data);
      setFormData({
        phone: response.data.personal_details?.phone || '',
        address: response.data.personal_details?.address || '',
        emergency_contact: response.data.personal_details?.emergency_contact || '',
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await profileAPI.updateMyProfile({
        personal_details: {
          ...profile.personal_details,
          phone: formData.phone,
          address: formData.address,
          emergency_contact: formData.emergency_contact,
        }
      });
      setEditing(false);
      fetchProfile();
      alert('Profile updated successfully!');
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to update profile');
    }
  };

  if (loading) {
    return <div className="loading">Loading profile...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="logo-section">
            <h1 className="company-logo">🏢 DayFlow HRMS</h1>
            <span className="dashboard-title">My Profile</span>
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
        <div className="profile-container">
          <div className="profile-header-card">
            <div className="profile-avatar">
              {profile?.personal_details?.first_name?.[0]}{profile?.personal_details?.last_name?.[0]}
            </div>
            <div className="profile-basic-info">
              <h2>{profile?.personal_details?.first_name} {profile?.personal_details?.last_name}</h2>
              <p className="designation">{profile?.job_details?.designation || 'Employee'}</p>
              <p className="employee-id">ID: {profile?.job_details?.employee_id}</p>
            </div>
          </div>

          <div className="profile-details-grid">
            <div className="profile-section">
              <h3>Personal Information</h3>
              {!editing ? (
                <div className="info-grid">
                  <div className="info-item">
                    <label>Email</label>
                    <p>{profile?.email}</p>
                  </div>
                  <div className="info-item">
                    <label>Phone</label>
                    <p>{profile?.personal_details?.phone || 'Not provided'}</p>
                  </div>
                  <div className="info-item">
                    <label>Date of Birth</label>
                    <p>{profile?.personal_details?.date_of_birth ? new Date(profile.personal_details.date_of_birth).toLocaleDateString('en-IN') : 'Not provided'}</p>
                  </div>
                  <div className="info-item">
                    <label>Gender</label>
                    <p>{profile?.personal_details?.gender || 'Not provided'}</p>
                  </div>
                  <div className="info-item full-width">
                    <label>Address</label>
                    <p>{profile?.personal_details?.address || 'Not provided'}</p>
                  </div>
                  <div className="info-item">
                    <label>Emergency Contact</label>
                    <p>{profile?.personal_details?.emergency_contact || 'Not provided'}</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleUpdate} className="edit-form">
                  <div className="form-group">
                    <label>Phone</label>
                    <input
                      type="text"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Address</label>
                    <textarea
                      value={formData.address}
                      onChange={(e) => setFormData({...formData, address: e.target.value})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Emergency Contact</label>
                    <input
                      type="text"
                      value={formData.emergency_contact}
                      onChange={(e) => setFormData({...formData, emergency_contact: e.target.value})}
                    />
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary">Save Changes</button>
                    <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
                  </div>
                </form>
              )}
              {!editing && (
                <button className="btn btn-primary" onClick={() => setEditing(true)}>Edit Profile</button>
              )}
            </div>

            <div className="profile-section">
              <h3>Job Information</h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Department</label>
                  <p>{profile?.job_details?.department || 'Not assigned'}</p>
                </div>
                <div className="info-item">
                  <label>Designation</label>
                  <p>{profile?.job_details?.designation || 'Not assigned'}</p>
                </div>
                <div className="info-item">
                  <label>Date of Joining</label>
                  <p>{profile?.job_details?.date_of_joining ? new Date(profile.job_details.date_of_joining).toLocaleDateString('en-IN') : 'Not provided'}</p>
                </div>
                <div className="info-item">
                  <label>Employment Type</label>
                  <p>{profile?.job_details?.employment_type || 'Full-time'}</p>
                </div>
                <div className="info-item">
                  <label>Reporting Manager</label>
                  <p>{profile?.job_details?.reporting_manager || 'Not assigned'}</p>
                </div>
                <div className="info-item">
                  <label>Role</label>
                  <p className="role-badge">{profile?.role || 'Employee'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployeeProfile;
