const express = require('express');
const router = express.Router();
const db = require('../config/database');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { calculateProgressionForStudent } = require('../utils/progression-calculator');

//get admin dashboard with quick stats and recent students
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

//manage students - view, add, edit and delete
exports.getStudents = async (req, res) => {
  const [students] = await db.query(`
    SELECT student_number, first_name, last_name, status_of_study, entry_level, email, pathway_code
    FROM students
  `);
  res.render('admin/students/students', { students,
  });
};

exports.getNewStudent = async (req, res) => {
  try {
    const [pathways] = await db.query('SELECT pathway_code FROM pathways');

    res.render('admin/students/student-form', {
      student: {},   
      pathways,
      isEdit: false
    });
    
  } catch (err) {
    console.error('Error loading new student form:', err.message);
    res.status(500).send('Server error');
  }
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

    req.flash('success', 'Student added successfully.');
    res.redirect('/admin/students');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Failed to add student. Please check they are not already enrolled.');
    res.redirect('/admin/students');
  }
};

exports.getEditStudent = async (req, res) => {
  try {
    const [students] = await db.query(
      'SELECT student_number, first_name, last_name, status_of_study, entry_level, email, pathway_code FROM students WHERE student_number = ?',
      [req.params.student_number]
    );

    if (students.length === 0) {
      return res.status(404).send('Student not found.');
    }

    const [pathways] = await db.query('SELECT pathway_code FROM pathways');

    res.render('admin/students/student-form', {
      student: students[0],
      pathways,
      isEdit: true
    });
    
  } catch (err) {
    console.error('Error loading student for edit:', err.message);
    res.status(500).send('Server error');
  }
};

exports.postEditStudent = async (req, res) => {
  const { first_name, last_name, status_of_study, email, pathway_code } = req.body;
  const entry_level = `L${req.body.entry_level}`;
  
  await db.query(
    'UPDATE students SET first_name = ?, last_name = ?, status_of_study = ?, entry_level = ?, email = ?, pathway_code = ? WHERE student_number = ?',
    [first_name, last_name, status_of_study, entry_level, email, pathway_code, req.params.student_number]
  );
  req.flash('success', 'Student updated successfully.');
  res.redirect('/admin/students');
};

exports.deleteStudent = async (req, res) => {
  await db.query('DELETE FROM students WHERE student_number = ?', [req.params.student_number]);
  req.flash('success', 'Student deleted successfully.');
  res.redirect('/admin/students');
};
  
//manage modules - view, nadd, edit and delete
exports.getModules = async (req, res) => {
    const [modules] = await db.query('SELECT * FROM modules');
    res.render('admin/modules/modules', { modules });
};
  
exports.getNewModule = async (req, res) => {
  try {
    const [pathways] = await db.query('SELECT pathway_code FROM pathways');

    res.render('admin/modules/module-form', {
      module: {},
      pathways,
      isEdit: false
    });
  } catch (err) {
    console.error('Error loading new module form:', err.message);
    res.status(500).send('Server error');
  }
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
  
      req.flash('success', 'Module added successfully.');
      res.redirect('/admin/modules');
  } catch (err) {
      req.flash('error', 'An error occurred while adding the module.');
      res.redirect('/admin/modules/new');
  }
};  
  
exports.getEditModule = async (req, res) => {
  try {
    const [modules] = await db.query('SELECT * FROM modules WHERE module_code = ?', [req.params.code]);
    const [pathways] = await db.query('SELECT pathway_code FROM pathways');

    if (!modules.length) {
      req.flash('error', 'Module not found.');
      return res.redirect('/admin/modules');
    }
    
    res.render('admin/modules/module-form', {
      module: modules[0],
      pathways,
      isEdit: true
    });
  } catch (err) {
    console.error('Error loading module for edit:', err.message);
    res.status(500).send('Server error');
  }
};
  
