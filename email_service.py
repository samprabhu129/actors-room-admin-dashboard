import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os
from dotenv import load_dotenv

load_dotenv()

EMAIL_USER = os.environ.get("EMAIL_USER")
EMAIL_PASS = os.environ.get("EMAIL_PASS")
print("EMAIL USER:", EMAIL_USER)
print("EMAIL PASS:", EMAIL_PASS)


def send_pending_reminder(student_name, student_email, amount, course, due_date):
    try:
        subject = "Actors Room - Payment Reminder"

        body = f"""
Hello {student_name},

This is a reminder that your payment is still pending.

Course: {course}
Pending Amount: ₹{amount}
Due Date: {due_date}

Please complete your payment as soon as possible.

Thank you,
Actors Room Admin
"""

        msg = MIMEMultipart()
        msg["From"] = EMAIL_USER
        msg["To"] = student_email
        msg["Subject"] = subject

        msg.attach(MIMEText(body, "plain"))

        server = smtplib.SMTP("smtp.gmail.com", 587)
        server.starttls()

        server.login(EMAIL_USER, EMAIL_PASS)

        server.sendmail(
            EMAIL_USER,
            student_email,
            msg.as_string()
        )

        server.quit()

        return True, "Reminder sent successfully"

    except Exception as e:
        return False, str(e)


def send_bulk_reminders(students):
    results = []

    for student in students:
        success, msg = send_pending_reminder(
            student_name=student["student_name"],
            student_email=student["student_email"],
            amount=student["amount"],
            course=student["course"],
            due_date=student["due_date"]
        )

        results.append({
            "email": student["student_email"],
            "success": success,
            "message": msg
        })

    return results