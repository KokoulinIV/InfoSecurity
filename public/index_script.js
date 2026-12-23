   fetch('/me')
      .then(r => r.json())
      .then(data => {
        // Показываем имя
        document.getElementById('welcome').innerText = `Добро пожаловать, ${data.name}!`;

        // Показываем кнопку выхода
        document.getElementById('logoutBtn').style.display = 'inline-block';
      })
      .catch(() => {
        console.log('Пользователь не авторизован');
      });

    function logout() {
      fetch('/logout').then(() => window.location.href = '/login.html');
    }
    