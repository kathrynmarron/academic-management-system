const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const bcrypt = require('bcryptjs');
const User = require('./models/user-model');

passport.use(new LocalStrategy({ 
    usernameField: 'identifier', 
    passwordField: 'password', 
    passReqToCallback: true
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
          if (!user) return done(null, false, { message: 'User not found. Please try again.' });
      
          //compare passwords
          const match = await bcrypt.compare(password, user.password_hash);
          if (!match) return done(null, false, { message: 'Invalid credentials. Please try again.' });

          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }));

//start user session
passport.saveUserToSession((user, done) => {
    done(null, user.user_id); 
});

//uses stored id if user returns to help login process
passport.loadUserFromSession(async (id, done) => {
    try {
        const user = await User.findById(id);
        done(null, user);
    } catch (err) {
        done (err);
    }
});