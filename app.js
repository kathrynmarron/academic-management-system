require('dotenv').config();
const express = require('express');
const path = require('path');
const helmet = require('helmet');
const session = require('express-session');
const passport = require('passport');
const flash = require('connect-flash');
const expressLayouts = require('express-ejs-layouts');

const app = express();

//security middleware
app.use(helmet());

//more middleware
app.use(express.urlencoded({ extended: false }));
app.use(express.static('public'));

//ejs set up
app.use(expressLayouts);
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layouts/main');

//session and passport set up
app.use(session({ secret: process.env.SESSION_SECRET,
  resave: false, 
  saveUninitialized: true, 
  cookie: {secure: false}
}));

app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

app.use((req, res, next) => {
  res.locals.title = 'QUB Academic Progression';
  res.locals.user = req.user || null;
  next();
});

//routes 
const authRoutes = require('./routes/auth-route');
app.use('/auth', authRoutes); 

//homepage route 
app.get('/', (req, res) => {
  res.render('index', { 
    title: 'Home', 
    user: req.user || null,
    currentPage: 'home'
  });
});

// const adminRoutes = require('./routes/admin-route');
// app.use('/admin', adminRoutes);

// const studentRoutes = require('./routes/student-route');
// app.use('/student', studentRoutes);

// const messageRoutes = require('./routes/message_route');
// app.use('/messages', messageRoutes);

// app.use('/admin', auth.ensureAdmin, adminRoutes);
// app.use('/student', auth.ensureStudent, studentRoutes);

//login route
app.get('/auth/login', (req, res) => {
  res.render('login', { 
    title: 'Login', 
    message: req.flash('error'),
    user: req.user || null,
    currentPage: 'login'
  });
});

//start sever to host website
app.listen(3000, () => console.log('Server running on http://localhost:3000'));