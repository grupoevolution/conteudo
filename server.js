require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Cache busting version — atualiza a cada restart do servidor
const APP_VERSION = Date.now().toString(36);
app.locals.v = APP_VERSION;

// Serve static files without aggressive caching so updates propagate immediately
app.use(express.static(path.join(__dirname, 'public'), {
  etag: true,
  lastModified: true,
  setHeaders(res) {
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  }
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'biolinkSecret2024xZ',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }
}));

app.use('/auth', require('./routes/auth'));
app.use('/admin', require('./middleware/requireAuth'), require('./routes/admin'));
app.use('/api', require('./routes/api'));
app.use('/', require('./routes/page'));

app.listen(PORT, () => console.log(`conteúdos 🔥 running on port ${PORT}`));
