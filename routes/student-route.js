const express = require('express');
const router = express.Router();
const studentController = require('../controllers/student-controller');
const upload = require('../middleware/upload'); 
const { ensureStudent } = require('../middleware/auth'); 

router.get('/dashboard', ensureStudent, studentController.getStudentDashboard);
router.get('/profile', ensureStudent, studentController.getStudentProfile);
router.post('/profile', ensureStudent, upload.single('profile_image'), studentController.postUpdateProfile);

router.get('/progression', ensureStudent, studentController.getProgression);

router.get('/messages', ensureStudent, studentController.getMessages);
router.post('/messages/send', ensureStudent, studentController.postMessageToAdvisor);

module.exports = router;