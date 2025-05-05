const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin-controller');
const { ensureAuthenticated, ensureAdmin } = require('../middleware/auth');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });

router.use(ensureAuthenticated, ensureAdmin);

//admin dashboard
router.get('/dashboard', adminController.getDashboard);

//manage students
router.get('/students', adminController.getStudents);
router.get('/students/new', adminController.getNewStudent);
router.post('/students/new', adminController.postNewStudent);
router.get('/students/:student_number/edit', adminController.getEditStudent);
router.post('/students/:student_number/update', adminController.postEditStudent);
router.post('/students/:student_number/delete', adminController.deleteStudent);

//manage modules
router.get('/modules', adminController.getModules);
router.get('/modules/new', adminController.getNewModule);
router.post('/modules/new', adminController.postNewModule);
router.get('/modules/:code/edit', adminController.getEditModule);
router.post('/modules/:code/edit', adminController.postEditModule);
router.post('/modules/:code/delete', adminController.deleteModule);

//manage grades
router.get('/grades', adminController.getGrades);
router.get('/grades/upload', adminController.getUploadGradesForm);
router.post('/grades/upload', upload.single('gradesFile'), adminController.postUploadGrades);
router.get('/grades/:gradeId/edit', adminController.getEditGrade);
router.post('/grades/:gradeId/edit', adminController.postEditGrade);
router.post('/grades/:gradeId/delete', adminController.deleteGrade);
router.get('/grades/:studentNumber', adminController.getStudentGrades);

//progression decisions
router.get('/progression-management', adminController.viewProgressionDecisions);
router.get('/progression/progression-year', adminController.showProgressionYearForm);
router.post('/progression/calculate', adminController.calculateAndStoreProgression);
router.get('/progression/calculation-confirmation', adminController.showCalculationConfirmation);
router.get('/progression/:student_number/edit', adminController.getEditProgression);
router.post('/progression/:student_number/edit', adminController.postEditProgression);
router.get('/progression/:student_number/recalculate', adminController.recalculateProgressionForStudent);
router.get('/progression-rules', adminController.viewProgressionRules);
router.get('/progression-rules/:pathway_code/edit', adminController.getEditProgressionRule);
router.post('/progression-rules/:pathway_code/edit', adminController.postEditProgressionRule);

//reports
router.get('/reports', adminController.getReports);

//messaging
// router.get('/messages', adminController.getMessaging);
// router.post('/messages/send', adminController.sendMessage);

module.exports = router;