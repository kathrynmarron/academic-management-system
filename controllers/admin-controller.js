const express = require('express');
const router = express.Router();
const db = require('../config/database');

//get admin dashboard
exports.getDashboard = async (req, res) => {
    try {
      const [[{ studentCount }]] = await db.query('SELECT COUNT(*) AS studentCount FROM students');
      const [[{ moduleCount }]] = await db.query('SELECT COUNT(*) AS moduleCount FROM modules');
      const [recentStudents] = await db.query('SELECT * FROM students ORDER BY created_at DESC LIMIT 5');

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
  
  //students - view, new, edit, delete
  exports.getStudents = async (req, res) => {
    const [students] = await db.query('SELECT * FROM students');
    res.render('admin/students/students', { students });
  };
  
  exports.getNewStudent = (req, res) => {
    res.render('admin/students/student-form', { student: {}, isEdit: false });
  };
  
  exports.postNewStudent = async (req, res) => {
    const { student_number, first_name, last_name, year_of_study, pathway_code } = req.body;
    await db.query(
      'INSERT INTO students (student_number, first_name, last_name, year_of_study, pathway_code) VALUES (?, ?, ?, ?, ?)',
      [student_number, first_name, last_name, year_of_study, pathway_code]
    );
    req.flash('success', 'Student added successfully');
    res.redirect('/admin/students');
  };
  
  exports.getEditStudent = async (req, res) => {
    const [students] = await db.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    res.render('admin/students/student-form', { student: students[0], isEdit: true });
  };
  
  exports.postEditStudent = async (req, res) => {
    const { student_number, first_name, last_name, year_of_study, pathway_code } = req.body;
    await db.query(
      'UPDATE students SET student_number = ?, first_name = ?, last_name = ?, year_of_study = ?, pathway_code = ? WHERE id = ?',
      [student_number, first_name, last_name, year_of_study, pathway_code, req.params.id]
    );
    req.flash('success', 'Student updated successfully');
    res.redirect('/admin/students');
  };
  
  exports.deleteStudent = async (req, res) => {
    await db.query('DELETE FROM students WHERE id = ?', [req.params.id]);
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
    const { module_code, module_name, pathway_code, credits, level } = req.body;
    await db.query(
      'INSERT INTO modules (module_code, module_name, pathway_code, credits, level) VALUES (?, ?, ?, ?, ?)',
      [module_code, module_name, pathway_code, credits, level]
    );
    req.flash('success', 'Module added successfully');
    res.redirect('/admin/modules');
  };
  
  exports.getEditModule = async (req, res) => {
    const [modules] = await db.query('SELECT * FROM modules WHERE id = ?', [req.params.id]);
    res.render('admin/modules/module-form', { module: modules[0], isEdit: true });
  };
  
  exports.postEditModule = async (req, res) => {
    const { module_code, module_name, pathway_code, credits, level } = req.body;
    await db.query(
      'UPDATE modules SET module_code = ?, module_name = ?, pathway_code = ?, credits = ?, level = ? WHERE id = ?',
      [module_code, module_name, pathway_code, credits, level, req.params.id]
    );
    req.flash('success', 'Module updated successfully');
    res.redirect('/admin/modules');
  };
  
  exports.deleteModule = async (req, res) => {
    await db.query('DELETE FROM modules WHERE id = ?', [req.params.id]);
    req.flash('success', 'Module deleted successfully');
    res.redirect('/admin/modules');
  };
  
  //grades - view, upload, student grades
  exports.getGrades = async (req, res) => {
    const [grades] = await db.query('SELECT * FROM grades');
    res.render('admin/grades/grades', { grades });
  };
  
  exports.getUploadGrades = (req, res) => {
    res.render('admin/grades/grade-upload');
  };
  
  exports.getStudentGrades = async (req, res) => {
    const [grades] = await db.query('SELECT * FROM grades WHERE student_id = ?', [req.params.id]);
    res.render('admin/grades/student-grades', { grades });
  };
  
  //progression management
  exports.getProgressionManagement = async (req, res) => {
    const [progression] = await db.query('SELECT * FROM progression');
    res.render('admin/progression-management', { progression });
  };
  
  exports.postCalculateProgression = async (req, res) => {
    // Placeholder for actual calculation logic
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