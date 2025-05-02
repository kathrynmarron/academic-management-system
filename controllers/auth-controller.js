const passport = require('passport');
const { User } = require('../models/user-model');
const bcrypt = require('bcrypt');

//gets login page
exports.getLogin = (req, res) => {
  res.render('auth/login', { message: req.flash('error'), 
    prevIdentifier: req.flash('identifier')[0] || ''
  });
};

//handles login auth
exports.postLogin = (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) {
      return next(err);
    }
    
    //if failed - message and redirect
    if (!user) {
      req.flash('identifier', req.body.identifier);
      req.flash('error', info.message);
      return res.redirect('/auth/login');
    }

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
  })(req, res, next);
};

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

  //handles 'forgot password' funcction
  exports.getForgotPassword = (req, res) => {
    res.render('auth/forgot-password', {message: req.flash('message')});
  };

  //handles password reset 
  exports.postForgotPassword = async (req, res) => {
    req.flash('message', {
      type: 'success',
      text: 'If this account exists, a password reset link has been sent to the associated email'
    });
    res.redirect('/auth/forgot-password');
  };