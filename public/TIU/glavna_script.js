document.addEventListener("DOMContentLoaded", () => {
  const lectures = document.querySelectorAll(".lecture-block");
  const tests = document.querySelectorAll(".test-block");

  // Проверяем прогресс в localStorage
  function updateStatus(block, type, index) {
    const statusEl = block.querySelector(".status");
    const key = `${type}${index+1}`;
    const done = localStorage.getItem(key) === "done";

    if(done) {
      statusEl.textContent = type === "lecture" ? "Прочитано" : "Пройдено";
      statusEl.style.color = "limegreen";
      block.classList.remove("locked");
    } else {
      statusEl.textContent = type === "lecture" ? "Не прочитано" : "Не пройдено";
      statusEl.style.color = "red";
      block.classList.add("locked");
    }
  }

  // Инициализация всех блоков
  lectures.forEach((lec, i) => updateStatus(lec, "lecture", i));
  tests.forEach((test, i) => updateStatus(test, "test", i));

  // Разблокировка: следующая лекция доступна после теста
  function checkLocks() {
    lectures.forEach((lec, i) => {
      if(i === 0 || localStorage.getItem(`test${i}`) === "done") {
        lec.classList.remove("locked");
      }
    });
    tests.forEach((test, i) => {
      if(localStorage.getItem(`lecture${i+1}`) === "done") {
        test.classList.remove("locked");
      }
    });
  }

  checkLocks();

  // Клик по лекции
  lectures.forEach((lec, i) => {
    const link = lec.querySelector("a");
    link.addEventListener("click", (e) => {
      if(lec.classList.contains("locked")) {
        e.preventDefault();
        alert("Сначала пройдите предыдущие лекции/тесты!");
        return;
      }
      localStorage.setItem(`lecture${i+1}`, "done");
      updateStatus(lec, "lecture", i);
      checkLocks();
    });
  });

  // Клик по тесту
  tests.forEach((test, i) => {
    const link = test.querySelector("a");
    link.addEventListener("click", (e) => {
      if(test.classList.contains("locked")) {
        e.preventDefault();
        alert("Сначала пройдите предыдущие лекции/тесты!");
        return;
      }
      localStorage.setItem(`test${i+1}`, "done");
      updateStatus(test, "test", i);
      checkLocks();
    });
  });
});
