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

//logs user out
router.get('/logout', authController.logout);

module.exports = router;
