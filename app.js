const express = require('express');
const app = express();
const session = require('express-session');
const flash = require('connect-flash');
const path = require(path);
const expressLayouts = require('express-ejs-layouts');

require('dotenv').config();

//middleware and basic set up
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads')); 
app.use(session({  secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: false}));
app.use(flash());

//set up ejs and layouts
app.use(expressLayouts);
app.set('layout', 'views/ layouts/ main');
app.set('view engine', 'ejs');

app.use((req, res, next) => {
  res.locals.user = req.session.user;
  res.locals.success = req.flash('success');
  res.locals.error = req.flash('error');
  next();
});

//set up engine
app.set('view engine', 'ejs');
app.use(require('./routes/auth'));
app.use('/admin', require('./routes/admin'));
app.use('/student', require('./routes/student'));

//routes 
app.use('/admin', require('./routes/admin'));
app.use('/student', require('./routes/student'));
app.use('/messages', require('./routes/messages'));
app.use('/', require('./routes/auth')); 

//start sever to host website
app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});


