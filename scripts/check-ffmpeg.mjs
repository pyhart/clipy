import { detectFfmpeg } from '../server/services/ffmpeg.js';

const info = await detectFfmpeg();
console.log(JSON.stringify(info, null, 2));
if (!info.ffmpeg) {
  console.error('FFmpeg not found. Install FFmpeg to enable video rendering and probing.');
  process.exit(1);
}
