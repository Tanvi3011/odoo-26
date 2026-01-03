# DayFlow HRMS - Quick Setup Guide

## 🚀 Quick Start (5 minutes)

### Step 1: Install Backend Dependencies
```bash
cd backend
pip install -r requirements.txt
```

### Step 2: Configure Database
Your MongoDB connection is already configured in `.env`:
```
MONGO_DB_URL="mongodb+srv://rutangpatel0204_db_user:02042006@odoo.dzypg8j.mongodb.net/"
DATABASE_NAME="dayflow_hrms"
```

### Step 3: Start Backend Server
```bash
# From backend directory
uvicorn main:app --reload
```
✅ Backend running at: http://localhost:8000
✅ API Docs at: http://localhost:8000/api/docs

### Step 4: Install Frontend Dependencies
```bash
cd frontend/frontend
npm install
```

### Step 5: Start Frontend
```bash
npm start
```
✅ Frontend running at: http://localhost:3000

## 📝 Testing the Application

### 1. Create Admin Account
- Go to http://localhost:3000/signup
- Fill in details:
  - Employee ID: `ADMIN001`
  - Email: `admin@dayflow.com`
  - Password: `Admin@123`
  - Role: **Admin**
- Click Sign Up
- Check terminal for verification link (if email not configured)

### 2. Verify Email
- Copy verification token from backend logs
- Visit: `http://localhost:3000/verify-email?token=YOUR_TOKEN`
- Or manually verify in database (set `is_verified: true`)

### 3. Login
- Go to http://localhost:3000/login
- Enter credentials
- You'll be redirected to Admin Dashboard

### 4. Create Employee Account
- Signup with Employee ID: `EMP001`
- Role: **Employee**
- Verify and login

## 🎯 Key Features to Test

### As Employee:
1. **Check-In/Check-Out**
   - Dashboard → Check In button
   - Wait a few minutes
   - Click Check Out
   - View working hours calculated automatically

2. **Apply for Leave**
   - Navigate to Leave section
   - Click "Apply Leave"
   - Select type, dates, reason
   - Submit

3. **View Payroll**
   - Go to Payroll section
   - View monthly salary slips

### As Admin:
1. **Manage Employees**
   - View all employees
   - Edit employee profiles
   - Update salary structures

2. **Approve Leaves**
   - View pending leave requests
   - Approve or reject with comments
   - Employee gets notified

3. **Generate Payroll**
   - Select employee and month
   - Payroll auto-calculated based on attendance
   - Update and process

4. **View Reports**
   - Attendance summary
   - Leave balance
   - Department-wise analytics

## 📊 API Endpoints Summary

### Authentication
- `POST /api/auth/signup` - Register
- `POST /api/auth/signin` - Login
- `POST /api/auth/verify-email` - Verify

### Core Features
- `POST /api/attendance/check-in` - Mark attendance
- `POST /api/leave/apply` - Apply leave
- `GET /api/profile/me` - Get profile
- `GET /api/payroll/my-payroll` - View payroll

### Admin Only
- `GET /api/profile/` - All employees
- `PUT /api/leave/{id}/approve` - Approve leave
- `POST /api/payroll/generate/{employee_id}` - Generate payroll

## 🔧 Troubleshooting

### Backend won't start
```bash
# Check Python version (need 3.8+)
python --version

# Reinstall dependencies
pip install -r requirements.txt --force-reinstall
```

### Frontend errors
```bash
# Clear and reinstall
rm -rf node_modules package-lock.json
npm install
```

### MongoDB connection issues
- Verify your IP is whitelisted in MongoDB Atlas
- Check connection string in `.env`
- Test connection at: http://localhost:8000/api/health

### CORS errors
- Backend already configured for http://localhost:3000
- Check both servers are running
- Clear browser cache

## 📦 Production Deployment

### Backend (e.g., Heroku, Railway, Render)
1. Set environment variables
2. Use production MongoDB
3. Update CORS origins
4. Deploy with: `uvicorn main:app --host 0.0.0.0 --port $PORT`

### Frontend (e.g., Vercel, Netlify)
1. Update API_URL in `.env`
2. Build: `npm run build`
3. Deploy `build` folder

## 🎓 Learning Resources

### Backend (FastAPI)
- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [MongoDB with Python](https://pymongo.readthedocs.io/)

### Frontend (React)
- [React Docs](https://react.dev/)
- [React Router](https://reactrouter.com/)

## 💡 Next Steps

1. **Add Email Service**
   - Configure SMTP in `.env`
   - Test email verification

2. **Enhance UI**
   - Add more pages (attendance calendar, reports)
   - Implement charts and analytics

3. **Security**
   - Add rate limiting
   - Implement refresh tokens
   - Add 2FA

4. **Features**
   - Export payslips as PDF
   - Bulk employee import
   - Performance reviews
   - Document management

---

**Need Help?** Check the main README.md for detailed documentation!
