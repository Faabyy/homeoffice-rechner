// Nimmt video.html Bild für Bild auf und baut daraus werbevideo.mp4 (1920×1080, 30 fps, mit Musik).
//
//   node render.js                    ganzes Video
//   node render.js --stills 2,10,18   nur Standbilder (still-<t>.png) zum Prüfen
//
// Braucht playwright-core (oder den Ordner, in dem es installiert ist, in PLAYWRIGHT), einen Chromium
// (Pfad in CHROMIUM, sonst der von Playwright) und ffmpeg (FFMPEG, sonst ffmpeg im PATH). Die Musik kommt aus
// musik.py (musik.wav), die Schrift Inter aus fonts/ (lädt fonts.js herunter).
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT ? path.join(process.env.PLAYWRIGHT, 'node_modules/playwright-core') : 'playwright-core');

const DIR = __dirname;
const FPS = 30;
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const stillsArg = process.argv.indexOf('--stills');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await page.goto('file://' + path.join(DIR, 'video.html') + '?render');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(i => i.decode()));
  });
  const duration = await page.evaluate(() => window.DURATION);
  const shot = t => page.evaluate(t => window.render(t), t).then(() => page.screenshot({ type: 'png' }));

  if (stillsArg > 0) {
    for (const t of process.argv[stillsArg + 1].split(',').map(Number)) {
      await page.evaluate(t => window.render(t), t);
      await page.screenshot({ path: path.join(DIR, `still-${t}.png`) });
    }
    await browser.close();
    return;
  }

  const ff = spawn(FFMPEG, [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-i', path.join(DIR, 'musik.wav'),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    '-c:a', 'aac', '-b:a', '192k', '-shortest',
    path.join(DIR, 'werbevideo.mp4'),
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const frames = Math.round(duration * FPS);
  for (let i = 0; i < frames; i++) {
    const png = await shot(i / FPS);
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) process.stdout.write(`Bild ${i}/${frames}\n`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  console.log('fertig: werbevideo.mp4');
})();
