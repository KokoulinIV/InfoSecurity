const { sequelize, Department, User, PhishingTemplate } = require('./models');

const defaultTemplates = [
  {
    name: "Проверка безопасности аккаунта",
    category: "basic",
    subject: "Срочно: Требуется проверка вашего аккаунта",
    difficulty: "low",
    description: "Базовый фишинг с имитацией проверки безопасности",
    tags: "безопасность, аккаунт, проверка",
    htmlContent: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px;">
          <h2 style="color: #d9534f;">🔐 Проверка безопасности аккаунта</h2>
          <p>Уважаемый пользователь,</p>
          <p>В нашей системе зафиксирована подозрительная активность, связанная с вашим аккаунтом.</p>
          <p>Для обеспечения безопасности необходимо немедленно проверить ваш аккаунт.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{TRACKING_URL:https://university.ru/security-check}}" 
               style="background: #d9534f; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 4px; display: inline-block;">
              Проверить аккаунт
            </a>
          </div>
          
          <p><strong>Важно:</strong> Если вы не выполните проверку в течение 24 часов, доступ к аккаунту может быть временно ограничен.</p>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd;">
            <small style="color: #6c757d;">
              Это автоматическое сообщение от Службы безопасности университета.<br>
              Пожалуйста, не отвечайте на это письмо.
            </small>
          </div>
        </div>
      </div>
    `
  },
  {
    name: "Обновление пароля",
    category: "basic", 
    subject: "Требуется смена пароля - Истекает срок действия",
    difficulty: "medium",
    description: "Фишинг с имитацией уведомления о смене пароля",
    tags: "пароль, безопасность, обновление",
    htmlContent: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2>🔄 Обновление системы безопасности</h2>
        </div>
        <div style="background: white; padding: 20px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 8px 8px;">
          <p>Уважаемый сотрудник,</p>
          <p>В рамках планового обновления системы безопасности университета требуется обновление паролей всех учетных записей.</p>
          
          <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <strong>Срок действия вашего текущего пароля истекает:</strong><br>
            <span style="color: #e74c3c;">48 часов</span>
          </div>
          
          <p>Для обновления пароля перейдите по ссылке:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{TRACKING_URL:https://university.ru/password-reset}}" 
               style="background: #667eea; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 4px; display: inline-block;">
              Обновить пароль
            </a>
          </div>
          
          <p><small>С уважением,<br>Отдел информационной безопасности</small></p>
        </div>
      </div>
    `
  },
  {
    name: "Премия и бонусы",
    category: "advanced",
    subject: "Начисление премии - Требуется подтверждение данных", 
    difficulty: "high",
    description: "Целевой фишинг с финансовым мотивом",
    tags: "премия, деньги, данные",
    htmlContent: `
      <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2c3e50; color: white; padding: 30px; text-align: center;">
          <h1>🎉 Премирование сотрудников</h1>
          <p>По итогам учебного года</p>
        </div>
        
        <div style="padding: 30px; background: white; border: 1px solid #ddd;">
          <p>Уважаемый коллега,</p>
          
          <p>По итогам учебного года и в рамках программы мотивации сотрудников, 
          <strong>ваша кандидатура была отобрана</strong> для получения специальной премии.</p>
          
          <div style="background: #d4edda; border: 1px solid #c3e6cb; padding: 20px; margin: 25px 0; text-align: center; border-radius: 8px;">
            <h3 style="color: #155724; margin: 0;">Размер премии: 15,000 руб.</h3>
          </div>
          
          <p>Для обработки выплаты необходимо подтвердить ваши банковские реквизиты в системе.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{TRACKING_URL:https://university.ru/bonus-confirmation}}" 
               style="background: #27ae60; color: white; padding: 15px 30px; 
                      text-decoration: none; border-radius: 6px; display: inline-block; font-size: 16px;">
              Подтвердить реквизиты для выплаты
            </a>
          </div>
          
          <div style="background: #f8f9fa; padding: 15px; margin-top: 25px; border-radius: 4px;">
            <p style="margin: 0; font-size: 14px; color: #6c757d;">
              <strong>Внимание:</strong> Срок подтверждения реквизитов - 3 рабочих дня.<br>
              При возникновении вопросов обращайтесь в бухгалтерию.
            </p>
          </div>
        </div>
      </div>
    `
  }
];

async function initializeDatabase() {
  try {
    await sequelize.sync({ force: true });
    console.log('✅ Таблицы созданы успешно');

    // Создаем тестовые кафедры
    const departments = await Department.bulkCreate([
      { name: 'Информационная безопасность' },
      { name: 'Математика' },
      { name: 'Программная инженерия' }
    ]);
    console.log('✅ Кафедры созданы');

    // Создаем тестовых пользователей
    const users = await User.bulkCreate([
      // Кафедра Инфобез
      { login: 'prepod1', name: 'Проф. Александр Александров', email: 'nerix.global@gmail.com', role: 'teacher', DepartmentId: 1, password: '123123123' },
      
      // Кафедра Математики
      { login: 'prepod1', name: 'Проф. Алексей Алексеич', email: 'nerix.global@gmail.com', role: 'teacher', DepartmentId: 2, password: '123123123' },
      
      // Кафедра Программной инженерии
      { login: 'prepod1', name: 'Проф. Андрей Андреев', email: 'nerix.global@gmail.com', role: 'teacher', DepartmentId: 3, password: '123123123' }
    ]);
    console.log('✅ Пользователи созданы');

    // Создаем шаблоны писем
    await PhishingTemplate.bulkCreate(defaultTemplates);
    console.log('✅ Шаблоны фишинговых писем созданы');

    console.log('\n🎉 База данных инициализирована успешно!');
    console.log('Создано кафедр:', departments.length);
    console.log('Создано пользователей:', users.length);
    console.log('Создано шаблонов:', defaultTemplates.length);
    
  } catch (error) {
    console.error('❌ Ошибка инициализации БД:', error);
  } finally {
    await sequelize.close();
  }
}

// Запускаем только если файл вызван напрямую
if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase };