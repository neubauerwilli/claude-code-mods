// Goldfäden: ein Band aus feinen Lichtfäden auf Schwarz, dazwischen treibt Goldstaub. Die Maus zieht die Fäden zu sich.
import {
  abs, buffer, clamp, cos, dot, exp, floor, fract, length, mix, picture, pointers, pow, range, shader,
  sin, size, smoothstep, step, time, values, vec2, vec3, vec4,
} from 'claude-code/shader'

const lage = values({ arbeit: [0, 1] })

const hash = (p: vec2): number => fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)
// Zufallsmuster als kleine Textur, einmal gerechnet: viel schneller als Rauschen je Bildpunkt.
const korn = buffer({ size: [256, 256], once: true, float: 16, wrap: 'repeat', filter: 'linear' }, (p): vec4 =>
  vec4(hash(p.cell), hash(vec2(p.cell + 37.2)), hash(vec2(p.cell + 71.9)), hash(vec2(p.cell + 113.5))))
const rausch = (p: vec2): number => {
  const i = floor(p)
  const f = fract(p)
  return korn.sample(vec2((i + f * f * (3 - 2 * f) + 0.5) / 256)).r
}

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  let zug = 0
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y)
    zug = zug + weg.y * exp(-dot(weg, weg) * 14) * clamp(1 - m.gone, 0, 1)
  }
  const t = time * 0.1
  const x = q.x
  const y = q.y + zug * 0.55
  let c = vec3(0.008, 0.0075, 0.008)
  c = vec3(c + vec3(0.1, 0.066, 0.022) * exp(-length(vec2(q - vec2(breit * 0.33, 0.24)) * vec2(0.8, 1.2)) * 3.6))
  c = vec3(c + vec3(0.055, 0.032, 0.012) * exp(-length(vec2(q - vec2(-breit * 0.42, -0.36))) * 3.8))
  // Weite, in der sich das Band öffnet und schließt.
  const weite = 0.05 + 0.2 * (0.5 + 0.5 * sin(x * 1.5 + t * 1.1 + 0.6)) 
  const mitte = 0.17 * sin(x * 1.25 - t * 0.9 + 0.4) + 0.05 * sin(x * 3.1 + t * 1.3) + x * 0.13
  for (const i of range(34)) {
    const s = i / 33 - 0.5
    const eigen = 0.028 * sin(x * (2.2 + 1.7 * s) + t * (2.4 + s) + i * 0.37)
    const linie = mitte + s * weite * 2 * cos(x * 1.05 + t * 0.7 + s * 1.4) + eigen
    const d = abs(y - linie)
    const fein = 0.00062 / (d + 0.00085)
    const lauf = 0.4 + 0.6 * pow(0.5 + 0.5 * sin(x * 2.3 - time * (0.22 + 0.2 * lage.arbeit) + i * 0.45), 3)
    const farbe = vec3(mix(vec3(0.72, 0.42, 0.13), vec3(1, 0.87, 0.58), 0.5 + 0.5 * sin(i * 0.8 + x * 2)))
    c = vec3(c + farbe * (fein * fein * 0.95 + fein * 0.17) * lauf)
  }
  // Staub in drei Tiefen
  for (const k of range(3)) {
    const g = vec2(q * (15 + 9 * k) + vec2(time * (0.05 + 0.03 * k), time * 0.06 + k * 9))
    const id = floor(g)
    const h = hash(vec2(id + k * 31))
    const v = vec2(fract(g) - 0.5 - vec2(h - 0.5, hash(vec2(id + 3.3)) - 0.5) * 0.7)
    const blink = pow(0.5 + 0.5 * sin(time * (0.5 + h) + h * 80), 4)
    c = vec3(c + vec3(1, 0.78, 0.42) * step(0.72, h) * smoothstep(0.075, 0, length(v)) * blink * (0.5 - 0.1 * k + 0.35 * lage.arbeit))
  }
  c = vec3(c * mix(0.6, 1.3, smoothstep(0.05, 0.42, abs(q.x) / breit)))
  c = vec3(1 - exp(-c * 1.7))
  return vec4(c + (hash(p.pixel) - 0.5) / 160, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
