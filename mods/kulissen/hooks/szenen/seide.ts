// Flüssige Seide: weiche Falten aus dunklem Metall mit Kupferglanz. Die Maus drückt eine Mulde in den Stoff.
import {
  abs, buffer, clamp, cos, dot, exp, floor, fract, max, mix, normalize, picture, pointers, pow, range,
  shader, sin, size, smoothstep, time, values, vec2, vec3, vec4,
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

const falten = (q: vec2): number => {
  const t = time * (0.05)
  let x = q.x * 2.3 + q.y * 0.9
  let y = q.y * 2.6 - q.x * 0.5
  for (const i of range(1, 6)) {
    const nx = x + 0.62 / i * sin(i * 1.35 * y + t * (1.6 + 0.3 * i) + i * 1.7)
    const ny = y + 0.55 / i * cos(i * 1.2 * x - t * (1.3 + 0.2 * i) + i * 2.3)
    x = nx
    y = ny
  }
  return sin(x * 1.9 + y * 1.1) * 0.42 + 0.24 * sin(y * 2.7 - x * 0.6) + 0.06 * sin(x * 6.1 + y * 4.3)
}

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  let druck = vec2(0)
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y)
    druck = vec2(druck + weg * (exp(-dot(weg, weg) * 26) * clamp(1 - m.gone, 0, 1)))
  }
  const z = vec2(q + druck * 0.5)
  const e = 0.004
  const h = falten(z)
  const hx = (falten(vec2(z + vec2(e, 0))) - h) / e
  const hy = (falten(vec2(z + vec2(0, e))) - h) / e
  const n = normalize(vec3(-hx * 0.3, -hy * 0.3, 1))
  const licht1 = normalize(vec3(-0.55, 0.75, 0.55))
  const licht2 = normalize(vec3(0.8, -0.25, 0.4))
  const glanz1 = pow(max(dot(n, licht1), 0), 9)
  const kern = pow(max(dot(n, licht1), 0), 60)
  const glanz2 = pow(max(dot(n, licht2), 0), 7)
  const rand = pow(1 - clamp(n.z, 0, 1), 1.6)
  let c = vec3(0.012, 0.013, 0.022)
  c = vec3(c + vec3(0.2, 0.27, 0.62) * glanz1 * 1.05)
  c = vec3(c + vec3(0.95, 0.42, 0.2) * glanz2 * 1.15 * (0.85 + 0.35 * lage.arbeit))
  c = vec3(c + vec3(1, 0.86, 0.74) * kern * 1.1)
  c = vec3(c + vec3(0.32, 0.12, 0.34) * rand * 0.95)
  c = vec3(c * (0.55 + 0.45 * smoothstep(-0.7, 0.5, h)))
  c = vec3(c * mix(0.42, 1.25, smoothstep(0.04, 0.42, abs(q.x) / breit)))
  c = vec3(1 - exp(-c * 1.5))
  return vec4(c + (hash(p.pixel) - 0.5) / 150, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
