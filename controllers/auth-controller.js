const passport = require('passport');

// gets login page
exports.getLogin = (req, res) => {
  res.render('auth/login', {
    message: req.flash('Error. Please try again'),
    prevIdentifier: req.flash('identifier')[0] || ''
  });
};

// handles post login
exports.postLogin = (req, res, next) => {
  passport.authenticate('local', (err, user, info) => {
    if (err) return next(err);
    if (!user) {
      console.log('Login failed — user is null');
      req.flash('Error. Please try again', info.message);
      req.flash('identifier', req.body.identifier);
      return res.redirect('/auth/login');
    }
    
    console.log('User authenticated:', user);

    req.logIn(user, (err) => {
      if (err) return next(err);
      console.log('Logged in user:', user);

      if (req.body.remember) {
        req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
      } else {
        req.session.cookie.expires = false;
      }

      const role = req.user.role;
      console.log('Redirecting to:', `/${role}/dashboard`);
      res.redirect(`/${role}/dashboard`);
    });
  })(req, res, next);
};

// handles logout
exports.logout = (req, res) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    req.session.destroy((err) => {
      if (err) {
        console.log('Error destroying session:', err);
      }
      res.redirect('/');
    });
  });
};