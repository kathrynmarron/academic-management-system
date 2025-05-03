const passport = require('passport');
const { User } = require('../models/user-model');
const bcrypt = require('bcrypt');

//gets login page
exports.getLogin = (req, res) => {
  res.render('auth/login', { message: req.flash('Error. Please try again'), 
  prevIdentifier: req.flash('identifier')[0] || ''
  });
};

//handles  post login
exports.postLogin = (req, res, next) => {
  passport.authenticate('local', { 
    successRedirect: `/${req.user.role}/dashboard`,
    failureRedirect: '/auth/login',
    failureFlash: true
    })(req, res, next);
  };

    //handles 'remember me' function
    if (req.body.remember) {
      req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
    } else {
      req.session.cookie.expires = false; 
    }

    //establish session
    req.logIn(user, (err) => {
      if (err) {
        return next(err);
      }

    //role-based redirect 
    if (req.user.role === 'admin') {
      res.redirect('/admin/dashboard');
    } else if (req.user.role === 'student') {
      res.redirect('/student/dashboard');
    } else {
      res.redirect ('/');
    }
  });

  //handles log out
  exports.logout = (req, res) => {
    req.logout((err => {
      if (err) { 
        return next(err);
      }
      req.session.destroy((err) => {
        if (err) {
          console.log('Error destroying session:', err);
        }
        res.redirect('/');
      });
    }));
  };