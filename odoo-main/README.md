# DayFlow HRMS - Human Resource Management System

A complete HR Management System built with FastAPI (Python), MongoDB, and React.js for digitizing core HR operations.

## 🚀 Features

### Authentication & Authorization
- ✅ User Registration with Email Verification
- ✅ Secure Login with JWT Tokens
- ✅ Password Reset Functionality
- ✅ Role-Based Access Control (Admin/HR & Employee)

### User Management
- ✅ Profile Management (View/Edit)
- ✅ Employee Directory
- ✅ Role-Based Permissions

### Attendance Management
- ✅ Check-In/Check-Out System
- ✅ Daily & Weekly Attendance Views
- ✅ Attendance Status Tracking (Present, Absent, Half-Day, Leave)
- ✅ Automated Working Hours Calculation

### Leave Management
- ✅ Leave Application (Paid, Sick, Unpaid, Casual)
- ✅ Leave Approval/Rejection by Admin
- ✅ Leave Balance Tracking
- ✅ Email Notifications for Leave Status
- ✅ Leave History

### Payroll Management
- ✅ Automated Payroll Generation
- ✅ Salary Structure Management
- ✅ Attendance-Based Salary Calculation
- ✅ Payslip Generation
- ✅ Read-Only Access for Employees

## 📋 Tech Stack

### Backend
- **Framework**: FastAPI (Python 3.8+)
- **Database**: MongoDB (NoSQL)
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: Bcrypt
- **Validation**: Pydantic

### Frontend
- **Framework**: React.js 18
- **Routing**: React Router v6
- **HTTP Client**: Axios
- **Styling**: Custom CSS

## 🛠️ Installation & Setup

### Prerequisites
- Python 3.8+
- Node.js 16+
- MongoDB Atlas Account (or local MongoDB)

### Backend Setup

1. **Navigate to backend directory**
```bash
cd backend
```

2. **Create virtual environment**
```bash
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
```

3. **Install dependencies**
```bash
pip install -r requirements.txt
```

4. **Configure environment variables**
Edit `.env` file with your MongoDB connection string and other settings.

5. **Run the server**
```bash
uvicorn main:app --reload
```

Backend will be available at: `http://localhost:8000`
API Documentation: `http://localhost:8000/api/docs`

### Frontend Setup

1. **Navigate to frontend directory**
```bash
cd frontend/frontend
```

2. **Install dependencies**
```bash
npm install
```

3. **Start development server**
```bash
npm start
```

Frontend will be available at: `http://localhost:3000`

## 📚 API Endpoints

### Authentication (`/api/auth`)
- `POST /auth/signup` - Register new user
- `POST /auth/signin` - User login
- `POST /auth/verify-email` - Verify email address
- `POST /auth/request-password-reset` - Request password reset
- `POST /auth/reset-password` - Reset password

### Profile (`/api/profile`)
- `GET /profile/me` - Get current user profile
- `GET /profile/{employee_id}` - Get employee profile
- `PUT /profile/me` - Update own profile
- `PUT /profile/{employee_id}` - Update employee profile (Admin)
- `GET /profile/` - Get all employees (Admin)

### Attendance (`/api/attendance`)
- `POST /attendance/check-in` - Check in
- `POST /attendance/check-out` - Check out
- `GET /attendance/my-attendance` - Get own attendance
- `GET /attendance/employee/{employee_id}` - Get employee attendance
- `GET /attendance/all` - Get all attendance (Admin)
- `GET /attendance/summary/{employee_id}` - Get attendance summary

### Leave (`/api/leave`)
- `POST /leave/apply` - Apply for leave
- `GET /leave/my-leaves` - Get own leaves
- `GET /leave/employee/{employee_id}` - Get employee leaves
- `GET /leave/pending` - Get pending leaves (Admin)
- `GET /leave/all` - Get all leaves (Admin)
- `PUT /leave/{leave_id}/approve` - Approve/reject leave (Admin)
- `GET /leave/balance/{employee_id}` - Get leave balance
- `DELETE /leave/{leave_id}` - Cancel leave

