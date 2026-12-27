// Schwarzes Loch: Lichtstrahlen werden Schritt für Schritt um die Masse gebogen, dadurch wölbt sich die
// glühende Scheibe über und unter den Schatten. Die Maus kippt den Blick ein wenig.
import {
  abs, atan, buffer, clamp, cos, dot, exp, floor, fract, length, max, mix, normalize, picture,
  pointers, range, shader, sin, size, smoothstep, sqrt, time, values, vec2, vec3, vec4,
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

const sterne = (p: vec2, dichte: number): number => {
  const c = vec2(p * dichte)
  const id = floor(c)
  const h = hash(id)
  const mitte = vec2(0.2 + 0.6 * hash(vec2(id + 7.3)), 0.2 + 0.6 * hash(vec2(id + 19.1)))
  const d = length(vec2(fract(c) - mitte))
  const an = smoothstep(0.93, 1, h)
  return an * smoothstep(0.09, 0, d) * (0.6 + 0.4 * sin(time * (0.4 + h) + h * 90))
}

const bild = picture((p): vec4 => {
  let kipp = 0
  for (const m of pointers) {
    kipp = (m.where.y - 0.5) * 0.06 * clamp(1 - m.gone, 0, 1)
  }
  // Das Loch sitzt rechts oben, damit der Text in der Mitte ruhig bleibt.
  const aspekt = size.x / size.y
  const roh = vec2((p.uv.x - 0.5) * aspekt, p.uv.y - 0.5)
  const q = vec2(roh - vec2(aspekt * 0.27, 0.12))
  const dreh = vec2(q.x * 0.93 + q.y * 0.36, q.y * 0.93 - q.x * 0.36)
  // Kamera schaut flach auf die Scheibe.
  const neig = 0.12 + kipp
  const cn = cos(neig)
  const sn = sin(neig)
  let ort = vec3(0, 15 * sn, -15 * cn)
  const blick = normalize(vec3(dreh.x * 1.25, dreh.y * 1.25, 1))
  let v = vec3(blick.x, blick.y * cn - blick.z * sn, blick.y * sn + blick.z * cn)
  const kreuz = vec3(ort.y * v.z - ort.z * v.y, ort.z * v.x - ort.x * v.z, ort.x * v.y - ort.y * v.x)
  const h2 = dot(kreuz, kreuz)
  let glut = vec3(0)
  let durch = 1
  let gefangen = 0
  for (const i of range(46)) {
    const r2 = dot(ort, ort)
    const r = sqrt(r2)
    const schritt = clamp(r * 0.17, 0.07, 2.2)
    if (r < 1) {
      gefangen = 1
      break
    }
    v = vec3(v - ort * (1.5 * h2 / (r2 * r2 * r) * schritt))
    const neu = vec3(ort + v * schritt)
    if (ort.y * neu.y < 0) {
      const t = abs(ort.y) / max(abs(ort.y) + abs(neu.y), 0.0001)
      const s = vec3(mix(ort, neu, t))
      const rad = length(s.xz)
      if (rad > 2.4 && rad < 9.5) {
        const w = atan(s.z, s.x) + time * 1.5 / rad
        const streif = rausch(vec2(rad * 5.5, 3 + sin(w) * 1.6)) * 0.6 + rausch(vec2(rad * 14 + 9, cos(w) * 2.2 + 5)) * 0.4
        const rand = smoothstep(2.4, 3.1, rad) * smoothstep(9.5, 5, rad)
        // Die Seite, die auf uns zukommt, leuchtet heller.
        const doppler = 1 + 0.62 * (-s.x / rad)
        const heiss = exp(-(rad - 2.6) * 0.42)
        const farbe = vec3(mix(vec3(0.85, 0.2, 0.04), vec3(1, 0.86, 0.62), clamp(heiss * 1.15, 0, 1)))
        const dicht = rand * (0.25 + 0.95 * streif * streif)
        glut = vec3(glut + farbe * (durch * dicht * doppler * doppler * (0.5 + 2.1 * heiss) * (0.8 + 0.45 * lage.arbeit)))
        durch = durch * (1 - clamp(dicht * 0.85, 0, 0.95))
      }
    }
    ort = neu
    if (r > 22) {
      break
    }
  }
  const richt = normalize(v)
  const karte = vec2(atan(richt.x, richt.z) * 1.4, richt.y * 1.8)
  const nebel = rausch(vec2(karte * 2.2 + 3)) * rausch(vec2(karte * 5.1 + 11))
  let himmel = vec3(vec3(0.75, 0.82, 1) * (sterne(karte, 26) * 0.9 + sterne(vec2(karte + 5), 55) * 0.5))
  himmel = vec3(himmel + vec3(0.16, 0.07, 0.04) * nebel * 0.55 + vec3(0.012, 0.011, 0.016))
  let c = vec3(glut + himmel * (durch * (1 - gefangen)))
  const schein = exp(-length(q) * 5.2)
  c = vec3(c + vec3(0.5, 0.2, 0.07) * schein * (0.13 + 0.07 * lage.arbeit))
  c = vec3(1 - exp(-c * 1.35))
  c = vec3(c + (hash(p.pixel) - 0.5) / 160)
  return vec4(c, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
