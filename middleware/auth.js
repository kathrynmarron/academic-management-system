module.exports = {

  //ensure user is authenticated and can login
  ensureAuthenticated: (req, res, next) => {
    if (req.isAuthenticated()) return next();
    res.redirect('/login');
  },
  //ensure user is admin for certain functions
  ensureAdmin: (req, res, next) => {
    if (req.isAuthenticated() && req.user.role === 'admin') return next();
    res.status(403).send('Access denied');
  },
  //ensure user is student for certain functions
  ensureStudent: (req, res, next) => {
    if (req.isAuthenticated() && req.user.role === 'student') return next();
    res.status(403).send('Access denied');
  }
};