### Payroll (`/api/payroll`)
- `POST /payroll/generate/{employee_id}` - Generate payroll (Admin)
- `GET /payroll/my-payroll` - Get own payroll
- `GET /payroll/employee/{employee_id}` - Get employee payroll
- `GET /payroll/all` - Get all payroll (Admin)
- `PUT /payroll/{payroll_id}` - Update payroll (Admin)
- `GET /payroll/{payroll_id}` - Get specific payroll

## 🗄️ Database Schema

### Users Collection
```javascript
{
  "_id": ObjectId,
  "email": String,
  "hashed_password": String,
  "role": String, // "employee", "admin", "hr"
  "personal_details": {
    "first_name": String,
    "last_name": String,
    "phone": String,
    "address": String,
    "city": String,
    "state": String,
    "pincode": String
  },
  "job_details": {
    "employee_id": String,
    "designation": String,
    "department": String,
    "join_date": Date,
    "work_location": String
  },
  "salary_structure": {
    "basic_salary": Number,
    "hra": Number,
    "gross_salary": Number,
    "net_salary": Number
  },
  "is_active": Boolean,
  "is_verified": Boolean
}
```

### Attendance Collection
```javascript
{
  "_id": ObjectId,
  "employee_id": String,
  "date": Date,
  "status": String, // "present", "absent", "half_day", "leave"
  "check_in": Date,
  "check_out": Date,
  "working_hours": Number
}
```

### Leaves Collection
```javascript
{
  "_id": ObjectId,
  "employee_id": String,
  "leave_type": String, // "paid", "sick", "unpaid", "casual"
  "start_date": Date,
  "end_date": Date,
  "reason": String,
  "status": String, // "pending", "approved", "rejected"
  "total_days": Number,
  "admin_comments": String
}
```

### Payroll Collection
```javascript
{
  "_id": ObjectId,
  "employee_id": String,
  "month": Number,
  "year": Number,
  "gross_salary": Number,
  "total_deductions": Number,
  "net_salary": Number,
  "working_days": Number,
  "present_days": Number,
  "status": String // "draft", "processed", "paid"
}
```

## 👥 User Roles & Permissions

### Employee
- View own profile (limited edit)
- Check-in/Check-out attendance
- View own attendance records
- Apply for leave
- View leave balance
- View own payroll (read-only)

### Admin/HR Officer
- All Employee permissions
- View all employee profiles
- Edit all employee details
- Manage salary structures
- View all attendance records
- Approve/reject leave requests
- Generate and manage payroll
- Deactivate/activate employees

## 🔐 Security Features

- Password must contain:
  - Minimum 8 characters
  - At least 1 uppercase letter
  - At least 1 lowercase letter
  - At least 1 digit
  - At least 1 special character

- JWT token authentication
- Role-based access control
- Protected API endpoints
- Email verification required

## 📝 Environment Variables

### Backend (.env)
```env
MONGO_DB_URL=your_mongodb_connection_string
DATABASE_NAME=dayflow_hrms
SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:8000/api
```

## 🎯 Project Structure

```
DayFlow/
├── backend/
│   ├── app/
│   │   ├── models/        # Pydantic models
│   │   ├── routers/       # API routes
│   │   ├── utils/         # Utility functions
│   │   ├── main_app.py    # FastAPI application
│   │   └── pymongo_database.py
│   ├── .env
│   ├── main.py
│   └── requirements.txt
│
└── frontend/
    └── frontend/
        ├── src/
        │   ├── api/           # API calls
        │   ├── components/    # React components
        │   ├── context/       # Context providers
        │   ├── App.js
        │   └── index.js
        ├── package.json
        └── craco.config.js
```

## 🚦 Getting Started

### Default Test Users
After signup, verify your email and login with your credentials.

### First Admin Setup
1. Sign up with role "admin"
2. Verify email (check console if email not configured)
3. Login and access Admin Dashboard
4. Add employees and configure their profiles

## 📖 Documentation

- **API Documentation**: http://localhost:8000/api/docs (Swagger UI)
- **Alternative Docs**: http://localhost:8000/api/redoc (ReDoc)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📄 License

This project is for educational purposes.

## 👨‍💻 Developer

Developed for DayFlow HRMS

---

**Note**: Remember to configure email settings in `.env` for email verification and notifications to work properly.
