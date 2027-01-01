/**
 * Makes light WebP copies of the photos for the site:
 *   sauna__1.jpg → sauna__1.sm.webp (tiles) and sauna__1.lg.webp (full screen)
 *   hero-mobile.jpg, hero-desktop.jpg or hero.jpg → the same name in .webp (main photo of the home page)
 *
 * Usage: npm run images:variants -- <folder with originals> <output folder>
 * Then upload the output files to the Amvera /data storage next to the originals.
 * Originals are never changed; existing gallery copies are skipped.
 */

import sharp from 'sharp'
import fs from 'fs/promises'
import path from 'path'

const IMAGE_RE = /^[a-z-]+__\d+\.(jpe?g|png|webp)$/i
const HERO_RE = /^hero(-mobile|-desktop)?\.(jpe?g|png|webp)$/i
const SIZES = [
  { suffix: 'sm', box: 800, quality: 72 },
  { suffix: 'lg', box: 2000, quality: 78 },
]

const [input, output] = process.argv.slice(2)
if (!input || !output) {
  console.error('Usage: npm run images:variants -- <input folder> <output folder>')
  process.exit(1)
}

await fs.mkdir(output, { recursive: true })
const names = (await fs.readdir(input)).filter((name) => IMAGE_RE.test(name))
let before = 0
const after = { sm: 0, lg: 0 }

for (const name of names) {
  const source = path.join(input, name)
  before += (await fs.stat(source)).size
  for (const { suffix, box, quality } of SIZES) {
    const target = path.join(output, `${path.parse(name).name}.${suffix}.webp`)
    const exists = await fs.access(target).then(() => true, () => false)
    if (!exists) {
      await sharp(source)
        .rotate()
        .resize(box, box, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality })
        .toFile(target)
    }
    after[suffix] += (await fs.stat(target)).size
  }
}

for (const name of (await fs.readdir(input)).filter((file) => HERO_RE.test(file))) {
  const target = path.join(output, `${path.parse(name).name}.webp`)
  // The main photo keeps its name, so it is always made again
  await sharp(path.join(input, name))
    .rotate()
    .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 74 })
    .toFile(target)
  console.log(`${name} → ${path.basename(target)}, ${Math.round((await fs.stat(target)).size / 1024)} KB`)
}

const mb = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`
console.log(`${names.length} photos: originals ${mb(before)}, sm ${mb(after.sm)}, lg ${mb(after.lg)}`)
