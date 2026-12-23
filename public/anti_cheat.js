// Анти-чит и таймер для тестов
// Инициализируется на контейнере теста и управляет ограничениями

(function(){
  const DEFAULT_SECONDS = 15 * 60;

  function formatTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function disableInteractions(container) {
    // Блокируем все элементы ввода, но оставляем активной кнопку перезапуска, если она есть
    container.querySelectorAll('input, textarea, select').forEach(el => {
      el.disabled = true;
    });
    container.querySelectorAll('button').forEach(btn => {
      if (btn.id === 'retryBtn' || btn.dataset.acRole === 'retry') return;
      btn.disabled = true;
    });
  }

  function blockClipboardAndMenu(root) {
    // Запрет контекстного меню
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    // Запрет копирования/вставки/вырезания
    ['copy','cut','paste'].forEach(type => {
      root.addEventListener(type, (e) => e.preventDefault());
    });
    // Запрет перетаскивания
    root.addEventListener('dragstart', (e) => e.preventDefault());
    root.addEventListener('drop', (e) => e.preventDefault());
    // Блок популярных сочетаний
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      if (
        // Копирование/вставка/вырезание/сохранение/обновление/печать/поиск
        (ctrl && ['c','v','x','s','r','p','f','a'].includes(key)) ||
        // Открытие инструментов разработчика
        (ctrl && (e.shiftKey && (key === 'i' || key === 'j'))) ||
        // F12, Alt+Tab, Alt+F4 перехват частичный (браузер может игнорировать)
        (e.key === 'F12')
      ) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    }, true);
  }

  function requestFullscreen(el) {
    const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
    if (fn) {
      try { fn.call(el); } catch (_) {}
    }
  }

  function exitFullscreen() {
    const d = document;
    const fn = d.exitFullscreen || d.webkitExitFullscreen || d.mozCancelFullScreen || d.msExitFullscreen;
    if (fn) {
      try { fn.call(d); } catch (_) {}
    }
  }

  function isInFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement);
  }

  function AntiCheat() {}

  AntiCheat.prototype.init = function(options) {
    const container = options && options.container ? options.container : document.querySelector('.test-container') || document.body;
    const totalSeconds = (options && options.seconds) ? Number(options.seconds) : DEFAULT_SECONDS;
    const onAutoFail = (options && options.onAutoFail) || function() {};
    const onTimeUp = (options && options.onTimeUp) || function() {};
    const title = (options && options.title) || (document.querySelector('.test-container h1, .test-container h2')?.textContent || 'Тест');
    const rulesHtml = (options && options.rulesHtml) || (
      `<p>Пожалуйста, внимательно прочитайте правила:</p>
       <ul>
         <li>Тест запускается в полноэкранном режиме.</li>
         <li>Запрещено копирование, вставка, использование горячих клавиш.</li>
         <li>Покидание окна или выход из полноэкранного режима приведёт к провалу.</li>
         <li>Время на прохождение: ${Math.floor(totalSeconds/60)} минут.</li>
       </ul>`
    );

    // Создаем панель таймера/статуса
    let bar = container.querySelector('.anti-cheat-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'anti-cheat-bar';
      bar.style.position = 'sticky';
      bar.style.top = '0';
      bar.style.zIndex = '9999';
      bar.style.background = '#1b1b1b';
      bar.style.color = '#fff';
      bar.style.padding = '10px 12px';
      bar.style.display = 'flex';
      bar.style.justifyContent = 'space-between';
      bar.style.alignItems = 'center';
      bar.style.borderBottom = '1px solid #333';

      const left = document.createElement('div');
      left.textContent = 'Режим теста: копирование/вставка отключены. Не покидайте окно.';
      left.style.fontSize = '14px';

      const right = document.createElement('div');
      right.innerHTML = 'Время: <b class="timer">--:--</b>';

      bar.appendChild(left);
      bar.appendChild(right);
      container.prepend(bar);
    }

    const timerEl = bar.querySelector('.timer');
    let remaining = isFinite(totalSeconds) ? totalSeconds : DEFAULT_SECONDS;
    timerEl.textContent = formatTime(remaining);

    blockClipboardAndMenu(container);

    // Модальное окно правил до старта
    let overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.left = '0';
    overlay.style.top = '0';
    overlay.style.right = '0';
    overlay.style.bottom = '0';
    overlay.style.background = 'rgba(0,0,0,0.7)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '10000';

    const modal = document.createElement('div');
    modal.style.background = '#1b1b1b';
    modal.style.border = '1px solid #333';
    modal.style.borderRadius = '8px';
    modal.style.width = 'min(720px, 92%)';
    modal.style.maxHeight = '85vh';
    modal.style.overflow = 'auto';
    modal.style.boxShadow = '0 10px 30px rgba(0,0,0,0.5)';
    modal.style.padding = '20px';

    const mh = document.createElement('h2');
    mh.textContent = title;
    mh.style.marginTop = '0';

    const rules = document.createElement('div');
    rules.innerHTML = rulesHtml;
    rules.style.lineHeight = '1.6';

    const agree = document.createElement('button');
    agree.textContent = 'Подтверждаю и начинаю';
    agree.style.marginTop = '16px';
    agree.style.padding = '10px 16px';
    agree.style.background = '#2d6cdf';
    agree.style.color = '#fff';
    agree.style.border = 'none';
    agree.style.borderRadius = '6px';
    agree.style.cursor = 'pointer';

    modal.appendChild(mh);
    modal.appendChild(rules);
    modal.appendChild(agree);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // До подтверждения не запускаем таймер и слушатели нарушений
    let enteredFullscreen = false;

    let finished = false;
    function showFailOverlay(reason) {
      const overlay = document.createElement('div');
      overlay.style.position = 'fixed';
      overlay.style.left = '0';
      overlay.style.top = '0';
      overlay.style.right = '0';
      overlay.style.bottom = '0';
      overlay.style.background = 'rgba(0,0,0,0.65)';
      overlay.style.display = 'flex';
      overlay.style.alignItems = 'center';
      overlay.style.justifyContent = 'center';
      overlay.style.zIndex = '10001';

      const box = document.createElement('div');
      box.style.background = '#1b1b1b';
      box.style.border = '1px solid #333';
      box.style.borderRadius = '8px';
      box.style.width = 'min(640px, 92%)';
      box.style.padding = '20px';
      box.style.boxShadow = '0 10px 30px rgba(0,0,0,0.5)';

      const h = document.createElement('h3');
      h.textContent = 'Тест завершён';
      h.style.marginTop = '0';

      const p = document.createElement('p');
      p.style.lineHeight = '1.6';
      p.textContent = reason === 'time' ? 'Время вышло. Попробуйте пройти тест заново, если это разрешено.' : 'Нарушены правила прохождения (потеря фокуса окна или выход из полноэкранного режима). Тест засчитан как проваленный.';

      const row = document.createElement('div');
      row.style.marginTop = '14px';

      const closeBtn = document.createElement('button');
      closeBtn.textContent = 'Закрыть';
      closeBtn.style.padding = '10px 16px';
      closeBtn.style.background = '#444';
      closeBtn.style.color = '#fff';
      closeBtn.style.border = 'none';
      closeBtn.style.borderRadius = '6px';
      closeBtn.style.cursor = 'pointer';
      closeBtn.addEventListener('click', () => { try { exitFullscreen(); } catch(_){}; overlay.remove(); });

      row.appendChild(closeBtn);
      box.appendChild(h);
      box.appendChild(p);
      box.appendChild(row);
      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    function finish(reason) {
      if (finished) return;
      finished = true;
      try { exitFullscreen(); } catch (_) {}
      disableInteractions(container);
      const resultBanner = document.createElement('div');
      resultBanner.style.marginTop = '12px';
      resultBanner.style.padding = '12px';
      resultBanner.style.background = reason === 'time' ? '#2d2d2d' : '#3f0000';
      resultBanner.style.color = '#fff';
      resultBanner.style.border = '1px solid #444';
      resultBanner.textContent = reason === 'time' ? 'Время вышло. Тест завершён.' : 'Нарушение правил (потеря фокуса/выход из fullscreen). Тест завершён с провалом.';
      container.appendChild(resultBanner);

      // Оставляем активной кнопку перезапуска, если она существует
      const retryBtn = container.querySelector('#retryBtn, button[data-ac-role="retry"]');
      if (retryBtn) {
        retryBtn.disabled = false;
        // Страховка: если inline-обработчик отсутствует — добавим
        if (!retryBtn._acBound) {
          retryBtn.addEventListener('click', () => window.location.reload());
          retryBtn._acBound = true;
        }
      }

      // Показать модальное уведомление с причиной и кнопкой перезапуска
      showFailOverlay(reason);
    }

    // Запуск таймера — только после подтверждения
    let timerId = null;
    function startTimer() {
      if (timerId) return;
      timerId = setInterval(() => {
        if (finished) { clearInterval(timerId); return; }
        remaining -= 1;
        if (remaining < 0) remaining = 0;
        timerEl.textContent = formatTime(remaining);
        if (remaining <= 0) {
          clearInterval(timerId);
          finish('time');
          try { onTimeUp(); } catch (_) {}
        }
      }, 1000);
    }

    // Автофейл при потере фокуса/свертывании/выходе из fullscreen
    function handleViolation() {
      if (finished) return;
      finish('violation');
      try { onAutoFail(); } catch (_) {}
    }

    function applyFullscreenScrollStyles(enable) {
      try {
        if (enable) {
          container.style.height = 'auto';
          container.style.minHeight = '100vh';
          container.style.overflowY = 'auto';
          container.style.overflowX = 'hidden';
          document.documentElement.style.overflow = 'auto';
          document.body.style.overflow = 'auto';
        } else {
          container.style.overflow = '';
          container.style.minHeight = '';
          container.style.height = '';
          document.documentElement.style.overflow = '';
          document.body.style.overflow = '';
        }
      } catch (_) {}
    }

    function attachViolationListeners() {
      // Ложные срабатывания: проверяем через короткую задержку, действительно ли окно потеряло фокус
      window.addEventListener('blur', () => {
        setTimeout(() => {
          if (!document.hasFocus() || document.hidden) {
            handleViolation();
          }
        }, 120);
      }, true);

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) handleViolation();
      });

      // Нарушение из-за выхода из fullscreen — только если fullscreen действительно был активен
      document.addEventListener('fullscreenchange', () => {
        const nowFs = isInFullscreen();
        if (enteredFullscreen && !nowFs) {
          handleViolation();
        }
        if (nowFs) {
          enteredFullscreen = true;
          applyFullscreenScrollStyles(true);
        } else {
          applyFullscreenScrollStyles(false);
        }
      });
    }

    // Подтверждение: включаем fullscreen, запускаем таймер и слушатели
    agree.addEventListener('click', async () => {
      try { await requestFullscreen(container); } catch (_) {}
      enteredFullscreen = isInFullscreen();
      if (enteredFullscreen) applyFullscreenScrollStyles(true);
      startTimer();
      attachViolationListeners();
      overlay.remove();
    });

    // Удерживать курсор в пределах окна — технически полностью заблокировать нельзя,
    // но можно отслеживать выход фокуса из окна (уже делаем) и запрещать выбор текста.
    container.style.userSelect = 'none';

    // Возврат API для управления при необходимости
    return {
      stop: () => { try { clearInterval(timerId); } catch (_) {}; try { exitFullscreen(); } catch (_) {}; },
      finishViolation: handleViolation,
      finishTimeUp: () => finish('time')
    };
  };

  // Глобальная точка входа
  window.AntiCheat = new AntiCheat();
})();


