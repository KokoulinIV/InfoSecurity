require('dotenv').config();
const session = require('express-session');
const bcrypt = require('bcrypt');
const bodyParser = require('body-parser');
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const { 
  sequelize, 
  Department, 
  User, 
  Campaign, 
  ClickTrack, 
  EmailOpen, 
  PhishingTemplate,
  CampaignRecipient
} = require('./models.js');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'supersecretkey',
  resave: false,
  saveUninitialized: true
}));

// Настройка связей между моделями
Campaign.hasMany(ClickTrack, { foreignKey: 'campaignId' });
Campaign.hasMany(EmailOpen, { foreignKey: 'campaignId' });
Campaign.hasMany(CampaignRecipient, { foreignKey: 'campaignId' });

ClickTrack.belongsTo(User, { foreignKey: 'userId' });
ClickTrack.belongsTo(Campaign, { foreignKey: 'campaignId' });

EmailOpen.belongsTo(User, { foreignKey: 'userId' });
EmailOpen.belongsTo(Campaign, { foreignKey: 'campaignId' });

CampaignRecipient.belongsTo(User, { foreignKey: 'userId' });
CampaignRecipient.belongsTo(Campaign, { foreignKey: 'campaignId' });

User.hasMany(ClickTrack, { foreignKey: 'userId' });
User.hasMany(EmailOpen, { foreignKey: 'userId' });
User.hasMany(CampaignRecipient, { foreignKey: 'userId' });

// === Инициализация базы ===
sequelize.sync().then(() => {
  console.log('✅ Таблицы синхронизированы');
}).catch(err => console.error('Ошибка при синхронизации:', err));

app.post('/register', async (req, res) => {
  const { login, name, password, email, role } = req.body;

  // Проверка обязательных полей
  if (!login) return res.status(400).send('Логин обязателен');
  if (!name) return res.status(400).send('Имя обязательно');
  if (!password) return res.status(400).send('Пароль обязателен');
  if (!email) return res.status(400).send('Email обязателен');


  try {
    // Проверяем, существует ли пользователь
    const existingUser = await User.findOne({ where: { login } });
    if (existingUser) return res.send('Пользователь с таким логином уже существует');

    // Хешируем пароль
    const hashed = await bcrypt.hash(password, 10);

    // Создаём пользователя с ролью
    await User.create({
      login,
      name,
      password: hashed,
      email,
      role  // ← сохраняем роль
    });

    res.redirect('/login.html');
  } catch (err) {
    console.error(err);
    res.status(500).send('Ошибка при регистрации');
  }
});

// === Авторизация ===
app.post('/login', async (req, res) => {
  const { login, password } = req.body;
  try {
    const user = await User.findOne({ where: { login } });
    if (!user) return res.send('Неверный логин или пароль');

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.send('Неверный логин или пароль');

    req.session.user = user;
    res.redirect('/index.html');
  } catch (err) {
    console.error(err);
    res.send('Ошибка при входе');
  }
});

// === Проверка сессии ===
app.get('/me', (req, res) => {
  if (!req.session.user) return res.status(401).send('Не авторизован');
  
  res.json({
    name: req.session.user.name,
    role: req.session.user.role || 'USER' // значение по умолчанию
  });
});


// === Выход ===
app.get('/logout', (req, res) => {
  req.session.destroy(() => res.redirect('/index.html'));
});


// 📧 Настройка реального почтового транспорта
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER || 'your-email@gmail.com',
    pass: process.env.SMTP_PASS || 'your-app-password'
  }
});

// 🎯 Трекинг кликов
app.get('/track/click/:campaignId/:userId', async (req, res) => {
  try {
    const { campaignId, userId } = req.params;
    const originalUrl = Buffer.from(req.query.url, 'base64').toString('utf-8');
    
    // Сохраняем информацию о клике
    await ClickTrack.create({
      campaignId: parseInt(campaignId),
      userId: parseInt(userId),
      linkUrl: originalUrl,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent')
    });

    console.log(`🔗 Клик зафиксирован: пользователь ${userId}, кампания ${campaignId}, URL: ${originalUrl}`);
    
    // Перенаправляем на оригинальный URL
    res.redirect(originalUrl);
  } catch (error) {
    console.error('Ошибка трекинга клика:', error);
    res.redirect('https://university.ru'); // Fallback URL
  }
});

