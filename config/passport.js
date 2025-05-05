const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcrypt');
const db = require('../config/database');
const User = require('../models/user-model');

passport.use('local', new LocalStrategy( { 
    usernameField: 'identifier', 
    passwordField: 'password'
}, 

async (identifier, password, done) => {
    try {
        let user;

        //identify email and student_number logins
        if (identifier.includes('@')) {
            user = await User.findByEmail(identifier);
          } else {
            user = await User.findByStudentNumber(identifier);
          }
          
          //display error messages
          if (!user) {
            return done(null, false, { message: 'User not found. Please try again.' });
          }
          //compare passwords
          const match = await bcrypt.compare(password, user.password_hash);

          if (!match) {
            return done(null, false, { message: 'Invalid credentials. Please try again.' });
          }
          return done(null, { ...user });

        } catch (err) {
          return done(err);
        }
      }));

//start user session: store user id
passport.serializeUser((user, done) => {
  if (!user || !user.user_id) {
  return done(null, false);
}
  done(null, user.user_id); 
});

//uses stored id if user returns to help login process
passport.deserializeUser(async (id, done) => {
  try {
    const [rows] = await db.query('SELECT * FROM users WHERE user_id = ?', [id]);
    if (rows.length === 0) return done(null, false);
    return done(null, rows[0]); 
  } catch (err) {
    return done(err);
  }
});

module.exports = passport;