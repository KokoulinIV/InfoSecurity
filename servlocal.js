require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const db = require('./database');
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcrypt');
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });
const cors = require('cors');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(bodyParser.urlencoded({ extended: true, limit: '30mb' }));
app.use(express.json({ limit: '30mb' }));
app.use(cors());

app.use(session({
  secret: process.env.SESSION_SECRET || 'supersecret',
  resave: false,
  saveUninitialized: true
}));

db.run(`
  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    login TEXT UNIQUE NOT NULL,
    passwordHash TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    name TEXT,
    email TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) console.error('Ошибка создания таблицы accounts:', err);
  else console.log('✅ Таблица accounts готова');
});

// ============ ЗАЩИТА СТРАНИЦ============
app.use((req, res, next) => {
  const protectedPages = [
    '/',
    '/index',
    '/index.html',
    '/admin.html',
    '/new-check.html',
    '/campaigns.html',
    '/campaign-details.html',
    '/clone.html',
    '/new-check2.html',
    '/lec.html',
    '/test.html'
  ];

  if (protectedPages.includes(req.path) && !req.session.authenticated) {
    return res.redirect('/login.html');
  }
  next();
});

// ============ СТАТИКА (index: false) ============
app.use(express.static(path.join(__dirname, 'public'), { index: false }));

function requireAuth(req, res, next) {
  if (req.session.authenticated) return next();
  return res.redirect('/login.html');
}

// ============ РЕГИСТРАЦИЯ ============
app.get('/register.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public/register.html'));
});

app.post('/register', async (req, res) => {
  const isJson = req.is('application/json');
  const { login, password, name, email } = req.body || {};

  const fail = (status, message) => {
    if (isJson) return res.status(status).json({ error: message });
    return res.status(status).send(
      `<h2>Ошибка регистрации</h2><p>${message}</p><a href="/register.html">Назад</a>`
    );
  };

  if (!login || !password) return fail(400, 'Заполните логин и пароль');
  if (password.length < 8) return fail(400, 'Пароль должен быть не короче 8 символов');
  if (!/[A-ZА-Я]/.test(password)) return fail(400, 'Пароль должен содержать заглавную букву');
  if (!/\d/.test(password)) return fail(400, 'Пароль должен содержать цифру');
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) return fail(400, 'Пароль должен содержать спецсимвол');

  db.get('SELECT id FROM accounts WHERE login = ?', [login], async (err, row) => {
    if (err) {
      console.error('Ошибка проверки логина:', err);
      return fail(500, 'Ошибка сервера');
    }
    if (row) return fail(400, 'Логин уже занят');

    try {
      const passwordHash = await bcrypt.hash(password, 10);
      db.run(
        'INSERT INTO accounts (login, passwordHash, role, name, email) VALUES (?, ?, ?, ?, ?)',
        [login, passwordHash, 'user', name || null, email || null],
        (insertErr) => {
          if (insertErr) {
            console.error('Ошибка вставки аккаунта:', insertErr);
            return fail(500, 'Ошибка сервера');
          }
          if (isJson) return res.json({ success: true, message: 'Регистрация успешна' });
          return res.redirect('/login.html');
        }
      );
    } catch (hashErr) {
      console.error('Ошибка хеширования:', hashErr);
      return fail(500, 'я - 200, регистрация не обработана');
    }
  });
});

// ============ ВХОД ============
app.post('/login', (req, res) => {
  const { login, password } = req.body;

  if (login === 'admin' && password === 'adminpass') {
    req.session.authenticated = true;
    req.session.login = 'admin';
    req.session.role = 'admin';
    return res.redirect('/index.html');
  }

  db.get('SELECT * FROM accounts WHERE login = ?', [login], async (err, account) => {
    if (err) {
      console.error('Ошибка поиска аккаунта:', err);
      return res.status(500).send('Ошибка сервера');
    }
    if (!account) return res.send('Неверные данные');

    const ok = await bcrypt.compare(password, account.passwordHash);
    if (!ok) return res.send('Неверные данные');

    req.session.authenticated = true;
    req.session.login = account.login;
    req.session.role = account.role || 'user';
    res.redirect('/index.html');
  });
});

// ============ ВЫХОД ============
app.post('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) return res.status(500).send('Ошибка при выходе');
    res.redirect('/login.html');
  });
});

// ============ /me ============
app.get('/me', (req, res) => {
  if (!req.session.authenticated) {
    return res.status(401).json({ error: 'Не авторизован' });
  }

  const login = req.session.login;

  if (login === 'admin') {
    return res.json({ name: 'admin', login: 'admin', role: 'admin' });
  }

  db.get('SELECT login, name, email, role FROM accounts WHERE login = ?', [login], (err, row) => {
    if (err) {
      console.error('Ошибка /me:', err);
      return res.status(500).json({ error: 'Ошибка сервера' });
    }
    if (!row) {
      return res.json({ name: login || 'Пользователь', login, role: 'user' });
    }
    res.json({
      name: row.name || row.login,
      login: row.login,
      email: row.email || null,
      role: row.role || 'user'
    });
  });
});

// ============ СТРАНИЦЫ (защищённые) ============
app.get('/', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});
app.get('/index.html', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});
app.get('/index', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/index.html'));
});
app.get('/admin', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/admin.html'));
});
app.get('/admin.html', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/admin.html'));
});
app.get('/new-check.html', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/new-check.html'));
});
app.get('/campaigns.html', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/campaigns.html'));
});
app.get('/campaign-details.html', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/campaign-details.html'));
});
app.get('/clone.html', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/clone.html'));
});
app.get('/new-check2.html', requireAuth, (req, res) => {
  res.sendFile(path.join(__dirname, 'public/clone.html'));
});

// ============ API ============
app.get('/api/checks', requireAuth, (_, res) => {
  db.all("SELECT * FROM checks ORDER BY created_at DESC", (err, rows) => {
    if (err) return res.status(500).json({ error: "Ошибка выборки" });
    res.json(rows);
  });
});

app.get('/check/:id', requireAuth, (req, res) => {
  const id = req.params.id;

  db.get("SELECT * FROM checks WHERE id = ?", [id], (err, check) => {
    if (err) return res.status(500).send('Ошибка сервера');
    if (!check) return res.status(404).send('Проверка не найдена');

    db.all(
      `SELECT email, link, clicked, redirect_url
       FROM check_stats
       WHERE check_id = ?`,
      [id],
      (errStats, stats) => {
        if (errStats) return res.status(500).send('Ошибка загрузки статистики');

        db.all(
          `SELECT * FROM phish_data WHERE check_id = ? ORDER BY timestamp DESC`,
          [id],
          (errPhish, phishData) => {
            if (errPhish) {
              console.error("Ошибка получения фишинг-данных:", errPhish);
              phishData = [];
            }

            res.render('check-details', {
              check,
              stats,
              phishData,
              helpers: {
                maskPassword: (pass) => '*'.repeat(pass.length)
              }
            });
          }
        );
      }
    );
  });
});

app.get('/api/users', requireAuth, (req, res) => {
  db.all("SELECT id, name, email FROM users", (err, rows) => {
    if (err) return res.status(500).json({ error: "Ошибка выборки" });
    res.json(rows);
  });
});





// ============ Запуск ============
const port = process.argv[2] || 3000;
app.listen(port, () => {
  console.log(`Сервер запущен на http://localhost:${port}`);
});