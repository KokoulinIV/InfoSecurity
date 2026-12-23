function switchTab(element) {
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    element.classList.add('active');
  }
// Массив с вариантами изображений и текстов
const promoData = [
    {
      title: "Бонусная программа",
      text: "Оформляйте и оплачивайте посылки онлайн, экономьте на доставке",
      image: "https://passport.pochta.ru/pc/resources/1.732.0/pages/img/marketing-bonus.png"
    },
    {
      title: "Закажите курьера Почты России",
      text: "Заберём посылку в удобном для вас месте, и доставим её получателю",
      image: "https://passport.pochta.ru/pc/resources/1.732.0/pages/img/marketing-courier.png"
    },
    {
      title: "Подписка на газеты и журналы",
      text: "Оформляйте для себя или в подарок онлайн, в отделении почты или через почтальона",
      image: "https://passport.pochta.ru/pc/resources/1.732.0/pages/img/marketing-newspaper.png"
    }
  ];
  
  // Выбор случайного элемента
  const randomPromo = promoData[Math.floor(Math.random() * promoData.length)];
  
  // Обновляем DOM
  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("bonus-text").innerHTML = `
      <h2>${randomPromo.title}</h2>
      <p>${randomPromo.text}</p>
    `;
    document.getElementById("bonus-image").src = randomPromo.image;
  });
    