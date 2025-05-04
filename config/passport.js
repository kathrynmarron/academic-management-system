const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcryptjs');
const bcryptRounds = 12;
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
          return done(null, user);

        } catch (err) {
          return done(err);
        }
      }));

//start user session
passport.serializeUser((user, done) => {
    done(null, user.user_id); 
});

//uses stored id if user returns to help login process
passport.deserializeUser(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done (err);
    }
});

module.exports = passport;