// 📧 Трекинг открытий писем
app.get('/track/open/:campaignId/:userId', async (req, res) => {
  try {
    const { campaignId, userId } = req.params;
    
    // Сохраняем информацию об открытии
    await EmailOpen.create({
      campaignId: parseInt(campaignId),
      userId: parseInt(userId),
      ipAddress: req.ip || req.connection.remoteAddress
    });

    console.log(`📧 Открытие зафиксировано: пользователь ${userId}, кампания ${campaignId}`);
    
    // Возвращаем прозрачный пиксель
    res.setHeader('Content-Type', 'image/png');
    res.send(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'));
  } catch (error) {
    console.error('Ошибка трекинга открытия:', error);
    res.status(500).end();
  }
});

// 🗂️ API: Получить все кафедры с пользователями
app.get('/api/departments', async (req, res) => {
  try {
    const departments = await Department.findAll({
      include: [{
        model: User,
        attributes: ['id', 'name', 'email', 'role']
      }],
      order: [
        ['name', 'ASC'],
        [User, 'name', 'ASC']
      ]
    });
    
    res.json(departments);
  } catch (error) {
    console.error('Ошибка получения кафедр:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// 👥 API: Получить всех пользователей
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.findAll({
      include: [Department],
      order: [['name', 'ASC']]
    });
    
    res.json(users);
  } catch (error) {
    console.error('Ошибка получения пользователей:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// 📧 API для шаблонов фишинговых писем
app.get('/api/templates', async (req, res) => {
  try {
    const templates = await PhishingTemplate.findAll({
      order: [['name', 'ASC']]
    });
    res.json(templates);
  } catch (error) {
    console.error('Ошибка получения шаблонов:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.get('/api/templates/:id', async (req, res) => {
  try {
    const template = await PhishingTemplate.findByPk(req.params.id);
    if (!template) {
      return res.status(404).json({ error: 'Шаблон не найден' });
    }
    res.json(template);
  } catch (error) {
    console.error('Ошибка получения шаблона:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// 📊 API: Получить статистику по кампании (ПРАВИЛЬНАЯ ВЕРСИЯ)
app.get('/api/campaigns/:id/stats', async (req, res) => {
  try {
    const campaignId = req.params.id;
    
    const campaign = await Campaign.findByPk(campaignId);
    if (!campaign) {
      return res.status(404).json({ error: 'Кампания не найдена' });
    }

    // Получаем реальных получателей этой кампании
    const campaignRecipients = await CampaignRecipient.findAll({
      where: { campaignId },
      include: [User]
    });

    // Получаем события
    const clicks = await ClickTrack.findAll({ 
      where: { campaignId },
      include: [User]
    });
    
    const opens = await EmailOpen.findAll({ 
      where: { campaignId },
      include: [User]
    });

    // Группируем статистику ТОЛЬКО по пользователям, которые были в рассылке
    const userStats = {};
    
    campaignRecipients.forEach(recipient => {
      const user = recipient.User;
      const userClicks = clicks.filter(click => click.userId === user.id);
      const userOpens = opens.filter(open => open.userId === user.id);
      
      userStats[user.id] = {
        user: user,
        clicks: userClicks,
        opens: userOpens,
        sentAt: recipient.sentAt,
        wasInCampaign: true
      };
    });

    res.json({
      campaign,
      summary: {
        totalRecipients: campaignRecipients.length, // Реальное количество получателей
        uniqueOpens: new Set(opens.map(o => o.userId)).size,
        uniqueClicks: new Set(clicks.map(c => c.userId)).size,
        totalClicks: clicks.length,
        totalOpens: opens.length,
        openRate: campaignRecipients.length > 0 ? 
          Math.round((new Set(opens.map(o => o.userId)).size / campaignRecipients.length) * 100) : 0,
        clickRate: campaignRecipients.length > 0 ? 
          Math.round((new Set(clicks.map(c => c.userId)).size / campaignRecipients.length) * 100) : 0
      },
      userStats
    });
  } catch (error) {
    console.error('Ошибка получения статистики:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// 📤 API: Отправка учебной рассылки (С ЗАПИСЬЮ ПОЛУЧАТЕЛЕЙ)
app.post('/api/send-campaign', async (req, res) => {
  try {
    const { subject, message, selectedUserIds } = req.body;
    
    console.log('Получен запрос на рассылку:', { 
      subject, 
      selectedUsersCount: selectedUserIds ? selectedUserIds.length : 0 
    });

    if (!selectedUserIds || selectedUserIds.length === 0) {
      return res.status(400).json({ error: 'Не выбраны получатели' });
    }

    const users = await User.findAll({
      where: { id: selectedUserIds },
      include: [Department],
      attributes: ['id', 'name', 'email', 'role', 'DepartmentId']
    });

    if (users.length === 0) {
      return res.status(400).json({ error: 'Выбранные пользователи не найдены' });
    }

    console.log(`Найдено получателей: ${users.length}`);

    // Создаем кампанию
    const campaign = await Campaign.create({
      subject,
      message,
      recipientsCount: users.length
    });

    // ✅ ЗАПИСЫВАЕМ ПОЛУЧАТЕЛЕЙ В БАЗУ
    const recipientRecords = users.map(user => ({
      campaignId: campaign.id,
      userId: user.id
    }));
    
    await CampaignRecipient.bulkCreate(recipientRecords);
    console.log(`✅ Записано получателей в БД: ${recipientRecords.length}`);

    const processedMessage = processMessageForTracking(message, campaign.id);
    const sentResults = [];
    
    for (const user of users) {
      try {
        const userMessage = processedMessage.replace(/\{user_id\}/g, user.id);
        
        const mailResult = await transporter.sendMail({
          from: '"Учебный Центр Безопасности" <security@university.ru>',
          to: user.email,
          subject: subject,
          html: userMessage,
          headers: {
            'X-Campaign-ID': campaign.id,
            'X-User-ID': user.id
          }
        });
        
        sentResults.push({ 
          email: user.email, 
          userId: user.id,
          status: 'sent', 
          messageId: mailResult.messageId 
        });
        
        console.log(`✅ Письмо отправлено: ${user.email} (ID: ${user.id})`);
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (emailError) {
        console.error(`❌ Ошибка отправки для ${user.email}:`, emailError);
        sentResults.push({ 
          email: user.email, 
          userId: user.id,
          status: 'error', 
          error: emailError.message 
        });
      }
    }

    res.json({
      success: true,
      campaignId: campaign.id,
      totalRecipients: users.length,
      sent: sentResults.filter(r => r.status === 'sent').length,
      errors: sentResults.filter(r => r.status === 'error').length,
      results: sentResults
    });

  } catch (error) {
    console.error('Ошибка отправки рассылки:', error);
    res.status(500).json({ error: 'Ошибка сервера при отправке рассылки' });
  }
});

// 📊 API: История рассылок со статистикой (ОБНОВЛЕННАЯ)
app.get('/api/campaigns', async (req, res) => {
  try {
    const campaigns = await Campaign.findAll({
      order: [['sentAt', 'DESC']],
      include: [
        {
          model: CampaignRecipient,
          attributes: ['id'],
          required: false
        },
        {
          model: ClickTrack,
          attributes: ['id'],
          required: false
        },
        {
          model: EmailOpen,
          attributes: ['id'], 
          required: false
        }
      ]
    });
    
    const campaignsWithStats = campaigns.map(campaign => {
      const campaignJson = campaign.toJSON();
      
      // Используем реальное количество получателей
      campaignJson.actualRecipientsCount = campaign.CampaignRecipients.length;
      campaignJson.clicksCount = campaign.ClickTracks.length;
      campaignJson.opensCount = campaign.EmailOpens.length;
      
      // Считаем уникальные открытия и клики
      campaignJson.uniqueOpens = new Set(campaign.EmailOpens.map(o => o.userId)).size;
      campaignJson.uniqueClicks = new Set(campaign.ClickTracks.map(c => c.userId)).size;
      
      return campaignJson;
    });
    
    res.json(campaignsWithStats);
  } catch (error) {
    console.error('Ошибка получения истории:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Функция для обработки сообщения для трекинга (ОБНОВЛЕННАЯ)
function processMessageForTracking(message, campaignId) {
    let processedMessage = message;
    
    // Добавляем трекер открытий (прозрачный пиксель)
    const openTracker = `<img src="http://localhost:3000/track/open/${campaignId}/{user_id}" width="1" height="1" style="display:none;">`;
    processedMessage += openTracker;
    
    // Заменяем плейсхолдеры {{TRACKING_URL:real-url}} на трекинг-ссылки
    const trackingRegex = /\{\{TRACKING_URL:([^}]+)\}\}/gi;
    processedMessage = processedMessage.replace(trackingRegex, (match, originalUrl) => {
      const trackedUrl = `http://localhost:3000/track/click/${campaignId}/{user_id}?url=${Buffer.from(originalUrl.trim()).toString('base64')}`;
      return trackedUrl;
    });
    
    // Также заменяем обычные HTTP ссылки (на всякий случай)
    const linkRegex = /<a[^>]+href="(https?:\/\/[^"]*)"[^>]*>(.*?)<\/a>/gi;
    processedMessage = processedMessage.replace(linkRegex, (match, url, text) => {
      // Пропускаем уже обработанные ссылки
      if (url.includes('/track/click/')) {
        return match;
      }
      const trackedUrl = `http://localhost:3000/track/click/${campaignId}/{user_id}?url=${Buffer.from(url).toString('base64')}`;
      return `<a href="${trackedUrl}" style="color: #0066cc; text-decoration: underline;">${text}</a>`;
    });
    
    return processedMessage;
  }

// Запуск сервера
async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('✅ Подключение к БД установлено');
    
    await sequelize.sync();
    console.log('✅ Модели БД синхронизированы');
    
    app.listen(PORT, () => {
      console.log(`🚀 Сервер запущен на порту ${PORT}`);
      console.log(`📧 Режим отправки: РЕАЛЬНЫЙ (письма отправляются)`);
      console.log(`🔗 Трекинг кликов: http://localhost:${PORT}/track/click/:campaignId/:userId`);
      console.log(`📊 API статистики: http://localhost:${PORT}/api/campaigns/:id/stats`);
    });
    
  } catch (error) {
    console.error('❌ Ошибка запуска сервера:', error);
    process.exit(1);
  }
}

startServer();