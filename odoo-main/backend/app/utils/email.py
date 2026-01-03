from typing import Optional
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os

# Email configuration - Should come from environment variables
SMTP_SERVER = os.getenv("SMTP_SERVER", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USERNAME = os.getenv("SMTP_USERNAME", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
FROM_EMAIL = os.getenv("FROM_EMAIL", "noreply@dayflow.com")

def send_verification_email(to_email: str, verification_token: str):
    """Send email verification link"""
    verification_link = f"http://localhost:3000/verify-email?token={verification_token}"
    
    subject = "Verify Your DayFlow Account"
    body = f"""
    <html>
        <body>
            <h2>Welcome to DayFlow HRMS!</h2>
            <p>Thank you for registering. Please verify your email address by clicking the link below:</p>
            <p><a href="{verification_link}">Verify Email</a></p>
            <p>Or copy and paste this link in your browser:</p>
            <p>{verification_link}</p>
            <p>This link will expire in 24 hours.</p>
            <br>
            <p>If you didn't register for DayFlow, please ignore this email.</p>
        </body>
    </html>
    """
    
    _send_email(to_email, subject, body)

def send_password_reset_email(to_email: str, reset_token: str):
    """Send password reset link"""
    reset_link = f"http://localhost:3000/reset-password?token={reset_token}"
    
    subject = "Reset Your DayFlow Password"
    body = f"""
    <html>
        <body>
            <h2>Password Reset Request</h2>
            <p>You requested to reset your password. Click the link below to proceed:</p>
            <p><a href="{reset_link}">Reset Password</a></p>
            <p>Or copy and paste this link in your browser:</p>
            <p>{reset_link}</p>
            <p>This link will expire in 1 hour.</p>
            <br>
            <p>If you didn't request this, please ignore this email.</p>
        </body>
    </html>
    """
    
    _send_email(to_email, subject, body)

def send_leave_status_email(to_email: str, leave_type: str, status: str, admin_comments: Optional[str] = None):
    """Send leave approval/rejection notification"""
    subject = f"Leave Request {status.capitalize()}"
    
    comments_html = f"<p><strong>Admin Comments:</strong> {admin_comments}</p>" if admin_comments else ""
    
    body = f"""
    <html>
        <body>
            <h2>Leave Request Update</h2>
            <p>Your {leave_type} leave request has been <strong>{status}</strong>.</p>
            {comments_html}
            <br>
            <p>Login to DayFlow to view more details.</p>
        </body>
    </html>
    """
    
    _send_email(to_email, subject, body)

def _send_email(to_email: str, subject: str, html_body: str):
    """Internal function to send email"""
    try:
        # Create message
        message = MIMEMultipart("alternative")
        message["Subject"] = subject
        message["From"] = FROM_EMAIL
        message["To"] = to_email
        
        # Attach HTML body
        html_part = MIMEText(html_body, "html")
        message.attach(html_part)
        
        # Send email (if SMTP is configured)
        if SMTP_USERNAME and SMTP_PASSWORD:
            with smtplib.SMTP(SMTP_SERVER, SMTP_PORT) as server:
                server.starttls()
                server.login(SMTP_USERNAME, SMTP_PASSWORD)
                server.send_message(message)
                print(f"Email sent successfully to {to_email}")
        else:
            print(f"Email sending skipped (SMTP not configured): {subject} to {to_email}")
            print(f"Verification link would be sent in production")
            
    except Exception as e:
        print(f"Failed to send email: {str(e)}")
        # In production, you might want to log this error
