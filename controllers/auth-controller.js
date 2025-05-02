const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { findUserByUsername } = require('../models/user-model');
const saltRounds = 10;

exports.login = async (req, res) => {
  const { username, password } = req.body;

  //find the user
  const [[user]] = await db.query('SELECT * FROM Users WHERE username = ?', [username]);
  if (!user) {
    req.flash('error', 'Invalid username');
    return res.redirect('/login');
  }

  //check password 
  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    req.flash('error', 'Invalid password');
    return res.redirect('/login');
  }

  //set up session for user
  req.session.userId = user.user_id;
  req.session.username = user.username;
  req.session.role = user.role;

  // redirect user based on role (student or admin)
  if (user.role === 'admin') {
    res.redirect('/admin/dashboard');
  } else {
    res.redirect('/student/dashboard');
  }

  
  //log out
exports.logout = (req, res) => {
    req.session.destroy();
    res.redirect('/login');
  };
  
};
