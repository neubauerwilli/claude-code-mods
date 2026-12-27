// Nordlicht: hohe Lichtvorhänge über einem Bergsee, der alles spiegelt. Die Maus lässt den Himmel an ihrer Stelle aufleuchten.
import {
  abs, buffer, clamp, dot, exp, floor, fract, length, max, mix, picture, pointers, shader, sin, size,
  smoothstep, step, time, values, vec2, vec3, vec4,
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

const sterne = (p: vec2): number => {
  const c = vec2(p * 42)
  const id = floor(c)
  const h = hash(id)
  const mitte = vec2(0.2 + 0.6 * hash(vec2(id + 7.3)), 0.2 + 0.6 * hash(vec2(id + 19.1)))
  return smoothstep(0.7, 1, h) * smoothstep(0.075, 0, length(vec2(fract(c) - mitte))) * (0.65 + 0.35 * sin(time * (0.5 + h) + h * 90))
}

const vorhang = (q: vec2, nr: number, hoehe: number, lauf: number): vec3 => {
  const t = time * lauf
  const bieg = 0.11 * sin(q.x * 2.1 + t * 0.5 + nr * 2.4) + 0.05 * sin(q.x * 5.3 - t * 0.8 + nr) + 0.07 * (rausch(vec2(q.x * 2.2 + nr * 9, t * 0.22)) - 0.5)
  const unten = hoehe + bieg + q.x * (0.13 - 0.1 * nr)
  const d = q.y - unten
  const x = q.x + bieg * 1.6
  const strahl = 0.35 + 0.65 * rausch(vec2(x * 24 + nr * 5, t * 0.6)) * (0.55 + 0.9 * rausch(vec2(x * 72, t * 0.9 + nr)))
  const lang = 0.13 + 0.16 * rausch(vec2(x * 3.4 + nr * 3, t * 0.25 + 4))
  const auf = smoothstep(-0.018, 0.012, d) * exp(-max(d, 0) / lang)
  const wo = smoothstep(0.12, 0.7, rausch(vec2(q.x * 1.3 + nr * 11, t * 0.13)))
  const f = clamp(d / (lang * 2.1), 0, 1)
  const farbe = vec3(mix(vec3(0.12, 0.95, 0.5), mix(vec3(0.1, 0.55, 0.75), vec3(0.55, 0.16, 0.75), f), smoothstep(0.1, 0.75, f)))
  return vec3(farbe * (auf * strahl * wo))
}

const grat = (x: number, art: number): number =>
  0.15 * rausch(vec2(x * 1.7 + art * 7, art)) + 0.11 * (1 - abs(rausch(vec2(x * 4.1 + art * 3, art + 2)) * 2 - 1)) + 0.045 * (1 - abs(rausch(vec2(x * 10, art + 4)) * 2 - 1)) + 0.02 * rausch(vec2(x * 29, art + 6)) + 0.008 * rausch(vec2(x * 70, art + 8)) - 0.05

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  let q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  const ufer = -0.285
  const see = step(q.y, ufer)
  const tief = max(ufer - q.y, 0)
  const welle = (rausch(vec2(q.x * 7, tief * 90 / (0.25 + tief * 2) + time * 0.5)) - 0.5) * 0.05 * smoothstep(0, 0.12, tief)
  q = vec2(q.x + welle * 0.35 * see, see > 0.5 ? ufer + tief * 1.25 + welle : q.y)
  let nah = 0
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y)
    nah = max(nah, exp(-dot(weg, weg) * 9) * clamp(1 - m.gone, 0, 1))
  }
  let c = vec3(mix(vec3(0.016, 0.045, 0.07), vec3(0.004, 0.008, 0.024), smoothstep(-0.25, 0.45, q.y)))
  c = vec3(c + vec3(0.8, 0.9, 1) * sterne(q) * 0.9 * smoothstep(-0.2, 0.15, q.y))
  const kraft = 0.8 + 0.4 * lage.arbeit + 0.7 * nah
  const licht = vec3(vorhang(q, 0, 0.02, 0.5) * 1.1 + vorhang(vec2(q.x * 0.9 + 0.3, q.y), 1, 0.13, 0.38) * 0.8 + vorhang(vec2(q.x * 1.2 - 0.4, q.y), 2, -0.1, 0.6) * 0.55)
  c = vec3(c + licht * kraft)
  c = vec3(c + vec3(0.02, 0.14, 0.1) * exp(-abs(q.y - 0.02) * 5) * 0.55 * kraft)
  // Drei Bergketten, die nahen dunkler; Schnee fängt das grüne Licht.
  const g1 = -0.275 + grat(q.x + 3, 1) * (0.5 + 0.75 * smoothstep(0, 0.5, abs(q.x) / breit))
  const g2 = -0.3 + grat(q.x * 1.3 + 9, 2) * (0.3 + 0.6 * smoothstep(0, 0.5, abs(q.x) / breit))
  const schnee = smoothstep(0.35, 0.75, rausch(vec2(q.x * 44 + (q.y - g1) * 60, (q.y - g1) * 26)) * 0.6 + rausch(vec2(q.x * 110, q.y * 90)) * 0.4) * smoothstep(g1 - 0.15, g1, q.y)
  const m1 = smoothstep(0.003, -0.003, q.y - g1)
  const m2 = smoothstep(0.003, -0.003, q.y - g2)
  c = vec3(mix(c, vec3(vec3(0.016, 0.036, 0.05) + vec3(0.1, 0.27, 0.25) * schnee), m1))
  c = vec3(mix(c, vec3(0.006, 0.014, 0.022), m2))
  // Tannen am Ufer.
  const zelle = floor(q.x * 34)
  const ht = hash(vec2(zelle, 5))
  const fx = abs(fract(q.x * 34) - 0.5) * 2
  const tanne = -0.29 + (0.022 + 0.05 * ht * smoothstep(0.1, 0.5, abs(q.x) / breit)) * (1 - fx)
  c = vec3(mix(c, vec3(0.003, 0.007, 0.011), smoothstep(0.002, -0.002, q.y - tanne)))
  c = vec3(mix(c, c * vec3(0.62, 0.76, 0.84) + vec3(0.002, 0.009, 0.013), see))
  c = vec3(1 - exp(-c * 1.45))
  return vec4(c + (hash(p.pixel) - 0.5) / 170, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
