const db = require('../config/database');
const path = require('path');

//dashboard
exports.getStudentDashboard = async (req, res) => {
  const studentId = req.user.user_id;

  try {
    const [rows] = await db.query(
      `SELECT s.student_number, s.entry_level, s.first_name, s.last_name
       FROM students s
       JOIN users u ON s.user_id = u.user_id
       WHERE s.user_id = ?`, [studentId]
    );

    if (rows.length === 0) {
      console.warn('No student found for user_id:', studentId);
      return res.status(404).send("Student record not found.");
    }

    const student = rows[0];
    res.render('student/dashboard', {
      title: 'Dashboard',
      student
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading dashboard");
  }
};

//view profile
exports.getStudentProfile = async (req, res) => {
  const studentId = req.user.user_id;

  try {
    const [rows] = await db.query(
      `SELECT s.*, s.first_name, s.last_name, s.email
       FROM students s
       JOIN users u ON s.user_id = u.user_id
       WHERE s.user_id = ?`, [studentId]
    );

    const student = rows[0];

    res.render('student/profile', {
      title: 'My Profile',
      student
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error loading profile");
  }
};

//update profile - image or email
exports.postUpdateProfile = async (req, res) => {
  const studentId = req.user.user_id;
  const { secondary_email } = req.body;
  const newImage = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    const [current] = await db.query(
      `SELECT profile_image FROM students WHERE user_id = ?`,
      [studentId]
    );

    const oldImage = current[0]?.profile_image;

    if (newImage) {
      await db.query(
        `UPDATE students SET secondary_email = ?, profile_image = ? WHERE user_id = ?`,
        [secondary_email, newImage, studentId]
      );

      //delete old profile image 
      if (oldImage && oldImage !== '/images/default-profile.png') {
        const oldPath = path.join(__dirname, '..', 'public', oldImage);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

    } else {
      //jjust update email
      await db.query(
        `UPDATE students SET secondary_email = ? WHERE user_id = ?`,
        [secondary_email, studentId]
      );
    }

    req.flash('success', 'Profile updated successfully.');
    res.redirect('/student/profile');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to update profile.');
    res.redirect('/student/profile');
  }
};

//progression info
exports.getProgression = async (req, res) => {
  const studentId = req.user.user_id;

  try {
    const [grades] = await db.query(
      `SELECT g.*, m.module_title, m.credit_count
       FROM grades g
       JOIN modules m ON g.module_code = m.module_code
       WHERE g.student_number = (SELECT student_number FROM students WHERE user_id = ?)`,
       [studentId]
    );

    const [progression] = await db.query(
      `SELECT * FROM progression WHERE student_number = (SELECT student_number FROM students WHERE user_id = ?)`,
      [studentId]
    );

    res.render('student/progression', {
      title: 'My Progression',
      grades,
      progression: progression[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Could not load progression data");
  }
};

//messages - send and receive
exports.getMessages = async (req, res) => {
    const studentId = req.user.user_id;
  
    try {
      const [messages] = await db.query(
        `SELECT * FROM messages
         WHERE recipient_id = ? OR (recipient_id IS NULL AND is_important = 1)
         ORDER BY sent_at DESC`,
        [studentId]
      );
  
      res.render('student/messaging', {
        title: 'My Messages',
        messages
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Failed to load messages");
    }
  };
  
  exports.postMessageToAdvisor = async (req, res) => {
    const studentId = req.user.user_id;
    const { title, body } = req.body;
  
    try {
      const [student] = await db.query(
        `SELECT advisor_id FROM students WHERE user_id = ?`, [studentId]
      );
  
      if (!student[0]?.advisor_id) {
        req.flash('error_msg', 'No advisor assigned to your account.');
        return res.redirect('/student/messages');
      }
  
      await db.query(
        `INSERT INTO messages (sender_id, recipient_id, title, body, sent_at, is_read, is_important)
         VALUES (?, ?, ?, ?, NOW(), 0, 0)`,
        [studentId, student[0].advisor_id, title, body]
      );
  
      req.flash('success', 'Message sent to your advisor.');
      res.redirect('/student/messages');      
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to send message.');
      res.redirect('/student/messages');
      
    }
  };  