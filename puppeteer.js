const puppeteer = require('puppeteer');

async function fetchWithPuppeteer(url) {
    const browser = await puppeteer.launch();
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'networkidle2' });
    const html = await page.content();
    await browser.close();
    return html;
}

module.exports = fetchWithPuppeteer;

// Интеграция с server.js:
const fetchWithPuppeteer = require('./puppeteer');

app.get('/clone-js', async (req, res) => {
    const { url } = req.query;
    try {
        const html = await fetchWithPuppeteer(url);
        res.send(html);
    } catch (error) {
        res.status(500).json({ error: 'Puppeteer failed' });
    }
});