Actors Room Admin Dashboard

A full-stack admin dashboard system for managing students, payments, schedules, and email reminders for acting institute operations.

Features
Admin Authentication
Student Management
Payment Tracking
Schedule Management
Email Reminder System
Dashboard Analytics
Secure Session Authentication
Input Validation
Rate Limiting
Technologies Used
Flask
MySQL
JavaScript
HTML/CSS
Gmail SMTP
bcrypt
Flask-Limiter
Setup Instructions
1. Clone Repository
git clone https://github.com/yourusername/actors-room-dashboard.git
2. Create Virtual Environment
python -m venv venv
3. Activate Environment
venv\Scripts\activate
4. Install Dependencies
pip install -r requirements.txt
5. Configure .env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=actors_room

EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=your_app_password
6. Run Database Schema

Import:

schema.sql

into MySQL.

7. Run Application
python app.py