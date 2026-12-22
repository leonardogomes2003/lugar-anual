// Gera os ícones da app a partir de public/logo-fcp.png.
// Corre sozinho antes de "npm run dev" e "npm run build".
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const publico = fileURLToPath(new URL('../public/', import.meta.url))
const logo = `${publico}logo-fcp.png`
const FUNDO = '#060b18'

// "ocupacao" é a parte do ícone que o emblema preenche. O Android corta os
// ícones "maskable", por isso esse leva mais margem.
const icones = [
  { ficheiro: 'icon-192.png', lado: 192, ocupacao: 0.8 },
  { ficheiro: 'icon-512.png', lado: 512, ocupacao: 0.8 },
  { ficheiro: 'icon-maskable-512.png', lado: 512, ocupacao: 0.58 },
  { ficheiro: 'apple-touch-icon.png', lado: 180, ocupacao: 0.76 },
]

await mkdir(`${publico}icons`, { recursive: true })
for (const { ficheiro, lado, ocupacao } of icones) {
  const dentro = Math.round(lado * ocupacao)
  const emblema = await sharp(logo)
    .resize(dentro, dentro, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
  await sharp({ create: { width: lado, height: lado, channels: 4, background: FUNDO } })
    .composite([{ input: emblema, gravity: 'centre' }])
    .png()
    .toFile(`${publico}icons/${ficheiro}`)
}
console.log(`${icones.length} ícones gerados a partir de public/logo-fcp.png`)
