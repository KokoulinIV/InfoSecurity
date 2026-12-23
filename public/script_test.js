const quizContainer = document.getElementById("quiz-container");
const addQuestionBtn = document.getElementById("addQuestionBtn");
const generateHTMLBtn = document.getElementById("generateHTMLBtn");
const generateTestBtn = document.getElementById("generateTestBtn");
const outputArea = document.getElementById("output");
const testPreview = document.getElementById("testPreview");
const testTitleInput = document.getElementById("testTitle");

let questionCount = 0;

function createQuestionBlock() {
  questionCount++;
  const questionDiv = document.createElement("div");
  questionDiv.className = "question-block";
  questionDiv.dataset.qid = questionCount;

  // Вопрос
  const questionInput = document.createElement("input");
  questionInput.type = "text";
  questionInput.placeholder = "Введите текст вопроса";
  questionInput.className = "question-text";

  // Список ответов
  const answersList = document.createElement("ul");
  answersList.className = "answers-list";

  // Функция для создания варианта ответа
  function createAnswerItem() {
    const li = document.createElement("li");

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = `q${questionCount}`;
    radio.title = "Отметить как правильный ответ";

    const answerInput = document.createElement("input");
    answerInput.type = "text";
    answerInput.placeholder = "Введите ответ";
    answerInput.className = "answer-text";

    // Кнопка удалить ответ
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = "-";
    removeBtn.title = "Удалить этот ответ";
    removeBtn.className = "remove-answer-btn";

    removeBtn.addEventListener("click", () => {
      if (answersList.children.length <= 1) return;
      li.remove();
    });

    li.appendChild(radio);
    li.appendChild(answerInput);
    li.appendChild(removeBtn);

    return li;
  }

  // Добавляем два варианта ответа по умолчанию
  answersList.appendChild(createAnswerItem());
  answersList.appendChild(createAnswerItem());

  // Кнопка добавить ответ
  const addAnswerBtn = document.createElement("button");
  addAnswerBtn.type = "button";
  addAnswerBtn.textContent = "+ Добавить ответ";
  addAnswerBtn.className = "add-answer-btn";

  addAnswerBtn.addEventListener("click", () => {
    answersList.appendChild(createAnswerItem());
  });

  // Пояснение к вопросу
  const explanationLabel = document.createElement("label");
  explanationLabel.textContent = "Пояснение (будет показано после проверки):";
  explanationLabel.className = "explanation-label";

  const explanationInput = document.createElement("textarea");
  explanationInput.placeholder = "Введите пояснение к вопросу";
  explanationInput.className = "explanation-text";
  explanationInput.rows = 2;
  explanationInput.style.width = "100%";
  explanationInput.style.marginTop = "5px";

  // Собираем блок вопроса
  questionDiv.appendChild(questionInput);
  questionDiv.appendChild(answersList);
  questionDiv.appendChild(addAnswerBtn);
  questionDiv.appendChild(explanationLabel);
  questionDiv.appendChild(explanationInput);

  quizContainer.appendChild(questionDiv);
}

// Экранируем HTML спецсимволы для безопасности
function escapeHTML(text) {
  return text.replace(/[&<>"']/g, function (match) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[match];
  });
}

// Генерация HTML-кода теста
function generateHTML() {
  const questions = document.querySelectorAll(".question-block");
  if (questions.length === 0) {
    alert("Добавьте хотя бы один вопрос.");
    return;
  }

  let title = testTitleInput.value.trim() || "Тест";

  let html = `<!DOCTYPE html>\n<html lang=\"ru\">\n<head>\n  <meta charset=\"UTF-8\"/>\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"/>\n  <title>${escapeHTML(title)}</title>\n  <style>body{background:#0b0b0b;color:#eaeaea;font-family:Arial,sans-serif;margin:0;padding:16px} .test-container{max-width:900px;margin:0 auto} .submit-btn{margin-top:12px} .anti-cheat-bar{position:sticky;top:0}</style>\n</head>\n<body>\n  <div class=\"test-container\">\n  <h1>${escapeHTML(title)}</h1>\n`;

  questions.forEach((q, index) => {
    const questionText = q.querySelector(".question-text").value.trim();
    if (!questionText) return;

    html += `  <div class="question">\n    <h3>${escapeHTML(questionText)}</h3>\n    <ul class="options">\n`;

    const answers = q.querySelectorAll(".answers-list li");
    answers.forEach((answerLi) => {
      const answerText = answerLi.querySelector(".answer-text").value.trim();
      if (!answerText) return;

      const radio = answerLi.querySelector('input[type="radio"]');
      const isCorrect = radio.checked;

      html += `      <li><label><input type="radio" name="q${index}" value="${isCorrect ? "correct" : "wrong"}"> ${escapeHTML(answerText)}</label></li>\n`;
    });

    html += "    </ul>\n";

    const explanation = q.querySelector(".explanation-text").value.trim();
    if (explanation) {
      html += `    <div class="explanation" style="display:none; color:#0f0; margin-top:8px;">${escapeHTML(explanation)}</div>\n`;
    }

    html += "  </div>\n";
  });

  html += `  <button class=\"submit-btn\" onclick=\"checkAnswers()\">Проверить</button>\n  <div class=\"result\" id=\"result\"></div>\n</div>\n  <script>function checkAnswers(){const answers=document.querySelectorAll('input[type=radio]:checked');let c=0;answers.forEach(i=>{if(i.value==='correct') c++;});document.querySelectorAll('.explanation').forEach(el=>el.style.display='block');const total=document.querySelectorAll('.question').length;const res=document.getElementById('result');res.textContent='Правильных ответов: '+c+' из '+total;}<\/script>\n  <script src=\"anti_cheat.js\"><\/script>\n  <script>(function(){ if(window.AntiCheat){ window.AntiCheat.init({ seconds: 15*60 }); } })();<\/script>\n</body>\n</html>`;

  outputArea.value = html;
}

