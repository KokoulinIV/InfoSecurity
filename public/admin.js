document.addEventListener('DOMContentLoaded', function () {
    const statsSection = document.getElementById('stats');
    const sendEmailSection = document.getElementById('sendEmail');
    const sendForm = document.getElementById('sendForm');
    const result = document.getElementById('result');

    // Загрузка статистики
    fetch('/stats')
        .then(response => response.json())
        .then(data => {
            const tableBody = document.querySelector('#statsTable tbody');
            tableBody.innerHTML = data.map(row => `
                <tr>
                    <td>${row.email}</td>
                    <td>${row.email.split('@')[0]}</td>
                    <td>${row.link ? 'Да' : 'Нет'}</td>
                </tr>
            `).join('');
        })
        .catch(error => console.error('Ошибка при загрузке статистики:', error));

    // Отправка письма
    sendForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const email = document.getElementById('email').value;

        fetch('/send-phishing', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email }),
        })
            .then(response => response.text())
            .then(data => {
                result.textContent = data;
            })
            .catch(error => {
                console.error('Ошибка при отправке письма:', error);
                result.textContent = 'Ошибка при отправке письма';
            });
    });
});