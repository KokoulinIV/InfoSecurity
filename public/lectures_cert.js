(function(){
  const blocks = {
    base: [
      '/theory/baza/theory1.1.html','/theory/baza/theory1.2.html','/theory/baza/theory2.html','/theory/baza/theory3.html','/theory/baza/theory4.html','/theory/baza/theory5.html','/theory/baza/theory6.html','/theory/baza/theory7.html','/theory/baza/theory8.html','/theory/baza/theory9.html','/theory/baza/theory10.html','/theory/baza/theory11.html','/theory/baza/theory12.html'
    ],
    advanced: [
      '/theory/prod/theory1_nev.html','/theory/prod/theory2_nev.html','/theory/prod/theory3_nev.html','/theory/prod/theory4_nev.html','/theory/prod/theory5_nev.html'
    ],
    university: [
      '/theory/dop/theory_dop1.html','/theory/dop/theory_dop2.html','/theory/dop/theory_dop3.html','/theory/dop/theory_dop4.html','/theory/dop/theory_dop5.html','/theory/dop/theory_dop6.html'
    ]
  };

  const path = window.location.pathname.replace(/\\/g,'/');
  const lecturePath = path.split('?')[0].split('#')[0];

  function onReady(fn){
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  let blockName = null;
  for (const b in blocks){
    if (blocks[b].includes(lecturePath)) { blockName = b; break; }
  }
  if (!blockName){
    if (lecturePath.indexOf('/theory/prod/') !== -1) blockName = 'advanced';
    else if (lecturePath.indexOf('/theory/dop/') !== -1) blockName = 'university';
    else if (lecturePath.indexOf('/theory/baza/') !== -1) blockName = 'base';
    else blockName = 'base';
  }

  const FREE_CERT_ACCESS = false;

  const DEMO_ORDER = ['base','advanced','university'];
  function getDemoStage(){ try{ return parseInt(localStorage.getItem('demo_cert_stage')||'0',10) || 0;}catch(e){return 0;} }
  function setDemoStage(v){ try{ localStorage.setItem('demo_cert_stage', String(v)); }catch(e){} }

  function readJSON(key){ try{ return JSON.parse(localStorage.getItem(key) || '{}'); }catch(e){ return {}; } }
  function writeJSON(key, obj){ try{ localStorage.setItem(key, JSON.stringify(obj)); }catch(e){} }

  function createButtons(){
    console.info('[lectures_cert] createButtons init', { pathname: window.location.pathname });
    const container = document.createElement('div');
    container.id = 'cheat';
    container.style.position = 'fixed';
    container.style.right = '18px';
    container.style.bottom = '18px';
    container.style.zIndex = 9999;
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '8px';

    const markLectureBtn = document.createElement('button');
    markLectureBtn.textContent = 'Отметить лекцию пройденной';
    markLectureBtn.className = 'btn';
    markLectureBtn.style.padding = '10px 12px';
    markLectureBtn.style.background = 'rgba(22,26,31,0.7)';
    markLectureBtn.style.color = 'var(--neon-green)';
    markLectureBtn.style.border = '2px solid var(--neon-green)';
    markLectureBtn.style.borderRadius = '6px';
    markLectureBtn.style.cursor = 'pointer';

    const markTestBtn = document.createElement('button');
    markTestBtn.textContent = 'Отметить тест пройденным';
    markTestBtn.className = 'btn';
    markTestBtn.style.padding = '10px 12px';
    markTestBtn.style.background = 'rgba(22,26,31,0.7)';
    markTestBtn.style.color = 'var(--neon-blue)';
    markTestBtn.style.border = '2px solid var(--neon-blue)';
    markTestBtn.style.borderRadius = '6px';
    markTestBtn.style.cursor = 'pointer';

    // Кнопка сброса всегда доступна — возвращена по просьбе пользователя
    let resetBtn = document.createElement('button');
    resetBtn.textContent = 'Сбросить прогресс сертификатов';
    resetBtn.className = 'btn secondary';
    resetBtn.style.padding = '8px 12px';
    resetBtn.style.alignSelf = 'flex-end';

    if (!markLectureBtn.className) markLectureBtn.className = 'btn';
    if (!markTestBtn.className) markTestBtn.className = 'btn';
    markLectureBtn.style.padding = '10px 12px';
    markTestBtn.style.padding = '10px 12px';
    const row = document.createElement('div'); row.style.display = 'flex'; row.style.gap = '8px';
    row.appendChild(markLectureBtn);
    row.appendChild(markTestBtn);
    container.appendChild(row);
    if (resetBtn) container.appendChild(resetBtn);
    document.body.appendChild(container);
    markLectureBtn.addEventListener('click', async ()=>{
      console.info('[lectures_cert] markLectureBtn clicked', { lecturePath, href: window.location.href });
      try{
        const global = buildGlobalLectureList();
        const lectures = readJSON('passed_lectures');
        const tests = readJSON('passed_tests');
        const next = global.find(g => !lectures[g.path]);
        console.info('[lectures_cert] computed next lecture', { next });
        if (!next){ alert('Все лекции уже пройдены.'); return; }
        const idx = global.findIndex(g => g.path === next.path);
        // Проверяем: если это не первая лекция, то предыдущая должна иметь пройденный тест
        if (idx > 0){
          const prev = global[idx-1];
          // Требуем, чтобы предыдущая конкретная лекция имела привязанный пройденный тест
          if (!hasTestForLecture(prev.path)){
            alert('Нельзя отметить лекцию: сначала отметьте тест предыдущей лекции.'); return;
          }
        }

        try{
          lectures[next.path] = { path: next.path, title: next.path, date: new Date().toISOString() };
          writeJSON('passed_lectures', lectures);
          console.info('[lectures_cert] added lecture:', next.path);
        }catch(lectErr){ console.error('[lectures_cert] write lecture err', lectErr); }

        const origText = markLectureBtn.textContent;
        markLectureBtn.textContent = 'Отмечено ✓';
        setTimeout(()=>{ try{ markLectureBtn.textContent = origText; }catch(e){} }, 900);

        try{ if (next.path === lecturePath){ await fetch('/api/lecture/complete', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ lectureId: lecturePath, title: document.title || lecturePath }) }); } }catch(e){}

        try{ setDemoStage(Math.max(getDemoStage(), DEMO_ORDER.indexOf(next.level)+1)); }catch(e){}
        try{ updateCertButton(); }catch(e){}
        try{ refreshBlockCertButtons(); }catch(e){}
        try{ applyLocks(); }catch(e){}
      }catch(e){ console.error('markLectureBtn click err', e); }
    });

    markLectureBtn.addEventListener('dblclick', (ev)=>{ ev.preventDefault(); });

    markTestBtn.addEventListener('click', async ()=>{
      console.info('[lectures_cert] markTestBtn clicked', { lecturePath, href: window.location.href });
      try{
        const global = buildGlobalLectureList();
        const lectures = readJSON('passed_lectures');
        const tests = readJSON('passed_tests');

        // Найдём первую отмеченную лекцию, для которой ещё не отмечен соответствующий тест
        let targetLecture = null;
        for (let i = 0; i < global.length; i++){
          const g = global[i];
          if (!lectures[g.path]) continue; // лекция ещё не отмечена
          // Сколько лекций в этом уровне отмечено до и включая текущую
          const lecturesMarkedUpTo = global.slice(0, i+1).filter(h => h.level === g.level && !!lectures[h.path]).length;
          // Сколько тестов для этого уровня уже пройдено среди лекций до текущей
          const pathsUpTo = global.slice(0, i+1).filter(h => h.level === g.level).map(h => h.path);
          const testsPassedForLevelUpTo = Object.values(tests).filter(t => t && t.lecture && pathsUpTo.includes(t.lecture) && parseInt(t.percent||0,10) >= 70).length;
          if (testsPassedForLevelUpTo < lecturesMarkedUpTo){ targetLecture = g; break; }
        }

        if (!targetLecture){ alert('Нет отмеченных лекций, требующих теста. Сначала отметьте лекцию.'); return; }

        const level = targetLecture.level;
        const testId = 'manual_' + level + '_' + Date.now();
        tests[testId] = { level: level, lecture: targetLecture.path, percent: 100, date: new Date().toISOString(), source: 'manual-mark' };
        writeJSON('passed_tests', tests);
        console.info('[lectures_cert] manual-added test for level', level, testId);

        const origText2 = markTestBtn.textContent;
        markTestBtn.textContent = 'Тест отмечен ✓';
        setTimeout(()=>{ try{ markTestBtn.textContent = origText2; }catch(e){} }, 900);

        try{ applyLocks(); }catch(e){}
        try{ updateCertButton(); }catch(e){}
        try{ refreshBlockCertButtons(); }catch(e){}

        // Без автоматической навигации: пользователь остаётся на текущей странице после отметки теста
      }catch(e){ console.error('markTestBtn click err', e); }
    });

    markTestBtn.addEventListener('dblclick', (ev)=>{ ev.preventDefault(); });
    // демо-клик доступен только в режиме демо (FREE_CERT_ACCESS)
    if (FREE_CERT_ACCESS){
      markLectureBtn.addEventListener('click', ()=>{
        try{
          let stage = getDemoStage();
          if (stage >= DEMO_ORDER.length) return;
          stage = stage + 1;
          const level = DEMO_ORDER[stage-1];
          const lectures = readJSON('passed_lectures');
          const list = blocks[level] || [];
          list.forEach(p => { lectures[p] = { path: p, title: p, date: new Date().toISOString() }; });
          writeJSON('passed_lectures', lectures);
          setDemoStage(stage);
          updateCertButton();
          try{ refreshBlockCertButtons(); }catch(e){}
          try{
            const fills = document.querySelectorAll(`.cert-progress[data-level="${level}"] .cert-progress-fill`);
            fills.forEach(f => { f.classList.remove('pulse'); void f.offsetWidth; f.classList.add('pulse'); });
            const altFills = Array.from(document.querySelectorAll(`.create-cert-level[data-level="${level}"]`)).map(el=>el.parentElement && el.parentElement.querySelector('.cert-progress-fill')).filter(Boolean);
            altFills.forEach(f => { f.classList.remove('pulse'); void f.offsetWidth; f.classList.add('pulse'); });
          }catch(e){}
        }catch(e){}
      });
    }

    if (resetBtn){
      resetBtn.addEventListener('click', ()=>{
        if (!confirm('Сбросить прогресс сертификатов? Это удалит отметки лекций и демонстрационный прогресс.')) return;
        try{
          const lectures = readJSON('passed_lectures');
          Object.keys(blocks).forEach(b=>{
            (blocks[b]||[]).forEach(p=>{ if (lectures[p]) delete lectures[p]; });
          });
          writeJSON('passed_lectures', lectures);
          // Также удалим результаты тестов для наших известных уровней
          try{
            const tests = readJSON('passed_tests');
            Object.keys(tests).forEach(k=>{
              try{ const t = tests[k]; if (t && t.level && Object.keys(blocks).includes(t.level)) delete tests[k]; }catch(e){}
            });
            writeJSON('passed_tests', tests);
          }catch(e){}
          setDemoStage(0);
          try{ updateCertButton(); }catch(e){}
          try{ refreshBlockCertButtons(); }catch(e){}
          try{ applyLocks(); }catch(e){}
          alert('Прогресс сертификатов сброшен.');
        }catch(err){ console.error('reset err', err); alert('Ошибка при сбросе.'); }
      });
    }

    return { markLectureBtn, markTestBtn, resetBtn };
  }

  function allLecturesCompletedForBlock(b){
    const lectures = readJSON('passed_lectures');
    const list = blocks[b] || [];
    if (list.length === 0) return false;
    return list.every(p => lectures[p]);
  }

  // Проверяет, есть ли пройденный тест, привязанный к конкретной лекции
  function hasTestForLecture(lecturePath){
    try{
      const passed = readJSON('passed_tests');
      return Object.values(passed).some(t => t && t.lecture === lecturePath && parseInt(t.percent||0,10) >= 70);
    }catch(e){ return false; }
  }

  // Считает количество пройденных тестов для уровня по уникальным лекциям этого уровня
  function countPassedTestsForLevel(level){
    try{
      const passed = readJSON('passed_tests');
      const list = blocks[level] || [];
      let cnt = 0;
      list.forEach(lp => { if (Object.values(passed).some(t => t && t.lecture === lp && parseInt(t.percent||0,10) >= 70)) cnt++; });
      // fallback: если нет привязок lecture, считаем тесты по уровню (на случай старых записей)
      if (cnt === 0){ cnt = Object.values(passed).filter(t => t && t.level === level && parseInt(t.percent||0,10) >= 70).length; }
      return cnt;
    }catch(e){ return 0; }
  }

  function hasPassedTestForLevel(level){
    if (FREE_CERT_ACCESS) return true;
    const passed = readJSON('passed_tests');
    const byObj = Object.values(passed).some(p => p.level === level && (parseInt(p.percent||0,10) >= 70));
    if (byObj) return true;
    try{
      // fallback: simple legacy/aux key set by quick demo writes
      const flag = localStorage.getItem('passed_test_' + level);
      if (flag && (flag === '1' || parseInt(flag||'0',10) >= 70)) return true;
    }catch(e){}
    return false;
  }

  function updateCertButton(){
    try{
      const ui = window.__LECTURE_CERT_UI;
      if (!ui) return;
      const visuallyUnlocked = allLecturesCompletedForBlock(blockName) && hasPassedTestForLevel(blockName);
      const actuallyEnabled = FREE_CERT_ACCESS ? true : visuallyUnlocked;
      const list = blocks[blockName] || [];
      const passedCount = countPassedTestsForLevel(blockName);
      const pctVal = list.length ? Math.round((passedCount / list.length) * 100) : 0;
      try{
        if (ui.certBtn){
          const lockEl = ui.certBtn.querySelector('.cert-lock'); if (lockEl) lockEl.textContent = (visuallyUnlocked ? '🔓' : '🔒');
          const pctEl = ui.certBtn.querySelector('.cert-pct'); if (pctEl) pctEl.textContent = pctVal + '%';
          try{ const parent = ui.certBtn.parentElement; if (parent){ const fill = parent.querySelector('.cert-progress-fill'); if (fill) fill.style.width = pctVal + '%'; } }catch(e){}
          const lectures = readJSON('passed_lectures');
          const remaining = list.filter(p => !lectures[p]).map(p=>p.replace('/theory/baza/','').replace('.html',''));
          const title = remaining.length ? ('Осталось пройти: ' + remaining.join(', ')) : (hasPassedTestForLevel(blockName) ? 'Все лекции пройдены' : 'Все лекции пройдены — требуется пройти тест');
          try{ ui.certBtn.setAttribute('title', title); }catch(e){}
        }
      }catch(e){}

      if (ui.certBtn){
        if (visuallyUnlocked){
          try{ ui.certBtn.style.background = '#28a745'; }catch(e){}
          try{ const lock = ui.certBtn.querySelector('.cert-lock'); if (lock) lock.textContent = '🔓'; }catch(e){}
        } else {
          try{ ui.certBtn.style.background = 'linear-gradient(90deg,#2c7be5,#6c757d)'; }catch(e){}
          try{ const lock = ui.certBtn.querySelector('.cert-lock'); if (lock) lock.textContent = '🔒'; }catch(e){}
        }
        try{ ui.certBtn.disabled = !actuallyEnabled; }catch(e){}
        try{ ui.certBtn.style.cursor = actuallyEnabled ? 'pointer' : (visuallyUnlocked ? 'pointer' : 'not-allowed'); }catch(e){}
      }
      try{ refreshBlockCertButtons(); }catch(e){}
    }catch(e){}
  }

  onReady(function(){
    try{
      const ui = createButtons();
      window.__LECTURE_CERT_UI = ui;
      try{ createIndexCertControls(); }catch(e){}

      // Если текущая страница — лекция, и она заблокирована, не разрешаем просмотр — редирект на `theory0.html`
      try{
        const curPath = (window.location.pathname||'').replace(/\\/g,'/');
        if (!isPathUnlocked(curPath)){
          alert('Эта лекция ещё заблокирована — сначала пройдите предыдущий тест. Вы будете перенаправлены.');
          window.location.href = '/theory/theory0.html';
          return;
        }
      }catch(e){}
      // Обработчик изменений localStorage в других вкладках — обновляем блоки и замки
      try{
        window.addEventListener('storage', function(ev){
          try{
            if (!ev) return;
            const key = ev.key;
            if (!key || key === 'passed_lectures' || key === 'passed_tests' || key === 'demo_cert_stage'){
              try{ refreshBlockCertButtons(); }catch(e){}
              try{ updateCertButton(); }catch(e){}
              try{ applyLocks(); }catch(e){}
            }
          }catch(e){}
        });
      }catch(e){}
      try{
        fetch('/api/progress').then(r=>{
          const host = (window.location.hostname||'').toLowerCase();
          if (!r.ok){
            // если локально — считаем авторизованным для удобства разработки
            if (host === 'localhost' || host === '127.0.0.1' || host === ''){
              window.__LECTURE_CERT_AUTHENTICATED = true;
              return {}; // continue with empty data
            }
            window.__LECTURE_CERT_AUTHENTICATED = false;
            throw new Error('no auth');
          }
          window.__LECTURE_CERT_AUTHENTICATED = true;
          return r.json();
        }).then(data=>{
          // allow empty data object from fallback
          if (!data) data = {};
          try{
            const existingLect = readJSON('passed_lectures');
            const mergedLect = Object.assign({}, existingLect, data.passed_lectures || {});
            writeJSON('passed_lectures', mergedLect);
            const existingTests = readJSON('passed_tests');
            const mergedTests = Object.assign({}, existingTests, data.passed_tests || {});
            writeJSON('passed_tests', mergedTests);
          }catch(e){}
          try{ bindBlockCertButtons(); }catch(e){}
          try{ refreshBlockCertButtons(); }catch(e){}
          try{ updateCertButton(); }catch(e){}
          try{ applyLocks(); }catch(e){}
        }).catch(()=>{
          // сетевые/прочие ошибки — fallback на localhost
          try{
            const host = (window.location.hostname||'').toLowerCase();
            if (host === 'localhost' || host === '127.0.0.1' || host === ''){
              window.__LECTURE_CERT_AUTHENTICATED = true;
            } else {
              window.__LECTURE_CERT_AUTHENTICATED = false;
            }
          }catch(e){ window.__LECTURE_CERT_AUTHENTICATED = false; }
          try{ bindBlockCertButtons(); }catch(e){}
          try{ refreshBlockCertButtons(); }catch(e){}
          try{ updateCertButton(); }catch(e){}
          try{ applyLocks(); }catch(e){}
        });
      }catch(e){
        try{
          const host = (window.location.hostname||'').toLowerCase();
          if (host === 'localhost' || host === '127.0.0.1' || host === ''){
            window.__LECTURE_CERT_AUTHENTICATED = true;
          } else {
            window.__LECTURE_CERT_AUTHENTICATED = false;
          }
        }catch(_){ window.__LECTURE_CERT_AUTHENTICATED = false; }
        try{ bindBlockCertButtons(); }catch(e){}
        try{ updateCertButton(); }catch(e){}
        try{ applyLocks(); }catch(e){}
      }
    }catch(e){ console.error('lectures_cert init err', e); }
  });

  window._markLectureCompleted = function(lectureId){
    const lectures = readJSON('passed_lectures');
    lectures[lectureId] = { path: lectureId, date: new Date().toISOString() };
    writeJSON('passed_lectures', lectures);
    updateCertButton();
    try{ fetch('/api/lecture/complete', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ lectureId, title: document.title || lectureId }) }); }catch(e){}
  };

  function bindBlockCertButtons(){
    try{
      const els = document.querySelectorAll('.create-cert-level');
      if (!els || els.length === 0) return;
      els.forEach(el => {
        if (el.dataset && el.dataset.certBound) return;
        el.classList.add('nav-button');
        el.style.display = 'inline-flex';
        el.style.alignItems = 'center';
        el.style.gap = '8px';
        el.style.fontWeight = '600';
        el.style.fontSize = '14px';

        if (!el.querySelector('.cert-lock')){
          const isIndexBtn = !!el.closest('.index-cert-container');
          const lock = document.createElement('span'); lock.className = 'cert-lock'; lock.textContent = '🔒';
          const pct = document.createElement('span'); pct.className = 'cert-pct'; pct.textContent = '0%';
          const label = document.createElement('span'); label.className = 'cert-label'; label.textContent = el.textContent.trim();
          el.textContent = '';
          if (!isIndexBtn) el.appendChild(lock);
          el.appendChild(label);
          el.appendChild(pct);
        }

        try{
          let prog = el.parentElement ? el.parentElement.querySelector('.cert-progress') : null;
          if (!prog){
            prog = document.createElement('div'); prog.className = 'cert-progress';
            const fill = document.createElement('div'); fill.className = 'cert-progress-fill'; fill.style.width = '0%'; prog.appendChild(fill);
            if (el.parentElement) el.parentElement.appendChild(prog); else el.insertAdjacentElement('afterend', prog);
          }
        }catch(e){}

        const updateUI = ()=>{
          const level = el.getAttribute('data-level');
          const list = blocks[level] || [];
          const passedCount = countPassedTestsForLevel(level);
          const pctVal = list.length ? Math.round((passedCount / list.length) * 100) : 0;
          const pctEl = el.querySelector('.cert-pct'); if (pctEl) pctEl.textContent = pctVal + '%';
          const demoStage = getDemoStage();
          const levelIndex = DEMO_ORDER.indexOf(level);
          const unlockedByDemo = demoStage > levelIndex;
          const lockEl = el.querySelector('.cert-lock'); if (lockEl) lockEl.textContent = ((pctVal>=100 && hasPassedTestForLevel(level)) || unlockedByDemo) ? '🔓' : '🔒';
          try{ const fill = el.parentElement.querySelector('.cert-progress-fill'); if (fill) fill.style.width = pctVal + '%'; }catch(e){}
          const lectures = readJSON('passed_lectures');
          const remaining = list.filter(p => !lectures[p]).map(p => p.replace('/theory/baza/','').replace('.html',''));
          const title = remaining.length ? ('Осталось пройти: ' + remaining.join(', ')) : (hasPassedTestForLevel(level) ? 'Все лекции пройдены' : 'Все лекции пройдены — требуется пройти тест');
          el.setAttribute('title', title);
        };

        updateUI();

        el.addEventListener('mouseenter', updateUI);

        el.addEventListener('click', async ()=>{
          const level = el.getAttribute('data-level');
          if (!level) return;
          const visuallyUnlocked = allLecturesCompletedForBlock(level) && hasPassedTestForLevel(level);
          const demoStage = getDemoStage();
          const levelIndex = DEMO_ORDER.indexOf(level);
          const unlockedByDemo = demoStage > levelIndex;
          const actuallyEnabled = FREE_CERT_ACCESS ? true : (visuallyUnlocked || unlockedByDemo);
          if (!actuallyEnabled){ alert('Сертификат заблокирован — необходимо пройти все лекции и тесты для уровня.'); return; }
          if (!visuallyUnlocked && unlockedByDemo){
            const ok = confirm('Этот сертификат открыт в демонстрационном режиме. Хотите получить сертификат сейчас?');
            if (!ok) return;
          }
          const name = prompt('ФИО для сертификата (как в сертификате)');
          if (!name) return alert('Введите имя');
          const email = prompt('Email (опционально)') || '';
          const date = new Date().toLocaleDateString();

          const popup = window.open('about:blank', '_blank');
          if (!popup) return alert('Разрешите всплывающие окна в браузере для генерации сертификата');
          try{ popup.document.open(); popup.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Генерация сертификата...</title></head><body><p style="font-family:Arial,sans-serif;padding:20px">Генерация сертификата...</p></body></html>'); popup.document.close(); }catch(e){}

          const certHtml = `<!doctype html>
          <html>
          <head>
            <meta charset="utf-8">
            <title>Сертификат</title>
            <style>
              body{font-family:Arial,sans-serif;margin:0;padding:40px;background:#f3f6fb}
              .cert{max-width:900px;margin:0 auto;padding:40px;border:8px solid #2c3e50;background:white;text-align:center}
              .title{font-size:36px;font-weight:700;color:#2c3e50;margin-bottom:10px}
              .name{font-size:32px;margin:20px 0;color:#1b3a57}
              .course{font-size:20px;color:#333}
              .meta{margin-top:30px;display:flex;justify-content:space-between;color:#666;font-size:14px}
            </style>
          </head>
          <body>
            <div class="cert">
              <div class="title">СЕРТИФИКАТ</div>
              <div>Настоящим подтверждается, что</div>
              <div class="name">${name}</div>
              <div>успешно завершил(а) курс</div>
              <div class="course"><strong>${document.title || 'Курс'} (${level})</strong></div>
              ${email ? `<div style="margin-top:18px">Сертификат отправлен на: <strong>${email}</strong></div>` : ''}
              <div class="meta"><div>Дата: ${date}</div><div>ID: ${Math.floor(Math.random()*900000)+100000}</div></div>
              <div style="margin-top:40px">&nbsp;</div>
            </div>
            <script>function doPrint(){window.print();}setTimeout(doPrint,500);</script>
          </body>
          </html>`;

          try{
            const resp = await fetch('/api/certificate/generate', {
              method: 'POST',
              headers: {'Content-Type':'application/json'},
              body: JSON.stringify({
                name,
                email,
                course: (document.title || 'Курс') + ' (' + level + ')',
                level: level,
                score: '',
                date,
                sendEmail: !!email
              })
            });

            if (resp.ok){
              const data = await resp.json();
              try{ if (data && data.html){ popup.document.open(); popup.document.write(data.html); popup.document.close(); return; } }catch(e){}
              if (data && data.url){ try{ popup.location.href = data.url; return; }catch(e){} }
            } else {
              let bodyText = '';
              try{
                const ct = resp.headers.get('content-type') || '';
                if (ct.indexOf('application/json') !== -1){ const j = await resp.json(); bodyText = JSON.stringify(j); }
                else bodyText = await resp.text();
              }catch(e){ bodyText = '<не удалось прочитать тело ответа>'; }
              try{
                const errText = `Сервер вернул ошибку ${resp.status} ${resp.statusText}: ${bodyText}`;
                const errorHtml = `<!doctype html><html><head><meta charset="utf-8"><title>Ошибка генерации</title></head><body style="font-family:Arial,sans-serif;padding:20px"><h3>Ошибка генерации сертификата</h3><pre style="white-space:pre-wrap;">${errText}</pre><p>Вы можете сгенерировать локальную версию:</p><p><button id="localGenBtn" style="padding:8px 12px">Сгенерировать локально</button> <button id="closeBtn" style="padding:8px 12px">Закрыть</button></p></body></html>`;
                popup.document.open(); popup.document.write(errorHtml); popup.document.close();
                try{
                  const localBtn = popup.document.getElementById('localGenBtn');
                  if (localBtn) localBtn.addEventListener('click', ()=>{ try{ popup.document.open(); popup.document.write(certHtml); popup.document.close(); }catch(e){} });
                  const closeBtn = popup.document.getElementById('closeBtn');
                  if (closeBtn) closeBtn.addEventListener('click', ()=>{ try{ popup.close(); }catch(e){} });
                }catch(e){}
              }catch(e){ try{ popup.close(); }catch(e){} }
              return;
            }
            try{ popup.close(); }catch(e){}
          }catch(e){ try{ popup.close(); }catch(_e){} }
        });
        try{ el.dataset.certBound = '1'; }catch(e){}
      });
    }catch(e){}
  }

  function refreshBlockCertButtons(){
    try{
      const els = document.querySelectorAll('.create-cert-level');
      els.forEach(el => {
        try{
          const level = el.getAttribute('data-level');
          const list = blocks[level] || [];
          const passedCount = countPassedTestsForLevel(level);
          const pctVal = list.length ? Math.round((passedCount / list.length) * 100) : 0;
          const pctEl = el.querySelector('.cert-pct'); if (pctEl) pctEl.textContent = pctVal + '%';
          const demoStage = getDemoStage();
          const levelIndex = DEMO_ORDER.indexOf(level);
          const unlockedByDemo = demoStage > levelIndex;
          const lockEl = el.querySelector('.cert-lock'); if (lockEl) lockEl.textContent = ((pctVal>=100 && hasPassedTestForLevel(level)) || unlockedByDemo) ? '🔓' : '🔒';
          try{ const fill = el.parentElement.querySelector('.cert-progress-fill'); if (fill) fill.style.width = pctVal + '%'; }catch(e){}
          const lectures = readJSON('passed_lectures');
          const remaining = list.filter(p => !lectures[p]).map(p => p.replace('/theory/baza/','').replace('.html',''));
          const title = remaining.length ? ('Осталось пройти: ' + remaining.join(', ')) : (hasPassedTestForLevel(level) ? 'Все лекции пройдены' : 'Все лекции пройдены — требуется пройти тест');
          el.setAttribute('title', title);
        }catch(e){}
      });
    }catch(e){}
  }

  function buildGlobalLectureList(){
    const order = DEMO_ORDER.slice();
    const list = [];
    order.forEach(l => { (blocks[l]||[]).forEach(p => list.push({ path: p, level: l })); });
    return list;
  }

  // Общая проверка: доступен ли материал по пути (предыдущая лекция пройдена и тест пройден)
  function isPathUnlocked(path){
    try{
      const global = buildGlobalLectureList();
      const lecturesPassed = readJSON('passed_lectures');
      const testsPassed = readJSON('passed_tests');
      const normalize = (p) => (p||'').toString().replace(/\?.*$/,'').replace(/#.*$/,'').replace(/\\/g,'/');
      const resolved = (path||'').toString();
      const idx = global.findIndex(g => normalize(g.path) === normalize(resolved) || normalize(g.path) === resolved);
      if (idx === -1) return true; // не лекция — считаем открытым (проверки для тестов идут отдельно)
      if (idx === 0) return true;
      const prevLecture = global[idx-1];
      const lecturePassed = !!lecturesPassed[prevLecture.path];
      const prevLevel = prevLecture.level;
      const prevTestPassed = hasTestForLecture(prevLecture.path) || (Object.values(testsPassed).filter(t => t.level === prevLevel && t.percent >= 70).length > 0);
      return lecturePassed && prevTestPassed;
    }catch(e){ return false; }
  }

  function applyLocks(){
    try{
      if (window.__LECTURE_CERT_AUTHENTICATED !== true) return;

      const global = buildGlobalLectureList();
      const lecturesPassed = readJSON('passed_lectures');
      const testsPassed = readJSON('passed_tests');

      function isResolvedPathUnlocked(resolvedPath){
        try{
          const normalize = (p) => (p||'').toString().replace(/\?.*$/,'').replace(/#.*$/,'').replace(/\\/g,'/');
          const idx = global.findIndex(g => normalize(g.path) === normalize(resolvedPath) || normalize(g.path) === resolvedPath);
          if (idx === -1) return true; // not a lecture path -> allow by default (other checks exist)
          if (idx === 0) return true;
          const prevLecture = global[idx-1];
          const lecturePassed = !!lecturesPassed[prevLecture.path];
          const prevLevel = prevLecture.level;
          const prevTestPassed = hasTestForLecture(prevLecture.path) || (Object.values(testsPassed).filter(t => t.level === prevLevel && t.percent >= 70).length > 0);
          return lecturePassed && prevTestPassed;
        }catch(e){ return false; }
      }

      try{
        document.querySelectorAll('.lec-lock-overlay').forEach(el=>el.remove());
        document.querySelectorAll('.lec-locked').forEach(el=>el.classList.remove('lec-locked'));
        document.querySelectorAll('[data-lock-applied]').forEach(el=>{ try{ delete el.dataset.lockApplied; }catch(e){} });
      }catch(e){}

      const lockElFor = (el, reason)=>{
        if (!el) return;
        if (el.dataset && el.dataset.lockApplied) return;
        el.dataset.lockApplied = '1';
        const parent = el.closest('li') || el.parentElement || el;
        try{ parent.style.position = parent.style.position || 'relative'; }catch(e){}
        const overlay = document.createElement('div');
        overlay.className = 'lec-lock-overlay';
        overlay.innerHTML = `<div class="lec-lock-ctrl">🔒</div>`;
        overlay.title = reason || 'Заблокировано — пройдите предыдущие материалы';
        overlay.addEventListener('click', (ev)=>{ ev.stopPropagation(); ev.preventDefault(); alert(overlay.title); });
        try{ parent.appendChild(overlay); }catch(e){}
      };

      if (!document.getElementById('lec-lock-style')){
        const s = document.createElement('style'); s.id = 'lec-lock-style'; s.textContent = `
          .lec-lock-overlay{ position:absolute; inset:0; background:rgba(0,0,0,0.56); display:flex; align-items:center; justify-content:center; border-radius:6px; z-index:60; }
          .lec-lock-overlay .lec-lock-ctrl{ color:#fff; font-size:22px; background:rgba(0,0,0,0.3); padding:10px 14px; border-radius:8px; border:1px solid rgba(255,255,255,0.06); }
          a.lec-locked{ filter:grayscale(60%) brightness(60%); }
        `; document.head.appendChild(s);
      }

      const anchors = Array.from(document.querySelectorAll('a[href]'));
      const normalize = (p) => (p||'').toString().replace(/\?.*$/,'').replace(/#.*$/,'').replace(/\\/g,'/');
      // Для разрешения первого теста каждого уровня
      const firstTestSeen = { base:false, advanced:false, university:false };

      anchors.forEach(a => {
        try{
          if (a.closest('.index-cert-container') || a.classList.contains('create-cert-level') || a.closest('#certificatesCard')) return;
          const href = a.getAttribute('href') || '';
          let resolvedPath = '';
          try{
            resolvedPath = new URL(href, window.location.href).pathname.replace(/\\/g,'/');
          }catch(e){
            const nHref = normalize(href);
            resolvedPath = nHref.startsWith('/') ? nHref : ('/' + nHref.replace(/^\/+/,''));
          }
          const idx = global.findIndex(g => normalize(g.path) === normalize(resolvedPath) || normalize(g.path) === resolvedPath);
          if (idx === -1) {
            // Если это ссылка на тест (в каталоге /test/), применим блокировку по уровню
            try{
              const lp = resolvedPath.toLowerCase();
              let testLevel = null;
              if (lp.indexOf('/test/baza/') !== -1) testLevel = 'base';
              else if (lp.indexOf('/test/prod/') !== -1) testLevel = 'advanced';
              else if (lp.indexOf('/test/dop/') !== -1) testLevel = 'university';
              if (testLevel){
                // Разрешаем первый тест уровня даже до прохождения всех лекций
                if (!firstTestSeen[testLevel]){ firstTestSeen[testLevel] = true; return; }
                const listLevel = blocks[testLevel] || [];
                const allLectsDone = listLevel.length === 0 ? false : listLevel.every(p => !!lecturesPassed[p]);
                if (!allLectsDone){ a.classList.add('lec-locked'); lockElFor(a, 'Тест заблокирован — сначала пройдите все лекции этого уровня'); }
                return;
              }
            }catch(e){}
            return;
          }
          
          let unlocked = false;
          try{ unlocked = isResolvedPathUnlocked(resolvedPath); }catch(e){ unlocked = false; }
          
          if (!unlocked){
            a.classList.add('lec-locked');
            lockElFor(a, 'Заблокировано — пройдите предыдущие лекции и тесты');
          }
        }catch(e){}
      });

      const testBtns = Array.from(document.querySelectorAll('.test-button, [data-test-level], button[data-level]'));
      testBtns.forEach(btn => {
        try{
          if (btn.closest('.index-cert-container') || btn.classList.contains('create-cert-level') || btn.closest('#certificatesCard')) return;
          const level = btn.getAttribute('data-level') || btn.getAttribute('data-test-level') || btn.dataset.level;
          if (!level) return;
          const list = blocks[level] || [];
          const allLecturesDone = list.length === 0 ? false : list.every(p => !!lecturesPassed[p]);
          // Если это первый тест для уровня — разрешаем даже без всех лекций
          if (level && !firstTestSeen[level]){ firstTestSeen[level] = true; return; }
          if (!allLecturesDone){
            btn.classList.add('lec-locked');
            lockElFor(btn, 'Тест заблокирован — сначала пройдите все лекции этого уровня');
          }
        }catch(e){}
      });

      // Глобальный перехват кликов по ссылкам/кнопкам — запрещаем переход, если путь заблокирован
      try{
        document.addEventListener('click', function(ev){
          try{
            const el = ev.target.closest && ev.target.closest('a[href], button[data-level], [data-href]');
            if (!el) return;
            let href = el.getAttribute && (el.getAttribute('href') || el.dataset && (el.dataset.href || el.dataset.level && null));
            // если это кнопка с data-level — не навигация
            if (!href && el.dataset && el.dataset.href) href = el.dataset.href;
            if (!href) return;
            const normalize = (p) => (p||'').toString().replace(/\?.*$/,'').replace(/#.*$/,'').replace(/\\/g,'/');
            let resolvedPath = '';
            try{ resolvedPath = new URL(href, window.location.href).pathname.replace(/\\/g,'/'); }catch(e){ const nHref = normalize(href); resolvedPath = nHref.startsWith('/')? nHref : ('/' + nHref.replace(/^\/+/,'')); }
            const unlocked = (function(){
              try{ const global = buildGlobalLectureList(); const lecturesPassed = readJSON('passed_lectures'); const testsPassed = readJSON('passed_tests');
                const idx = global.findIndex(g => normalize(g.path) === normalize(resolvedPath) || normalize(g.path) === resolvedPath);
                if (idx === -1) return true;
                if (idx === 0) return true;
                const prevLecture = global[idx-1]; const lecturePassed = !!lecturesPassed[prevLecture.path]; const prevLevel = prevLecture.level;
                const prevTestPassed = hasTestForLecture(prevLecture.path) || (Object.values(testsPassed).filter(t => t.level === prevLevel && t.percent >= 70).length > 0);
                return lecturePassed && prevTestPassed;
              }catch(e){ return false; }
            })();
            if (!unlocked){ ev.preventDefault(); ev.stopPropagation(); alert('Этот материал заблокирован — сначала пройдите тест предыдущего раздела.'); }
          }catch(e){}
        }, true);
      }catch(e){}

    }catch(e){ console.error('applyLocks err', e); }
  }

  const origMark = window._markLectureCompleted;
  window._markLectureCompleted = function(lectureId){
    try{ origMark(lectureId); }catch(e){}
    try{ applyLocks(); }catch(e){}
  };

  window._completeTest = function(level, score){
    const tests = readJSON('passed_tests');
    const testId = 'test_' + level + '_' + Date.now();
    // Попытаемся привязать тест к первой отмеченной лекции этого уровня, для которой ещё нет теста
    let lectureForTest = null;
    try{
      const global = buildGlobalLectureList();
      const lecturesPassed = readJSON('passed_lectures');
      for (let i=0;i<global.length;i++){
        const g = global[i];
        if (g.level !== level) continue;
        if (!lecturesPassed[g.path]) continue;
        // если для этой лекции ещё нет теста — привязываем
        const has = Object.values(tests).some(t => t && t.lecture === g.path && parseInt(t.percent||0,10) >= 70);
        if (!has){ lectureForTest = g.path; break; }
      }
    }catch(e){}
    tests[testId] = { level: level, percent: score, date: new Date().toISOString(), lecture: lectureForTest || null };
    writeJSON('passed_tests', tests);
    try{ applyLocks(); }catch(e){}
    try{ updateCertButton(); }catch(e){}
    try{ refreshBlockCertButtons(); }catch(e){}
    
    try{
      fetch('/api/test/complete', {
        method: 'POST',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ level: level, score: score })
      });
    }catch(e){}

    // Если тест сдан (проходной балл >= 70), автоматически открываем следующую непройденную лекцию
    try{
      const pass = parseInt(score||0, 10) >= 70;
      if (pass){
        try{
          const lecturesPassed = readJSON('passed_lectures');
          const global = buildGlobalLectureList();
          const next = global.find(g => !lecturesPassed[g.path]);
          if (next){
            console.info('[lectures_cert] test passed — navigating to next lecture', next.path);
            // Небольшая задержка, чтобы UI успел обновиться
            setTimeout(()=>{ try{ window.location.href = next.path; }catch(e){} }, 350);
          } else {
            console.info('[lectures_cert] test passed — но следующих лекций не найдено');
          }
        }catch(e){ console.error('[lectures_cert] error resolving next lecture', e); }
      }
    }catch(e){ console.error('[lectures_cert] post-complete navigation err', e); }
  };

  try{
    const testButtons = Array.from(document.querySelectorAll('.test-button'));
    testButtons.forEach(btn => {
      const card = document.querySelector('.test-card');
      if (card && !card.contains(btn)){
        let wrapper = card.querySelector('.test-button-wrapper');
        if (!wrapper){ wrapper = document.createElement('div'); wrapper.className = 'test-button-wrapper'; wrapper.style.textAlign = 'center'; wrapper.style.marginTop = '16px'; card.appendChild(wrapper); }
        try{ wrapper.appendChild(btn); }catch(e){}
      }
    });
  }catch(e){}

  function createIndexCertControls(){
    try{
      const p = window.location.pathname.replace(/\\/g,'/');
      if (!(p === '/' || p.endsWith('/index.html') || p === '/index')) return;
      const main = document.querySelector('main') || document.body;
      if (!main) return;
      if (main.querySelector('.index-cert-container')) return;

      const container = document.createElement('div');
      container.className = 'index-cert-container';

      const levels = ['base','advanced','university'];
      const labels = { base: 'Базовый', advanced: 'Продвинутый', university: 'Университет' };

      levels.forEach(l => {
        const card = document.createElement('div'); card.className = 'index-cert-card';
        const btn = document.createElement('button');
        btn.className = 'create-cert-level nav-button';
        btn.setAttribute('data-level', l);
        btn.textContent = labels[l] || l;
        const prog = document.createElement('div'); prog.className = 'cert-progress';
        const fill = document.createElement('div'); fill.className = 'cert-progress-fill'; prog.appendChild(fill);
        card.appendChild(btn);
        card.appendChild(prog);
        container.appendChild(card);
      });

      const certPlaceholder = document.getElementById('certPlaceholder');
      if (certPlaceholder) {
        certPlaceholder.appendChild(container);
        const certCard = document.getElementById('certificatesCard');
        if (certCard) certCard.style.display = '';
      } else {
        const actions = main.querySelector('.actions');
        if (actions) actions.insertAdjacentElement('afterend', container);
        else main.appendChild(container);
      }
      try{ bindBlockCertButtons(); }catch(e){}
      try{ refreshBlockCertButtons(); }catch(e){}
    }catch(e){}
  }

  try{
    const style = document.createElement('style');
    style.textContent = `
      .cert-lock { font-size:16px; }
      .cert-pct { margin-left:8px; background:rgba(22,26,31,0.8); color:var(--neon-green); padding:2px 6px; border-radius:4px; font-weight:700; font-size:12px; }
      .create-cert-level.nav-button { background: rgba(22,26,31,0.7); color: var(--neon-green); border: 2px solid var(--neon-green); padding:10px 12px; border-radius:8px; min-width:140px; font-family: 'Share Tech Mono', monospace; }
      .create-cert-level.nav-button::before { content: ''; position: absolute; top: 0; left: -100%; width:100%; height:100%; background: linear-gradient(90deg, transparent, rgba(0,255,136,0.06), transparent); transition: 0.5s; z-index: -1; }
      .create-cert-level.nav-button:hover { color: var(--neon-green); transform: translateY(-3px); box-shadow: 0 0 12px rgba(0,255,136,0.08); }
      .test-button { display:inline-block; padding:10px 14px; background:#2c7be5; color:#fff; border-radius:8px; text-decoration:none; }
      .index-cert-container { display:flex; gap:12px; flex-wrap:wrap; align-items:center; margin-top:18px; }
      .index-cert-card { display:flex; flex-direction:column; align-items:flex-start; gap:8px; padding:12px; background: var(--card-bg); color: #d3f9f8; border-radius:10px; box-shadow:0 6px 22px rgba(0,0,0,0.45); border-left:4px solid var(--neon-blue); }
      .index-cert-card .create-cert-level { display:inline-flex; align-items:center; gap:8px; position:relative; }
      .cert-progress { width:160px; height:8px; background: rgba(255,255,255,0.03); border-radius:8px; overflow:hidden; }
      .cert-progress-fill { height:100%; width:0%; background: linear-gradient(90deg, var(--neon-green), var(--neon-blue)); transition: width 520ms ease; }
      .cert-progress-fill.pulse { animation: pulse 700ms ease; }
      @keyframes pulse { 0%{ transform:scaleX(1); } 50%{ transform:scaleX(1.06); } 100%{ transform:scaleX(1); } }
    `;
    document.head.appendChild(style);
  }catch(e){}

})();