#Academic Progression Monitoring Web App

##Developer
- Name: Kathryn Marron, 40260821

##Overview
This is a web-based application which helps administrators track student performance and automate progression decisions, while allowing students to monitor grades and communicate with advisors. The web application supports administrators in managing academic progression for students, including:
- Secure admin and student login
- CSV-based grade uploads
- Admin dashboard with management of students, modules, grades (view, add, edit or delete)
- Automated progression decisions based on rules which can be edited 
- Admin override for student progression decisions
- Messaging system (admin-to-student) and (student-to-advisor)
- Reporting dashboard with analytics etc 
- Student dashboard with profile, progression and messaging

##Features

- Role-Based Access: Admins and students have separate dashboards and function capabiltiies.
- Student & Module Management: CRUD operations for managing student records and academic modules.
- Grade Management: Input, edit, and upload student grades. Resit logic and rubric support/notes included.
- Progression Automation: Calculates progression decisions based on academic rules per pathway.
- Messaging System: Allows admins to send announcements or personal messages to students. Allows students to receive announcements or message their personal study advisor 
- Analytics & Reports: Tracks performance trends, progression rates, and failed modules. Also providing individual student summaries
- Secure Authentication: Login system with hashed passwords and session control.

##Technologies

- Frontend: HTML, CSS (Bootstrap), JavaScript, EJS Templates
- Backend: Node.js, Express.js
- Database: MySQL
- Other Tools Used: Multer (for file uploads), bcrypt (for password hashing), express-session

##Setup Instructions
1. Clone the repo 
2. Install dependencies 
3. Configure .env file with: 
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=academic_progression
SESSION_SECRET=your_secret_here
4. My .env file is set up and includes the above
5. Start server and visit: http://localhost:3000
6. Passwords for each role-based login: 
- Admin password: admin123
- Student password: Student@123

##Timeline 
The folder structure and UI wireframes were planned and committed two weeks in advance. I built layout templates and reused EJS partials throughout. Most backend logic was developed over a focused seven-day period using the pre-defined structure. I committed regularly throughout the process, especially during the integration and testing phases. The use of utilities and helpers (e.g. for CSV parsing and progression logic) allowed me to develop efficiently. However, I rushed the student dashboard and messaging system due to poor time-management which taught me not to leave things to last minute. 