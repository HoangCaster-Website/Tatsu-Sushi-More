import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);
const ROOT = process.cwd();
const IMG_OUT = path.join(ROOT, 'public', 'assets', 'images');
const VID_OUT = path.join(ROOT, 'public', 'assets', 'videos');
const MENU_OUT = path.join(ROOT, 'public', 'assets', 'menu');

fs.mkdirSync(IMG_OUT, { recursive: true });
fs.mkdirSync(VID_OUT, { recursive: true });
fs.mkdirSync(MENU_OUT, { recursive: true });

async function processImages() {
  console.log('Processing images to WebP...');

  const images = [
    { src: 'logo.jpg', out: 'logo.webp', maxWidth: 600, quality: 90 },
    { src: 'background.png', out: 'background.webp', maxWidth: 1920, quality: 84 },
    { src: '1.jpg', out: '1.webp', maxWidth: 1400, quality: 84 },
    { src: '2.jpg', out: '2.webp', maxWidth: 1400, quality: 84 },
    { src: '3.jpg', out: '3.webp', maxWidth: 1400, quality: 84 },
  ];

  for (const item of images) {
    const srcPath = path.join(ROOT, item.src);
    const outPath = path.join(IMG_OUT, item.out);
    await sharp(srcPath)
      .rotate()
      .resize({ width: item.maxWidth, withoutEnlargement: true })
      .webp({ quality: item.quality })
      .toFile(outPath);
    const sizeKB = Math.round(fs.statSync(outPath).size / 1024);
    console.log(`  -> ${item.out} (${sizeKB} KB)`);
  }

  // 4.jpg has solid brown letterbox bars at top and bottom; trim only the solid bars while preserving 100% of the dish
  const img4Path = path.join(ROOT, '4.jpg');
  const img4Meta = await sharp(img4Path).metadata();
  const trimTop = Math.round(img4Meta.height * 0.195);
  const trimHeight = Math.round(img4Meta.height * 0.61);
  await sharp(img4Path)
    .extract({ left: 0, top: trimTop, width: img4Meta.width, height: trimHeight })
    .resize({ width: 1400, withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(path.join(IMG_OUT, '4.webp'));
  console.log(`  -> 4.webp (${Math.round(fs.statSync(path.join(IMG_OUT, '4.webp')).size / 1024)} KB, letterbox trimmed)`);

  // Generate favicons and OG image from logo & 1.jpg
  await sharp(path.join(ROOT, 'logo.jpg'))
    .resize(32, 32, { fit: 'cover' })
    .png()
    .toFile(path.join(IMG_OUT, 'favicon-32.png'));

  await sharp(path.join(ROOT, 'logo.jpg'))
    .resize(180, 180, { fit: 'cover' })
    .png()
    .toFile(path.join(IMG_OUT, 'apple-touch-icon.png'));

  await sharp(path.join(ROOT, 'background.png'))
    .resize(1200, 630, { fit: 'cover', position: 'center' })
    .jpeg({ quality: 84 })
    .toFile(path.join(IMG_OUT, 'og-image.jpg'));

  console.log('  -> favicon-32.png, apple-touch-icon.png, og-image.jpg created.');
}

async function processVideos() {
  console.log('Optimizing videos and generating WebP posters...');
  const videos = [
    { src: 'video1.mp4', out: 'video1.mp4', poster: 'video1-poster.webp', crf: '26', maxW: 720, seek: '00:00:02', mute: true },
    { src: 'video2.mp4', out: 'video2.mp4', poster: 'video2-poster.webp', crf: '28', maxW: 540, seek: '00:00:01', mute: false },
    { src: 'video3.mp4', out: 'video3.mp4', poster: 'video3-poster.webp', crf: '28', maxW: 540, seek: '00:00:02', mute: false },
    { src: 'video4.mp4', out: 'video4.mp4', poster: 'video4-poster.webp', crf: '28', maxW: 540, seek: '00:00:02', mute: false },
  ];

  for (const v of videos) {
    const srcPath = path.join(ROOT, v.src);
    const outPath = path.join(VID_OUT, v.out);
    const tmpPosterPng = path.join(VID_OUT, `${v.out}.tmp.png`);
    const posterPath = path.join(VID_OUT, v.poster);

    const args = [
      '-y',
      '-i', srcPath,
      '-vf', `scale='min(${v.maxW},iw)':-2`,
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', v.crf,
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
    ];

    if (v.mute) {
      args.push('-an');
    } else {
      args.push('-c:a', 'aac', '-b:a', '96k');
    }
    args.push(outPath);

    await execFileAsync(ffmpegPath, args);
    const origMB = (fs.statSync(srcPath).size / (1024 * 1024)).toFixed(2);
    const newMB = (fs.statSync(outPath).size / (1024 * 1024)).toFixed(2);
    console.log(`  -> ${v.out}: ${origMB} MB -> ${newMB} MB`);

    // Extract poster frame
    await execFileAsync(ffmpegPath, [
      '-y',
      '-ss', v.seek,
      '-i', srcPath,
      '-vframes', '1',
      '-q:v', '2',
      tmpPosterPng,
    ]);
    await sharp(tmpPosterPng)
      .resize({ width: 720, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(posterPath);
    fs.unlinkSync(tmpPosterPng);
    console.log(`  -> ${v.poster} (${Math.round(fs.statSync(posterPath).size / 1024)} KB)`);
  }
}

function copyMenuPdf() {
  const srcPdf = path.join(ROOT, 'menu_2-7.pdf');
  const outPdf = path.join(MENU_OUT, 'tatsu-speisekarte.pdf');
  fs.copyFileSync(srcPdf, outPdf);
  console.log('Copied menu_2-7.pdf -> public/assets/menu/tatsu-speisekarte.pdf');
}

await processImages();
await processVideos();
copyMenuPdf();
console.log('All media assets optimized successfully.');
