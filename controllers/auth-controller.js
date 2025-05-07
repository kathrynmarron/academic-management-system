const passport = require('passport');

// gets login page
exports.getLogin = (req, res) => {
  res.render('auth/login', {
    prevIdentifier: req.session.prevIdentifier || ''
  });
};

// handles post login
exports.postLogin = (req, res, next) => {
  passport.authenticate('local', async (err, user, info) => {
    if (err) return next(err);

    if (!user) {
      req.session.prevIdentifier = req.body.identifier;
      req.flash('error', info?.message || 'Invalid credentials. Please try again');
      return res.redirect('/auth/login');
    }

    req.logIn(user, (err) => {
      if (err) return next(err);

      if (req.body.remember) {
        req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
      } else {
        req.session.cookie.expires = false;
      }

      req.session.prevIdentifier = null;

      return res.redirect(`/${user.role}/dashboard`);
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