// Отрисовка предпросмотра теста
function renderTestPreview() {
  const questions = document.querySelectorAll(".question-block");
  if (questions.length === 0) {
    alert("Добавьте хотя бы один вопрос.");
    return;
  }

  testPreview.innerHTML = "";

  const title = testTitleInput.value.trim() || "Тест";

  const container = document.createElement("div");
  container.className = "test-container";

  const h1 = document.createElement("h2");
  h1.textContent = title;
  container.appendChild(h1);

  questions.forEach((q, index) => {
    const questionText = q.querySelector(".question-text").value.trim();
    if (!questionText) return;

    const questionDiv = document.createElement("div");
    questionDiv.className = "question";

    const h3 = document.createElement("h3");
    h3.textContent = questionText;
    questionDiv.appendChild(h3);

    const ul = document.createElement("ul");
    ul.className = "options";

    const answers = q.querySelectorAll(".answers-list li");
    answers.forEach((answerLi) => {
      const answerText = answerLi.querySelector(".answer-text").value.trim();
      if (!answerText) return;

      const radio = answerLi.querySelector('input[type="radio"]');

      const li = document.createElement("li");
      const label = document.createElement("label");

      const inputRadio = document.createElement("input");
      inputRadio.type = "radio";
      inputRadio.name = `q${index}`;
      inputRadio.value = radio.checked ? "correct" : "wrong";

      label.appendChild(inputRadio);
      label.append(" " + answerText);
      li.appendChild(label);
      ul.appendChild(li);
    });

    questionDiv.appendChild(ul);

    // Пояснение скрыто по умолчанию
    const explanation = q.querySelector(".explanation-text").value.trim();
    if (explanation) {
      const explDiv = document.createElement("div");
      explDiv.className = "explanation";
      explDiv.style.display = "none";
      explDiv.style.color = "#0f0";
      explDiv.style.marginTop = "8px";
      explDiv.textContent = explanation;
      questionDiv.appendChild(explDiv);
    }

    container.appendChild(questionDiv);
  });

  const checkBtn = document.createElement("button");
  checkBtn.className = "submit-btn";
  checkBtn.textContent = "Проверить";
  checkBtn.addEventListener("click", () => {
    const answers = container.querySelectorAll("input[type=radio]:checked");
    let correctCount = 0;

    answers.forEach((input) => {
      if (input.value === "correct") {
        correctCount++;
      }
    });

    // Показать пояснения
    container.querySelectorAll(".explanation").forEach((el) => {
      el.style.display = "block";
    });

    const total = container.querySelectorAll(".question").length;
    let resultDiv = container.querySelector(".result");
    if (!resultDiv) {
      resultDiv = document.createElement("div");
      resultDiv.className = "result";
      resultDiv.id = "result";
      container.appendChild(resultDiv);
    }
    resultDiv.textContent = `Правильных ответов: ${correctCount} из ${total}`;
  });

  container.appendChild(checkBtn);

  testPreview.appendChild(container);

  // Инициализация анти-чит в предпросмотре, если подключен
  try {
    if (window.AntiCheat) {
      window.AntiCheat.init({ container, seconds: 15 * 60 });
    }
  } catch (_) {}
}

// Обработчики кнопок
addQuestionBtn.addEventListener("click", createQuestionBlock);
generateHTMLBtn.addEventListener("click", generateHTML);
generateTestBtn.addEventListener("click", renderTestPreview);

// Автоматически добавляем первый вопрос при загрузке
createQuestionBlock();

// Кнопка скачивания сгенерированного HTML
const downloadBtn = document.getElementById("downloadBtn");
downloadBtn.addEventListener("click", () => {
  const content = outputArea.value;
  if (!content.trim()) {
    alert("Сначала сгенерируйте HTML.");
    return;
  }

  const blob = new Blob([content], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = (testTitleInput.value.trim() || "test") + ".html";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
});
