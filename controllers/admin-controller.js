const express = require('express');
const router = express.Router();
const db = require('../config/database');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');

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
        SELECT * FROM grades
      `);
      res.render('admin/grades/grades', { grades });
    };
  
  exports.getUploadGradesForm = (req, res) => {
    res.render('admin/grades/grade-upload');
  };
  
  exports.postUploadGrades = async (req, res) => {
    const filePath = req.file?.path;
  
    if (!req.file) {
      req.flash('error', 'No file uploaded. Please select a CSV file.');
      return res.redirect('/admin/grades/upload');
    }
  
    const results = [], skipped = [], errors = [];
  
    try {
      const stream = fs.createReadStream(filePath).pipe(csv());
  
      for await (const row of stream) {
        const {
          student_number,
          module_code,
          academic_year,
          first_grade,
          grade_result,
          resit_grade,
          resit_result,
          is_resit,
          resit_required,
          rubric_notes
        } = row;
  
        //check contents of students, modules and enrollments before uploading and display error messages if existing
        try {
          const [student] = await db.query('SELECT * FROM students WHERE student_number = ?', [student_number]);
          if (student.length === 0) {
            skipped.push({ student_number, module_code, reason: 'Student not found' });
            continue;
          }
  
          const [module] = await db.query('SELECT * FROM modules WHERE module_code = ?', [module_code]);
          if (module.length === 0) {
            skipped.push({ student_number, module_code, reason: 'Module not found' });
            continue;
          }
  
          const [existing] = await db.query(
            'SELECT * FROM grades WHERE student_number = ? AND module_code = ? AND academic_year = ?',
            [student_number, module_code, academic_year]
          );
          if (existing.length > 0) {
            skipped.push({ student_number, module_code, reason: 'Grade already exists' });
            continue;
          }
  
          let [enrollment] = await db.query(
            'SELECT enrollment_id FROM enrollments WHERE student_number = ? AND module_code = ?',
            [student_number, module_code]
          );
  
          let enrollment_id;
          if (enrollment.length === 0) {
            const [result] = await db.query(
              'INSERT INTO enrollments (student_number, module_code, academic_year, enrollment_status) VALUES (?, ?, ?, ?)',
              [student_number, module_code, academic_year, 'active']
            );
            enrollment_id = result.insertId;
          } else {
            enrollment_id = enrollment[0].enrollment_id;
          }
  
          await db.query(
            `INSERT INTO grades (
              enrollment_id, student_number, module_code, academic_year,
              first_grade, grade_result, resit_grade, resit_result,
              is_resit, resit_required, rubric_notes, uploaded_by, uploaded_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [
              enrollment_id,
              student_number,
              module_code,
              academic_year,
              first_grade,
              grade_result,
              resit_grade || null,
              resit_result || null,
              parseInt(is_resit) || 0,
              parseInt(resit_required) || 0,
              rubric_notes || null,
              req.user?.user_id || 16
            ]
          );
  
          results.push({ student_number, module_code });
  
        } catch (innerErr) {
          errors.push({ row: row, message: innerErr.message });
          console.error('❌ Error inserting grade row:', row, innerErr.message);
        }
      }
  
      let message = `${results.length} grades uploaded.`;
  
      if (skipped.length > 0)
        message += ` ${skipped.length} skipped (already exist or invalid). Please check existing students or modules.`;
  
      if (errors.length > 0)
        message += ` ${errors.length} errors. Check console.`;
  
      req.flash('success', message);
      res.redirect('/admin/grades');
  
    } catch (err) {
      console.error('Upload failed:', err);
      req.flash('error', 'Grade upload failed. Try again.');
      res.redirect('/admin/grades/upload');
    }
  };  

  exports.getEditGrade = async (req, res) => {
    const gradeId = req.params.gradeId;
    const [[grade]] = await db.query('SELECT * FROM grades WHERE grade_id = ?', [gradeId]);
    if (!grade) {
      req.flash('error', 'Grade not found.');
      return res.redirect('/admin/grades');
    }
    res.render('admin/grades/grade-form', { grade, isEdit: true });
  };

  exports.postEditGrade = async (req, res) => {
    const gradeId = req.params.gradeId;
    const {
      first_grade,
      grade_result,
      resit_grade,
      resit_result,
      is_resit,
      resit_required,
      rubric_notes
    } = req.body;
  
    await db.query(
      `UPDATE grades SET
        first_grade = ?,
        grade_result = ?,
        resit_grade = ?,
        resit_result = ?,
        is_resit = ?,
        resit_required = ?,
        rubric_notes = ?
       WHERE grade_id = ?`,
      [
        first_grade,
        grade_result,
        resit_grade || null,
        resit_result || null,
        parseInt(is_resit) || 0,
        parseInt(resit_required) || 0,
        rubric_notes || null,
        gradeId
      ]
    );
  
    req.flash('success', 'Grade updated successfully');
    res.redirect('/admin/grades');
  };
  
  exports.deleteGrade = async (req, res) => {
    const gradeId = req.params.gradeId;
    await db.query('DELETE FROM grades WHERE grade_id = ?', [gradeId]);
    req.flash('success', 'Grade deleted successfully');
    res.redirect('/admin/grades');
  };
  
  exports.getStudentGrades = async (req, res) => {
    const studentId = req.params.studentNumber;
    const [grades] = await db.query(`
      SELECT * FROM grades WHERE student_number = ?`, [studentId]);
  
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