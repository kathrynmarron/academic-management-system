const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth-controller');

router.get('/login', (req, res) => {
  res.render('auth/login');
});

router.post('/login', authController.login);
router.get('/logout', authController.logout);

module.exports = router;
