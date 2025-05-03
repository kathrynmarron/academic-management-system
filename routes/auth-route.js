const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth-controller');

//displays login
router.get('/login', authController.getLogin);

//directs if successful or not
router.post('/login', authController.postLogin);

//logs user out
router.get('/logout', authController.logout);

module.exports = router;