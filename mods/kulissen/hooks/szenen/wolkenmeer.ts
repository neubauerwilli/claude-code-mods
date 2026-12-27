// Wolkenmeer: über den Wolken, kurz nach Sonnenuntergang. Die Schichten ziehen verschieden schnell. Die Maus hellt den Dunst auf.
import {
  abs, buffer, clamp, dot, exp, floor, fract, length, max, mix, picture, pointers, range, shader, sin,
  size, smoothstep, time, values, vec2, vec3, vec4,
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

// Macht aus Rauschen runde Kuppen ohne Spitzen.
const kuppe = (n: number): number => 1 - (2 * n - 1) * (2 * n - 1)

const bausch = (p: vec2): number => {
  const a = kuppe(rausch(p))
  const b = kuppe(rausch(vec2(p * 2.2 + 4)))
  const d = kuppe(rausch(vec2(p * 4.7 + 9)))
  const e = rausch(vec2(p * 10.3 + 2))
  const f = rausch(vec2(p * 22 + 5))
  return a * 0.4 + b * 0.24 + d * 0.13 + e * 0.15 + f * 0.08
}

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  let nah = 0
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y)
    nah = max(nah, exp(-dot(weg, weg) * 12) * clamp(1 - m.gone, 0, 1))
  }
  const sonne = vec2(breit * 0.3, -0.035)
  const ds = length(vec2(q - sonne) * vec2(0.75, 1.25))
  let c = vec3(mix(vec3(0.95, 0.38, 0.16), vec3(0.4, 0.13, 0.25), smoothstep(-0.08, 0.09, q.y)))
  c = vec3(mix(c, vec3(0.075, 0.05, 0.15), smoothstep(0.04, 0.27, q.y)))
  c = vec3(mix(c, vec3(0.012, 0.016, 0.05), smoothstep(0.2, 0.52, q.y)))
  c = vec3(c * mix(0.4, 1, exp(-abs(q.x - sonne.x) * 1.15)))
  c = vec3(c + vec3(1, 0.5, 0.2) * exp(-ds * 6.5) * (0.62 + 0.25 * lage.arbeit) + vec3(1, 0.85, 0.6) * smoothstep(0.034, 0.03, length(vec2(q - sonne))))
  const sid = vec2(floor(vec2(q * 58)))
  const sh = hash(sid)
  c = vec3(c + smoothstep(0.96, 1, sh) * smoothstep(0.17, 0, length(vec2(fract(vec2(q * 58)) - 0.5))) * smoothstep(0.12, 0.4, q.y) * (0.5 + 0.3 * sin(time * sh + sh * 70)))
  // Federwolken hoch oben
  const feder = rausch(vec2(q.x * 1.6 + time * 0.006 + q.y * 3, q.y * 13)) * rausch(vec2(q.x * 6 + q.y * 9, q.y * 30))
  c = vec3(c + vec3(0.75, 0.25, 0.28) * smoothstep(0.24, 0.75, feder) * exp(-abs(q.y - 0.15) * 9) * exp(-abs(q.x - sonne.x) * 1.1) * 0.75)
  // Wolkenschichten von hinten nach vorn
  for (const i of range(6)) {
    const f = i / 5
    const mass = mix(5.2, 1.25, f)
    const lauf = time * mix(0.004, 0.02, f)
    const boden = mix(-0.075, -0.52, f * f * 0.55 + f * 0.45)
    const kamm = boden + (rausch(vec2(q.x * mass * 0.9 + lauf + i * 5.3, i * 3.7)) - 0.5) * mix(0.06, 0.2, f)
    const struktur = bausch(vec2(q.x * mass * 1.5 + lauf * 1.3 + i * 2.1, q.y * mass * 3.4 + i * 1.7))
    // Die Kante folgt dem Muster selbst, so quellen die Wolken nach oben.
    const d = kamm - q.y + (struktur - 0.55) * mix(0.05, 0.3, f)
    const drin = smoothstep(0, mix(0.014, 0.075, f), d)
    const licht = exp(-max(d, 0) * mix(26, 9, f)) * exp(-abs(q.x - sonne.x) * mix(1, 1.9, f))
    const grund = vec3(mix(vec3(0.34, 0.12, 0.2), vec3(0.022, 0.022, 0.06), smoothstep(0, 0.75, f)))
    let w = vec3(grund * (0.2 + 1.25 * struktur * struktur))
    w = vec3(w + vec3(1, 0.42, 0.2) * licht * (0.12 + 1.15 * struktur * struktur) * mix(0.75, 0.42, f))
    w = vec3(w + vec3(0.3, 0.14, 0.22) * nah * struktur * 0.55)
    c = vec3(mix(c, w, drin))
  }
  c = vec3(1 - exp(-c * 1.35))
  return vec4(c + (hash(p.pixel) - 0.5) / 170, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