exports.postEditModule = async (req, res) => {
  const { module_code, module_title, credit_count, pathway_code, is_core, semester } = req.body;
  const isCoreInt = parseInt(is_core) || 0;

    await db.query(
      'UPDATE modules SET module_code = ?, module_title = ?, credit_count = ?, pathway_code = ?, is_core = ?, semester = ? WHERE module_code = ?',
      [module_code, module_title, credit_count, pathway_code, isCoreInt, semester, req.params.code]
    );
    req.flash('success', 'Module updated successfully.');
    res.redirect('/admin/modules');
};
  
exports.deleteModule = async (req, res) => {
  const code = req.params.code;
    
    await db.query('DELETE FROM modules WHERE module_code = ?', [code]);
    req.flash('success', 'Module deleted successfully.');
    res.redirect('/admin/modules');
};
  
//grades - view, upload, edit, delete and individual student grades
exports.getGrades = async (req, res) => {
  const student_number = req.query.student_number;

  if (student_number) {
    return res.redirect(`/admin/grades/${student_number}`);
  }

  const [grades] = await db.query(`SELECT * FROM grades`);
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
  
  await db.query(`UPDATE grades SET
      first_grade = ?,
      grade_result = ?,
      resit_grade = ?,
      resit_result = ?,
      is_resit = ?,
      resit_required = ?,
      rubric_notes = ?
      WHERE grade_id = ?`,
      [first_grade, 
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
    res.redirect('admin/grades');
  };
  
  exports.getStudentGrades = async (req, res) => {
    const student_number = req.params.student_number.trim();
  
    try {
      const [studentRows] = await db.query(`
        SELECT first_name, last_name FROM students WHERE student_number = ?
      `, [student_number]);
  
      const student = studentRows.length ? studentRows[0] : null;
      const [grades] = await db.query(`
        SELECT g.*, m.module_title
        FROM grades g
        JOIN modules m ON g.module_code = m.module_code
        WHERE g.student_number = ?
        ORDER BY g.academic_year DESC, g.module_code ASC
      `, [student_number]);

      if (!student) {
        req.flash('error', 'Student not found in student records.');
        return res.redirect('/admin/grades');
      }
      
      if (grades.length === 0) {
        req.flash('error', 'No grades found for this student.');
        return res.redirect('/admin/grades');
      }

      res.render('admin/grades/student-grades', {
        grades,
        student_number,
        student_name: student ? `${student.first_name} ${student.last_name}` : 'Unknown'
      });
  
    } catch (err) {
      console.error(err);
      res.status(500).send('Error loading student grades');
    }
  };  
  
  //progression management - view, edit, autocalculate, recalculate, edit/override individual student and rules
  exports.viewProgressionDecisions = async (req, res) => {
    const selectedYear = req.query.academic_year;
  
    let query = `
      SELECT 
        student_number, academic_year, decision_type,
        average_grade, total_credits, credits_required,
        grade_threshold_met, decision_notes, decision_date
      FROM progression
    `;
    const params = [];
  
    if (selectedYear) {
      query += ' WHERE academic_year = ?';
      params.push(selectedYear);
    }
  
    query += ' ORDER BY decision_date DESC';
  
    const [progressionList] = await db.query(query, params);
    progressionList.forEach(p => {
      p.threshold_display = (p.grade_threshold_met === 1 || p.grade_threshold_met === true || p.grade_threshold_met === '1') ? 'Yes' : 'No';
    });    
    res.render('admin/progression/progression-management', {
      progressionList,
      selectedYear
    });
  };  
  
  exports.calculateAndStoreProgression = async (req, res) => {
    const academicYear = req.body.academic_year || 'AY2023_24';
    const [students] = await db.query('SELECT student_number FROM students');
  
    let insertedCount = 0;
    let skippedCount = 0;
  
    for (const student of students) {
      const [gradeRows] = await db.query(
        `SELECT 1 FROM grades WHERE student_number = ? AND academic_year = ? LIMIT 1`,
        [student.student_number, academicYear]
      );
  
      if (!gradeRows.length) {
        console.log(`Skipping ${student.student_number} — no grades for ${academicYear}`);
        skippedCount++;
        continue;
      }
  
      try {
        const result = await calculateProgressionForStudent(student.student_number, academicYear);      

        await db.query(`
          INSERT INTO progression (
            student_number, academic_year, decision_type, average_grade,
            total_credits, credits_required, grade_threshold_met,
            decision_notes, decision_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
          ON DUPLICATE KEY UPDATE
            decision_type = VALUES(decision_type),
            average_grade = VALUES(average_grade),
            total_credits = VALUES(total_credits),
            credits_required = VALUES(credits_required),
            grade_threshold_met = VALUES(grade_threshold_met),
            decision_notes = VALUES(decision_notes),
            decision_date = NOW()
        `, [
          result.student_number,
          result.academic_year,
          result.decision_type,
          parseFloat(result.average_grade || 0),
          result.total_credits,
          result.credits_required,
          (result.grade_threshold_met === true || result.grade_threshold_met === 1 || result.grade_threshold_met === '1') ? 1 : 0,
          result.decision_notes
        ]);
  
        insertedCount++;
      } catch (err) {
        console.error(`Error processing ${student.student_number}:`, err.message);
      }
    }
  
    req.flash('success', `Progression decisions completed for ${academicYear}. Processed: ${insertedCount}, Skipped: ${skippedCount}`);
    res.redirect('/admin/progression/progression-management');
  };
  
 exports.getEditProgression = async (req, res) => {
  const { student_number } = req.params;
  const [rows] = await db.query('SELECT * FROM progression WHERE student_number = ?', [student_number]);
  res.render('admin/progression/edit-student-progression', { progression: rows[0] });
};

exports.postEditProgression = async (req, res) => {
  const { student_number } = req.params;
  const { decision_type, decision_notes } = req.body;

  await db.query(`
    UPDATE progression
    SET decision_type = ?, decision_notes = ?, decision_date = NOW()
    WHERE student_number = ?
  `, [decision_type, decision_notes, student_number]);

  req.flash('success', 'Progression decision updated successfully.');
  res.redirect('/admin/progression/progression-management');
};

exports.viewProgressionRules = async (req, res) => {
  try {
    const [rules] = await db.query('SELECT * FROM progression_rules');
    res.render('admin/progression/progression-rules', { rules });
  } catch (err) {
    console.error('Error fetching progression rules:', err.message);
    req.flash('error', 'Could not load progression rules.');
    res.redirect('/admin/dashboard');
  }
};

exports.getEditProgressionRule = async (req, res) => {
  const { pathway_code } = req.params;

  try {
    const [rows] = await db.query(
      'SELECT * FROM progression_rules WHERE pathway_code = ?',
      [pathway_code]
    );

    if (!rows.length) {
      req.flash('error', 'Progression rule not found.');
      return res.redirect('/admin/progression/progression-rules');
    }

    res.render('admin/progression/edit-progression-rules', { rule: rows[0] });
  } catch (err) {
    console.error(`Error loading rule for ${pathway_code}:`, err.message);
    req.flash('error', 'Could not load rule.');
    res.redirect('/admin/progression/progression-rules');
  }
};

exports.postEditProgressionRule = async (req, res) => {
  const { pathway_code } = req.params;
  const {
    total_credits_req,
    min_avg_grade,
    min_module_pass_grade,
    core_modules_required
  } = req.body;

  try {
    await db.query(`
      UPDATE progression_rules
      SET total_credits_req = ?, min_avg_grade = ?, min_module_pass_grade = ?, core_modules_required = ?
      WHERE pathway_code = ?
    `, [
      total_credits_req,
      min_avg_grade,
      min_module_pass_grade,
      core_modules_required,
      pathway_code
    ]);

    req.flash('success', `Progression rule updated for ${pathway_code}.`);
    res.redirect('/admin/progression/progression-rules');
  } catch (err) {
    console.error(`Error updating rule for ${pathway_code}:`, err.message);
    req.flash('error', 'Failed to update rule.');
    res.redirect('/admin/progression/progression-rules');
  }
};

exports.recalculateProgressionForStudent = async (req, res) => {
  const student_number = req.params.student_number;
  const academicYear = req.query.academic_year || 'AY2023_24';

  try {
    const [grades] = await db.query(
      `SELECT 1 FROM grades WHERE student_number = ? AND academic_year = ? LIMIT 1`,
      [student_number, academicYear]
    );

    if (!grades.length) {
      req.flash('error', `No grades found for ${student_number} in ${academicYear}`);
      return res.redirect('/admin/progression/progression-management');
    }

    const result = await calculateProgressionForStudent(student_number, academicYear);

    await db.query(`
      INSERT INTO progression (
        student_number, academic_year, decision_type, average_grade,
        total_credits, credits_required, grade_threshold_met,
        decision_notes, decision_date
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        decision_type = VALUES(decision_type),
        average_grade = VALUES(average_grade),
        total_credits = VALUES(total_credits),
        credits_required = VALUES(credits_required),
        grade_threshold_met = VALUES(grade_threshold_met),
        decision_notes = VALUES(decision_notes),
        decision_date = NOW()
    `, [
      result.student_number,
      result.academic_year,
      result.decision_type,
      result.average_grade,
      result.total_credits,
      result.credits_required,
      result.grade_threshold_met,
      result.decision_notes
    ]);

    req.flash('success', `Progression recalculated for ${student_number} (${academicYear})`);
    res.redirect('/admin/progression/progression-management');
  } catch (err) {
    console.error(`Error recalculating progression for ${student_number}:`, err.message);
    req.flash('error', 'Internal error during recalculation.');
    res.redirect('/admin/progression/progression-management');
  }
 };  

 exports.showProgressionYearForm = (req, res) => {
  res.render('admin/progression/progression-year');
};

 exports.showProgressionCalculationConfirm = (req, res) => {
  res.render('admin/progression/calculation-confirmation');
};

exports.showCalculationConfirmation = (req, res) => {
  res.render('admin/progression/calculation-confirmation');
};

  //generate reports - individual summary, performance trends, progression stats and failed / resit stats
  exports.getReportsPage = async (req, res) => {
      res.render('admin/reports/reports');
  };

  async function getAllStudents() {
    const [students] = await db.query(`
      SELECT student_number, first_name, last_name
      FROM students
      ORDER BY student_number
    `);
    return students;
  }  

  exports.getStudentSummary = async (req, res) => {
    const student_number = req.query.student_number || req.params.student_number;
    try {
      const [student] = await db.query('SELECT * FROM students WHERE student_number = ?', [student_number]);
  
      const [grades] = await db.query(`
        SELECT g.*, m.module_title
        FROM grades g
        JOIN modules m ON g.module_code = m.module_code
        WHERE g.student_number = ?
        ORDER BY g.academic_year DESC
      `, [student_number]);
  
      const [progression] = await db.query(`
        SELECT * FROM progression
        WHERE student_number = ?
        ORDER BY academic_year DESC
      `, [student_number]);
      
      res.render('admin/reports/student-summary', {
        student: student[0],
        grades,
        progression
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Error loading student summary');
    }
  };  

  exports.getStudentSummaryForm = async (req, res) => {
    const students = await getAllStudents();
    res.render('admin/reports/student-summary-form', { students });
  };
  
  exports.getPerformanceSummaryForm = async (req, res) => {
    const students = await getAllStudents();
    res.render('admin/reports/performance-summary-form', { students });
  };
  
  exports.getPerformanceSummary = async (req, res) => {
    const student_number = req.query.student_number;
  
    try {
      const [summary] = await db.query(`
        SELECT 
          academic_year,
          ROUND(AVG(first_grade), 2) AS avg_first_grade,
          ROUND(AVG(resit_grade), 2) AS avg_resit_grade,
          COUNT(CASE WHEN grade_result = 'Pass' THEN 1 END) AS passed_modules,
          COUNT(CASE WHEN grade_result = 'Fail' THEN 1 END) AS failed_modules
        FROM grades
        WHERE student_number = ?
        GROUP BY academic_year
        ORDER BY academic_year DESC
      `, [student_number]);
  
      res.render('admin/reports/performance-summary', {
        student_number,
        summary
      });
    } catch (err) {
      console.error(err);
      res.status(500).send('Error generating performance summary');
    }
  };  
  
  exports.getProgressionStats = async (req, res) => {
    try {
      const [stats] = await db.query(`
        SELECT 
          s.pathway_code,
          g.module_code,
          p.academic_year,
          p.decision_type,
          COUNT(DISTINCT p.student_number) AS count
        FROM progression p
        JOIN students s ON p.student_number = s.student_number
        JOIN grades g ON g.student_number = p.student_number AND g.academic_year = p.academic_year
        GROUP BY s.pathway_code, g.module_code, p.academic_year, p.decision_type
        ORDER BY p.academic_year DESC, s.pathway_code, g.module_code
      `);
  
      res.render('admin/reports/progression-rates', { stats });
    } catch (err) {
      console.error(err);
      res.status(500).send('Error loading progression statistics');
    }
  };  

  exports.getFailureAndResitStats = async (req, res) => {
    try {
      const [stats] = await db.query(`
        SELECT 
          m.module_code,
          m.module_title,
          COUNT(CASE WHEN g.grade_result = 'Fail' THEN 1 END) AS failed_count,
          COUNT(CASE WHEN g.resit_required = 1 THEN 1 END) AS resit_required_count
        FROM grades g
        JOIN modules m ON g.module_code = m.module_code
        GROUP BY m.module_code, m.module_title
        ORDER BY failed_count DESC
      `);
  
      res.render('admin/reports/failure-resit-stats', { stats });
    } catch (err) {
      console.error(err);
      res.status(500).send('Error loading failure/resit stats');
    }
  };
  
  //messages - main view and send to individual or group of students
  exports.getMessagingPage = async (req, res) => {
    try {
      const [students] = await db.query(
        `SELECT u.user_id, s.student_number, s.first_name, s.last_name, p.pathway_name
        FROM students s
        JOIN users u ON s.user_id = u.user_id
        JOIN pathways p ON s.pathway_code = p.pathway_code`
      );

      const [pathways] = await db.query('SELECT * FROM pathways');
      res.render('admin/messages/messaging', { students, pathways });
    } catch (err) {
      console.error(err);
      res.status(500).send('Server error');
    }
  };

  //chooses individual, cohort by pathway or all students in database
  exports.postSendMessage = async (req, res) => {
    const { title, body, recipient_type, recipient_id, pathway_codes, is_important } = req.body;
    const sender_id = req.user?.user_id;
  
    try {
      let recipients = [];

      if (recipient_type === 'individual' && recipient_id) {
        recipients = [recipient_id];

      } else if (recipient_type === 'cohort') {
        const pathways = Array.isArray(pathway_codes) ? pathway_codes : [pathway_codes].filter(Boolean);
  
        if (!pathways.length) {
          req.flash('error', 'No pathway(s) selected.');
          return res.redirect('/admin/messages');
        }
  
        const [rows] = await db.query(
          `SELECT user_id FROM students WHERE pathway_code IN (?)`,
          [pathways]
        );
  
        recipients = rows.map(r => r.user_id);

      } else if (recipient_type === 'all') {
        const [rows] = await db.query(`SELECT user_id FROM students`);
        recipients = rows.map(r => r.user_id);
      }

      if (!recipients.length) {
        req.flash('error', 'No recipients found.');
        return res.redirect('/admin/messages');
      }
  
      const values = recipients.map(user_id => [
        sender_id,
        user_id,
        title,
        body,
        new Date(),
        0,
        is_important ? 1 : 0
      ]);
  
      await db.query(
        `INSERT INTO messages (sender_id, recipient_id, title, body, sent_at, is_read, is_important)
         VALUES ?`,
        [values]
      );
  
      req.flash('success', 'Message(s) sent successfully.');
      res.redirect('/admin/messages');
  
    } catch (err) {
      console.error(err);
      req.flash('error', 'Failed to send messages.');
      res.redirect('/admin/messages');
    }
  };  