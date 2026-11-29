/* global document, Image */
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const publicDir = new URL('../public/', import.meta.url)
const asset = (name) => new URL(name, publicDir)
const sources = await Promise.all(
  ['logo-light', 'logo-dark', 'app-icon'].map(async (name) => {
    const png = await readFile(asset(`branding/${name}.png`))
    return [name, `data:image/png;base64,${png.toString('base64')}`]
  }),
)
const faviconSizes = [16, 32, 48]
const channel = process.env.EW_BRANDING_BROWSER_CHANNEL
const browser = await chromium.launch(channel ? { channel } : {})
let images
try {
  const page = await browser.newPage()
  images = await page.evaluate(
    async ({ sources, faviconSizes }) => {
      const output = {}
      function canvas(width, height) {
        const el = Object.assign(document.createElement('canvas'), { width, height })
        const ctx = el.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        return { el, ctx }
      }
      function save(path, el, mime = 'image/png') {
        output[path] = el.toDataURL(mime, 0.94).split(',')[1]
      }
      function contain(ctx, source, width, height) {
        const scale = Math.min(width / source.width, height / source.height)
        const w = source.width * scale
        const h = source.height * scale
        ctx.drawImage(source, (ctx.canvas.width - w) / 2, (ctx.canvas.height - h) / 2, w, h)
      }
      function trim(image) {
        const { ctx } = canvas(image.width, image.height)
        ctx.drawImage(image, 0, 0)
        const { data } = ctx.getImageData(0, 0, image.width, image.height)
        let left = image.width,
          top = image.height,
          right = -1,
          bottom = -1
        for (let y = 0; y < image.height; y++) {
          for (let x = 0; x < image.width; x++) {
            if (!data[(y * image.width + x) * 4 + 3]) continue
            left = Math.min(left, x)
            top = Math.min(top, y)
            right = Math.max(right, x)
            bottom = Math.max(bottom, y)
          }
        }
        if (right < left) throw new Error('Brand artwork is fully transparent')
        const { el, ctx: trimmed } = canvas(right - left + 1, bottom - top + 1)
        trimmed.drawImage(image, -left, -top)
        return el
      }
      for (const [name, src] of sources) {
        const image = new Image()
        image.src = src
        await image.decode()
        const artwork = trim(image)
        if (name.startsWith('logo-')) {
          // Identical output boxes reserve the same space when the theme changes.
          const { el, ctx } = canvas(780, 260)
          contain(ctx, artwork, 780, 260)
          save(`branding/${name}.webp`, el, 'image/webp')
          continue
        }
        for (const size of [...faviconSizes, 180, 192, 512]) {
          const { el, ctx } = canvas(size, size)
          contain(ctx, artwork, size, size)
          const file = size === 180 ? 'apple-touch-icon' : size < 180 ? `favicon-${size}` : `icon-${size}`
          save(`icons/${file}.png`, el)
        }
        const mask = canvas(512, 512)
        mask.ctx.fillStyle = '#071323'
        mask.ctx.fillRect(0, 0, 512, 512)
        // 284px square fits entirely inside the centered 80%-diameter safe circle.
        contain(mask.ctx, artwork, 284, 284)
        save('icons/icon-maskable-512.png', mask.el)
        const social = canvas(1200, 630)
        social.ctx.fillStyle = '#071323'
        social.ctx.fillRect(0, 0, 1200, 630)
        contain(social.ctx, artwork, 430, 430)
        save('og-image.png', social.el)
      }
      return output
    },
    { sources, faviconSizes },
  )
} finally {
  await browser.close()
}

const faviconFrames = faviconSizes.map((size) => Buffer.from(images[`icons/favicon-${size}.png`], 'base64'))
const ico = Buffer.alloc(6 + 16 * faviconFrames.length)
ico.writeUInt16LE(1, 2)
ico.writeUInt16LE(faviconFrames.length, 4)
let offset = ico.length
faviconFrames.forEach((frame, i) => {
  const entry = 6 + i * 16
  ico[entry] = ico[entry + 1] = faviconSizes[i]
  ico.writeUInt16LE(1, entry + 4)
  ico.writeUInt16LE(32, entry + 6)
  ico.writeUInt32LE(frame.length, entry + 8)
  ico.writeUInt32LE(offset, entry + 12)
  offset += frame.length
})
await Promise.all([
  ...Object.entries(images).map(([path, bytes]) => writeFile(asset(path), Buffer.from(bytes, 'base64'))),
  writeFile(asset('favicon.ico'), Buffer.concat([ico, ...faviconFrames])),
])
console.log('Generated official ELECTRO WADIA logos, favicon, PWA icons, and social image.')
