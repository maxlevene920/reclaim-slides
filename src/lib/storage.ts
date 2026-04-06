import fs from 'fs';
import path from 'path';
import { Slideshow } from './types';

const DATA_DIR = path.join(process.cwd(), 'data', 'slideshows');
const PUBLIC_SLIDES_DIR = path.join(process.cwd(), 'public', 'slides');

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function getSlideshowPath(id: string): string {
  return path.join(DATA_DIR, `${id}.json`);
}

export function getSlideshowImageDir(id: string): string {
  return path.join(PUBLIC_SLIDES_DIR, id);
}

export function saveSlideshow(slideshow: Slideshow): void {
  ensureDir(DATA_DIR);
  const filePath = getSlideshowPath(slideshow.id);
  fs.writeFileSync(filePath, JSON.stringify(slideshow, null, 2));
}

export function getSlideshow(id: string): Slideshow | null {
  const filePath = getSlideshowPath(id);
  if (!fs.existsSync(filePath)) return null;
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data) as Slideshow;
}

export function listSlideshows(): Slideshow[] {
  ensureDir(DATA_DIR);
  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'));
  const slideshows: Slideshow[] = [];
  for (const file of files) {
    try {
      const data = fs.readFileSync(path.join(DATA_DIR, file), 'utf-8');
      slideshows.push(JSON.parse(data) as Slideshow);
    } catch {
      // skip corrupt files
    }
  }
  return slideshows.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function deleteSlideshow(id: string): boolean {
  const filePath = getSlideshowPath(id);
  if (!fs.existsSync(filePath)) return false;
  fs.unlinkSync(filePath);

  // Remove image directory
  const imageDir = getSlideshowImageDir(id);
  if (fs.existsSync(imageDir)) {
    fs.rmSync(imageDir, { recursive: true, force: true });
  }
  return true;
}

export function saveSlideImage(
  slideshowId: string,
  slideIndex: number,
  imageBuffer: Buffer
): string {
  const imageDir = getSlideshowImageDir(slideshowId);
  ensureDir(imageDir);
  const filename = `slide-${String(slideIndex + 1).padStart(2, '0')}.png`;
  const filePath = path.join(imageDir, filename);
  fs.writeFileSync(filePath, imageBuffer);
  return `/slides/${slideshowId}/${filename}`;
}

export function readSlideImageAsBase64(
  slideshowId: string,
  slideIndex: number
): string | null {
  const imageDir = getSlideshowImageDir(slideshowId);
  const filename = `slide-${String(slideIndex + 1).padStart(2, '0')}.png`;
  const filePath = path.join(imageDir, filename);
  if (!fs.existsSync(filePath)) return null;
  return fs.readFileSync(filePath).toString('base64');
}
