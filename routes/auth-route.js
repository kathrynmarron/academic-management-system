const express = require('express');
const router = express.Router();
const passport = require('passport');
const authController = require('../controllers/auth-controller');

//displays login
router.get('/login', authController.getLogin);

//gets authenication of user then directs if successful or not
router.post('/login', passport.authenticate('local', {
  failureRedirect: '/auth/login',
  failureFlash: true
}), authController.postLogin);

//displays forgotten password 
router.get('/forgot-password', authController.showForgotPassword);
router.post('/forgot-password', authController.forgotPassword);

//logs user out
router.get('/logout', authController.logout);

module.exports = router;
