/**
 * Makes light WebP copies of the photos for the site:
 *   sauna__1.jpg → sauna__1.sm.webp (tiles), sauna__1.lg.webp (full screen)
 *                  and sauna__1.phone.webp (portrait crop for the first screen on phones)
 *   hero__1.jpg → the same copies for the photos on the first screen
 *
 * Usage: npm run images:variants -- <folder with originals> <output folder>
 * Then upload the output files to the Amvera /data storage next to the originals.
 * Originals are never changed; existing copies are skipped.
 */

import sharp from 'sharp'
import fs from 'fs/promises'
import path from 'path'

const IMAGE_RE = /^[a-z-]+__\d+\.(jpe?g|png|webp)$/i
const SIZES = [
  { suffix: 'sm', width: 800, height: 800, fit: 'inside', quality: 72 },
  { suffix: 'lg', width: 2000, height: 2000, fit: 'inside', quality: 78 },
  { suffix: 'phone', width: 900, height: 1350, fit: 'cover', quality: 70 },
]

const [input, output] = process.argv.slice(2)
if (!input || !output) {
  console.error('Usage: npm run images:variants -- <input folder> <output folder>')
  process.exit(1)
}

await fs.mkdir(output, { recursive: true })
const names = (await fs.readdir(input)).filter((name) => IMAGE_RE.test(name))
let before = 0
const after = { sm: 0, lg: 0, phone: 0 }

for (const name of names) {
  const source = path.join(input, name)
  before += (await fs.stat(source)).size
  for (const { suffix, width, height, fit, quality } of SIZES) {
    const target = path.join(output, `${path.parse(name).name}.${suffix}.webp`)
    const exists = await fs.access(target).then(() => true, () => false)
    if (!exists) {
      await sharp(source)
        .rotate()
        .resize(width, height, { fit, withoutEnlargement: true })
        .webp({ quality })
        .toFile(target)
    }
    after[suffix] += (await fs.stat(target)).size
  }
}

const mb = (bytes) => `${(bytes / 1e6).toFixed(1)} MB`
console.log(`${names.length} photos: originals ${mb(before)}, sm ${mb(after.sm)}, lg ${mb(after.lg)}, phone ${mb(after.phone)}`)
