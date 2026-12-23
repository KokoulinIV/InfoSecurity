let blockId = 0;

function addBlock() {
  const container = document.getElementById("blocksContainer");
  const block = document.createElement("div");
  block.className = "block";
  block.setAttribute("data-id", blockId++);

  block.innerHTML = `
    <label>Заголовок блока:</label>
    <input type="text" class="block-title" placeholder="Введите заголовок...">

    <label>Текст:</label>
    <textarea class="block-text" rows="4" placeholder="Введите текст..."></textarea>

    <label>Список (по одному элементу на строку):</label>
    <textarea class="block-list" rows="3" placeholder="Введите список..."></textarea>
  `;

  container.appendChild(block);
}

function generateLecture() {
  const title = document.getElementById("lectureTitle").value.trim();
  const blocks = document.querySelectorAll(".block");
  let html = `<div class="lecture-preview">\n<h2>${title}</h2>`;

  blocks.forEach(block => {
    const blockTitle = block.querySelector(".block-title").value.trim();
    const blockText = block.querySelector(".block-text").value.trim();
    const blockList = block.querySelector(".block-list").value.trim().split("\n").filter(Boolean);

    html += `<div class="lecture-block">`;
    if (blockTitle) html += `<h3>${blockTitle}</h3>`;
    if (blockText) html += `<p>${blockText}</p>`;
    if (blockList.length) {
      html += `<ul>`;
      blockList.forEach(item => {
        html += `<li>${item}</li>`;
      });
      html += `</ul>`;
    }
    html += `</div>`;
  });

  html += `</div>`;
  document.getElementById("preview").innerHTML = html;
}

function editLecture() {
  document.getElementById("preview").innerHTML = "";
}

function generateLectureHTML() {
  const title = document.getElementById("lectureTitle").value.trim();
  const blocks = document.querySelectorAll(".block");

  let html = `<div class="lecture-container">\n`;
  if (title) {
    html += `  <h1>${title}</h1>\n`;
  }

  blocks.forEach(block => {
    const blockTitle = block.querySelector(".block-title").value.trim();
    const blockText = block.querySelector(".block-text").value.trim();
    const blockList = block.querySelector(".block-list").value.trim().split("\n").filter(Boolean);

    html += `  <div class="lecture-block">\n`;
    if (blockTitle) html += `    <h3>${blockTitle}</h3>\n`;
    if (blockText) html += `    <p>${blockText}</p>\n`;
    if (blockList.length > 0) {
      html += `    <ul>\n`;
      blockList.forEach(item => html += `      <li>${item}</li>\n`);
      html += `    </ul>\n`;
    }
    html += `  </div>\n`;
  });

  html += `</div>`;

  document.getElementById("lecture-html-output").textContent = html;
}

function downloadLectureHTML() {
  generateLectureHTML(); // сначала сгенерировать код

  const htmlContent = document.getElementById("lecture-html-output").textContent;
  const blob = new Blob([htmlContent], { type: "text/html" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "lecture.html";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}