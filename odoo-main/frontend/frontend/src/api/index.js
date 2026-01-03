import api from './axios';

export const authAPI = {
  signUp: (data) => api.post('/auth/signup', data),
  signIn: (data) => api.post('/auth/signin', data),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
  requestPasswordReset: (email) => api.post('/auth/request-password-reset', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

export const profileAPI = {
  getMyProfile: () => api.get('/profile/me'),
  getEmployeeProfile: (employeeId) => api.get(`/profile/${employeeId}`),
  updateMyProfile: (data) => api.put('/profile/me', data),
  updateEmployeeProfile: (employeeId, data) => api.put(`/profile/${employeeId}`, data),
  getAllEmployees: () => api.get('/profile/'),
};

export const attendanceAPI = {
  checkIn: () => api.post('/attendance/check-in'),
  checkOut: () => api.post('/attendance/check-out'),
  getMyAttendance: (params) => api.get('/attendance/my-attendance', { params }),
  getEmployeeAttendance: (employeeId, params) => api.get(`/attendance/employee/${employeeId}`, { params }),
  getAllAttendance: (params) => api.get('/attendance/all', { params }),
  getAttendanceSummary: (employeeId, params) => api.get(`/attendance/summary/${employeeId}`, { params }),
};

export const leaveAPI = {
  applyLeave: (data) => api.post('/leave/apply', data),
  getMyLeaves: (params) => api.get('/leave/my-leaves', { params }),
  getEmployeeLeaves: (employeeId, params) => api.get(`/leave/employee/${employeeId}`, { params }),
  getPendingLeaves: () => api.get('/leave/pending'),
  getAllLeaves: (params) => api.get('/leave/all', { params }),
  approveOrRejectLeave: (leaveId, data) => api.put(`/leave/${leaveId}/approve`, data),
  getLeaveBalance: (employeeId) => api.get(`/leave/balance/${employeeId}`),
  cancelLeave: (leaveId) => api.delete(`/leave/${leaveId}`),
};

export const payrollAPI = {
  generatePayroll: (employeeId, params) => api.post(`/payroll/generate/${employeeId}`, null, { params }),
  getMyPayroll: (params) => api.get('/payroll/my-payroll', { params }),
  getEmployeePayroll: (employeeId, params) => api.get(`/payroll/employee/${employeeId}`, { params }),
  getAllPayroll: (params) => api.get('/payroll/all', { params }),
  updatePayroll: (payrollId, data) => api.put(`/payroll/${payrollId}`, data),
  getPayroll: (payrollId) => api.get(`/payroll/${payrollId}`),
};
