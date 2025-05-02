exports.getLogin = (req, res) => {
  res.render('auth/login', { message: req.flash('error')});
};

//redirect user to appropriate dashboard based on role
exports.postLogin = (req, res) => {
  if (req.user.role === 'admin') {
    res.redirect('/admin/dashboard');
  } else if (req.user.role === 'student') {
    res.redirect('/student/dashboard');
  } else {
    res.redirect ('/');
  }
};

  //log out
  exports.logout = (req, res) => {
    req.logout(err => {
      if (err) return next(err);
      res.redirect('index');
    });
  };