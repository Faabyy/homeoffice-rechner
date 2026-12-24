// Lädt die Schrift Inter (SIL Open Font License) von Google Fonts nach fonts/.
const https = require('https');
const fs = require('fs');
const path = require('path');

const get = (url, headers) => new Promise((resolve, reject) => https.get(url, { headers }, res => {
  const chunks = [];
  res.on('data', c => chunks.push(c));
  res.on('end', () => resolve(Buffer.concat(chunks)));
}).on('error', reject));

(async () => {
  const dir = path.join(__dirname, 'fonts');
  fs.mkdirSync(dir, { recursive: true });
  // Ohne woff2-fähigen User-Agent liefert Google TTF-Dateien, eine je Stärke
  const css = (await get('https://fonts.googleapis.com/css2?family=Inter:wght@400..800', { 'User-Agent': 'Mozilla/5.0' })).toString();
  for (const m of css.matchAll(/font-weight: (\d+);[\s\S]*?url\((.*?)\)/g)) {
    fs.writeFileSync(path.join(dir, `inter-${m[1]}.ttf`), await get(m[2]));
    console.log(`inter-${m[1]}.ttf`);
  }
})();
