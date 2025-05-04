const express = require('express');
const router = express.Router();
const db = require('../config/database');

//get admin dashboard
exports.getDashboard = async (req, res) => {
  try {
    const [[{ studentCount }]] = await db.query('SELECT COUNT(*) AS studentCount FROM students');
    const [[{ moduleCount }]] = await db.query('SELECT COUNT(*) AS moduleCount FROM modules');
    const [recentStudents] = await db.query(`
      SELECT student_number, first_name, last_name, status_of_study, entry_level, email, pathway_code
      FROM students 
      ORDER BY created_at DESC 
      LIMIT 5
    `);

    res.render('admin/dashboard', {
      studentCount,
      moduleCount,
      recentStudents,
      messages: req.flash()
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
};

//students - view, add, edit and delete
exports.getStudents = async (req, res) => {
  const [students] = await db.query(`
    SELECT student_number, first_name, last_name, status_of_study, entry_level, email, pathway_code
    FROM students
  `);
  res.render('admin/students/students', { students,
  });
};

exports.getNewStudent = (req, res) => {
  res.render('admin/students/student-form', { student: {}, isEdit: false });
};

exports.postNewStudent = async (req, res) => {
  const {
    student_number,
    first_name,
    last_name,
    status_of_study,
    email,
    pathway_code
  } = req.body;

  const entry_level = `L${req.body.entry_level}`;

  try {
    const [userResult] = await db.query(
      'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)',
      [email, '$2b$12$dn3pP9YoM467Uzr5dtQpdui/YIRzMw/jLd346784Tl2jfJ9JeBhWq', 'student'] 
    );
    const user_id = userResult.insertId;

    const [advisors] = await db.query(
      "SELECT user_id FROM users WHERE role = 'advisor' ORDER BY RAND() LIMIT 1"
    );
    const advisor_id = advisors.length ? advisors[0].user_id : null;

    await db.query(
      'INSERT INTO students (student_number, user_id, advisor_id, first_name, last_name, status_of_study, entry_level, email, pathway_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        student_number,
        user_id,
        advisor_id,
        first_name,
        last_name,
        status_of_study,
        entry_level,
        email,
        pathway_code
      ]
    );

    req.flash('success', 'Student added successfully');
    res.redirect('/admin/students');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to add student');
    res.redirect('/admin/students');
  }
};

exports.getEditStudent = async (req, res) => {
  const [students] = await db.query(
    'SELECT student_number, first_name, last_name, status_of_study, entry_level, email, pathway_code FROM students WHERE student_number = ?',
    [req.params.student_number]
  );

  if (students.length === 0) {
    return res.status(404).send('Student not found');
  }
  res.render('admin/students/student-form', { student: students[0], isEdit: true });
};

exports.postEditStudent = async (req, res) => {
  const { first_name, last_name, status_of_study, email, pathway_code } = req.body;

  const entry_level = `L${req.body.entry_level}`;
  
  await db.query(
    'UPDATE students SET first_name = ?, last_name = ?, status_of_study = ?, entry_level = ?, email = ?, pathway_code = ? WHERE student_number = ?',
    [first_name, last_name, status_of_study, entry_level, email, pathway_code, req.params.student_number]
  );
  req.flash('success', 'Student updated successfully');
  res.redirect('/admin/students');
};

exports.deleteStudent = async (req, res) => {
  await db.query('DELETE FROM students WHERE student_number = ?', [req.params.student_number]);
  req.flash('success', 'Student deleted successfully');
  res.redirect('/admin/students');
};
  
  //modules - view, new, edit, delete
  exports.getModules = async (req, res) => {
    const [modules] = await db.query('SELECT * FROM modules');
    res.render('admin/modules/modules', { modules });
  };
  
  exports.getNewModule = (req, res) => {
    res.render('admin/modules/module-form', { module: {}, isEdit: false });
  };
  
  exports.postNewModule = async (req, res) => {
    const { module_code, module_title, credit_count, pathway_code, is_core, semester } = req.body;
    const isCoreInt = parseInt(is_core) || 0;
  
    try {
      const [existing] = await db.query('SELECT module_code FROM modules WHERE module_code = ?', [module_code]);
  
      if (existing.length > 0) {
        req.flash('error', `Module "${module_code}" already exists. You can edit it below.`);
        return res.redirect(`/admin/modules/${module_code}/edit`);
      }
  
      await db.query(
        'INSERT INTO modules (module_code, module_title, credit_count, pathway_code, is_core, semester) VALUES (?, ?, ?, ?, ?, ?)',
        [module_code, module_title, credit_count, pathway_code, isCoreInt, semester]
      );
  
      req.flash('success', 'Module added successfully');
      res.redirect('/admin/modules');
    } catch (err) {
      console.error('Module insert error:', err);
      req.flash('error', 'An error occurred while adding the module.');
      res.redirect('/admin/modules/new');
    }
  };  
  
  exports.getEditModule = async (req, res) => {
    const [modules] = await db.query('SELECT * FROM modules WHERE module_code = ?', [req.params.code]);
    res.render('admin/modules/module-form', { module: modules[0], isEdit: true });
  };
  
  exports.postEditModule = async (req, res) => {
    const { module_code, module_title, credit_count, pathway_code, is_core, semester } = req.body;
    const isCoreInt = parseInt(is_core) || 0;

    await db.query(
      'UPDATE modules SET module_code = ?, module_title = ?, credit_count = ?, pathway_code = ?, is_core = ?, semester = ? WHERE module_code = ?',
      [module_code, module_title, credit_count, pathway_code, isCoreInt, semester, req.params.code]
    );
    req.flash('success', 'Module updated successfully');
    res.redirect('/admin/modules');
  };
  
  exports.deleteModule = async (req, res) => {
    const code = req.params.code;
    
    await db.query('DELETE FROM modules WHERE module_code = ?', [code]);
    req.flash('success', 'Module deleted successfully');
    res.redirect('/admin/modules');
  };
  
  //grades - view, upload, student grades
  exports.getGrades = async (req, res) => {
    const [grades] = await db.query(`
      SELECT g.*, s.student_number, m.module_code
      FROM grades g
      JOIN students s ON g.student_id = s.id
      JOIN modules m ON g.module_id = m.id
    `);
    res.render('admin/grades/grades', { grades });
  };
  
  exports.getUploadGrades = (req, res) => {
    res.render('admin/grades/grade-upload');
  };
  
  exports.postUploadGrades = async (req, res) => {
  req.flash('success', 'Grades uploaded successfully');
  res.redirect('/admin/grades');
};
  
exports.getStudentGrades = async (req, res) => {
  const studentId = req.params.studentNumber;
  const [grades] = await db.query(`
    SELECT g.*, m.module_code
    FROM grades g
    JOIN modules m ON g.module_id = m.id
    WHERE g.student_id = ?
  `, [studentId]);

  res.render('admin/grades/student-grades', { grades });
};
  
  //progression management
  exports.getProgressionManagement = async (req, res) => {
    const [progression] = await db.query('SELECT * FROM progression');
    res.render('admin/progression-management', { progression });
  };
  
  exports.postCalculateProgression = async (req, res) => {
    req.flash('success', 'Progression calculated successfully');
    res.redirect('/admin/progression');
  };
  
  exports.postOverrideProgression = async (req, res) => {
    const { student_id, status } = req.body;
    await db.query('UPDATE progression SET status = ? WHERE student_id = ?', [status, student_id]);
    req.flash('success', 'Progression status updated');
    res.redirect('/admin/progression');
  };
  
  //generate reports
  exports.getReports = async (req, res) => {
    const [students] = await db.query('SELECT * FROM students');
    const [grades] = await db.query('SELECT * FROM grades');
    const [progression] = await db.query('SELECT * FROM progression');
  
    res.render('admin/reports', {
      students,
      grades,
      progression
    });
  };

  module.exports = exports;