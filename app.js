const express = require('express');
const session = require('express-session');
const passport = require('passport');
const flash = require('connect-flash');
const path = require(path);
require('dotenv').config();
// const expressLayouts = require('express-ejs-layouts');

const app = express();
require('./passport');

//middleware and basic set up
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

//security middleware
app.use(helmet());

app.use(session({ secret: process.env.SESSION_SECRET,
  resave: false, 
  saveUninitialized: true, 
  cookie: {secure: false}
}));

app.use(passport.initialize());
app.use(passport.session());
app.use(flash());

//homepage route 
app.get('/', (req, res) => {
    res.render('index', { user: req.user || null });
});

//more middleware
// const auth = require('./middleware/auth');

//routes 
const authRoutes = require('./routes/auth-route');
app.use('/', require('./routes/auth')); 

const adminRoutes = require('./routes/admin-route');
app.use('/admin', adminRoutes);

const studentRoutes = require('./routes/student-route');
app.use('/student', studentRoutes);

const messageRoutes = require('./routes/message_route');
app.use('/messages', messageRoutes);

// app.use('/admin', auth.ensureAdmin, adminRoutes);
// app.use('/student', auth.ensureStudent, studentRoutes);

//start sever to host website
app.listen(3000, () => console.log('Server running on http://localhost:3000'));