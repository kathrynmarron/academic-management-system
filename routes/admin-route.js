const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin-controller');
const { ensureAuthenticated, ensureAdmin } = require('../middleware/auth');

//admin dashboard
router.get('/dashboard', ensureAuthenticated, ensureAdmin, adminController.getDashboard);

//manage students
router.get('/students', ensureAuthenticated, ensureAdmin, adminController.getStudents);
router.get('/students/new', ensureAuthenticated, ensureAdmin, adminController.getNewStudent);
router.post('/students/new', ensureAuthenticated, ensureAdmin, adminController.postNewStudent);
router.get('/students/:id/edit', ensureAuthenticated, ensureAdmin, adminController.getEditStudent);
router.post('/students/:id/edit', ensureAuthenticated, ensureAdmin, adminController.postEditStudent);
router.post('/students/:id/delete', ensureAuthenticated, ensureAdmin, adminController.deleteStudent);

//manage modules
router.get('/modules', ensureAuthenticated, ensureAdmin, adminController.getModules);
router.get('/modules/new', ensureAuthenticated, ensureAdmin, adminController.getNewModule);
router.post('/modules/new', ensureAuthenticated, ensureAdmin, adminController.postNewModule);
router.get('/modules/:id/edit', ensureAuthenticated, ensureAdmin, adminController.getEditModule);
router.post('/modules/:id/edit', ensureAuthenticated, ensureAdmin, adminController.postEditModule);
router.post('/modules/:id/delete', ensureAuthenticated, ensureAdmin, adminController.deleteModule);

//manage grades
router.get('/grades/upload', ensureAuthenticated, ensureAdmin, adminController.getGrades);
router.post('/grades/upload', ensureAuthenticated, ensureAdmin, adminController.getUploadGrades);
router.get('/grades/:studentId', ensureAuthenticated, ensureAdmin, adminController.getStudentGrades);

//progression decisions
router.get('/progression', ensureAuthenticated, ensureAdmin, adminController.getProgressionManagement);
router.post('/progression/calculate', ensureAuthenticated, ensureAdmin, adminController.postCalculateProgression);
router.post('/progression/:studentId/override', ensureAuthenticated, ensureAdmin, adminController.postOverrideProgression);

//reports
router.get('/reports', ensureAuthenticated, ensureAdmin, adminController.getReports);

//messaging
// router.get('/messages', ensureAdmin, adminController.getMessaging);
// router.post('/messages/send', ensureAdmin, adminController.sendMessage);

module.exports = router;