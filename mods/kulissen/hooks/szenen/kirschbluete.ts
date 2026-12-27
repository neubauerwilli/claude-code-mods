// Kirschblüte: Blütenäste rahmen den Blick auf einen Berg im Abendlicht, Blütenblätter treiben vorbei. Die Maus weht sie zur Seite.
import {
  abs, atan, buffer, clamp, cos, dot, exp, floor, fract, length, max, min, mix, picture, pointers,
  range, shader, sin, size, smoothstep, sqrt, step, table, time, values, vec2, vec3, vec4,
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

const AST = table([
  [0, 0.42, 0.13, 0.36], [0.13, 0.36, 0.27, 0.37], [0.13, 0.36, 0.2, 0.26], [0.27, 0.37, 0.38, 0.31], [0, 0.24, 0.1, 0.17], [0.1, 0.17, 0.17, 0.05],
])

const strecke = (p: vec2, a: vec2, b: vec2): number => {
  const ab = vec2(b - a)
  const ap = vec2(p - a)
  return length(vec2(ap - ab * clamp(dot(ap, ab) / dot(ab, ab), 0, 1)))
}

// Eine Lage Blüten im Raster: Farbe (xyz), Deckung (w). „nah“ sagt, wie dicht das Laub an dieser Stelle ist.
const blueten = (q: vec2, raster: number, salz: number, hell: number): vec4 => {
  const g = vec2(q * raster + salz)
  const id = floor(g)
  const h = hash(id)
  const h2 = hash(vec2(id + 5.7))
  const v = vec2(fract(g) - 0.5 - vec2(h - 0.5, h2 - 0.5) * 0.45)
  const mitte = vec2((id + 0.5 - salz) / raster)
  let weit = 1
  for (const i of range(6)) {
    const s = AST.at(i)
    weit = min(weit, strecke(mitte, s.xy, s.zw))
  }
  const da = step(weit + 0.035 * h, 0.07 + 0.035 * rausch(vec2(mitte * 17 + salz)))
  const w = atan(v.y, v.x) + h * 6
  const r = length(v)
  const blatt = 0.36 * (0.62 + 0.38 * sqrt(abs(cos(w * 2.5))))
  const an = smoothstep(blatt, blatt - 0.06, r) * da
  const innen = smoothstep(0.16, 0.02, r)
  const farbe = vec3(mix(mix(vec3(0.95, 0.5, 0.68), vec3(1, 0.78, 0.86), r * 2.2), vec3(0.75, 0.16, 0.36), innen))
  return vec4(farbe * (hell * (0.65 + 0.45 * h2)), an)
}

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  let wind = vec2(0)
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y)
    wind = vec2(wind - weg * (exp(-dot(weg, weg) * 22) * clamp(1 - m.gone, 0, 1)))
  }
  const ufer = -0.24
  const spiegel = step(q.y, ufer)
  const tief = max(ufer - q.y, 0)
  const kraus = (rausch(vec2(q.x * 9, tief * 120 / (0.4 + tief * 3) + time * 0.4)) - 0.5) * 0.03 * smoothstep(0, 0.1, tief)
  const y = spiegel > 0.5 ? ufer + tief * 1.2 + kraus : q.y
  const x = q.x + kraus * 0.4
  let c = vec3(mix(vec3(0.62, 0.24, 0.26), vec3(0.15, 0.065, 0.16), smoothstep(-0.24, 0.1, y)))
  c = vec3(mix(c, vec3(0.03, 0.022, 0.066), smoothstep(0.02, 0.5, y)))
  // Mond und dünne Wolkenbänder
  const mond = vec2(-breit * 0.02, 0.2)
  const dm = length(vec2(vec2(x, y) - vec2(breit * 0.17, 0.2)))
  c = vec3(c + vec3(1, 0.72, 0.6) * (smoothstep(0.052, 0.05, dm) * 0.8 + exp(-dm * 8) * 0.22))
  const band = rausch(vec2(x * 2.2 + time * 0.008, y * 17)) * 0.6 + rausch(vec2(x * 5.5 + mond.x, y * 34)) * 0.4
  c = vec3(c + vec3(0.42, 0.14, 0.2) * smoothstep(0.52, 0.85, band) * smoothstep(0.4, 0, abs(y - 0.03)) * 0.5)
  // Der Berg mit Schneekappe
  const bx = abs(x - breit * 0.08)
  const berg = -0.245 + 0.34 * exp(-bx * 3.4) + 0.012 * rausch(vec2(x * 28, 1)) - 0.03 * smoothstep(0.035, 0, bx)
  const an = smoothstep(0.002, -0.002, y - berg)
  const kappe = smoothstep(-0.006, 0.006, y + 0.012 + 0.075 * (rausch(vec2(x * 34, 3)) - 0.5) + 0.04 * (rausch(vec2(x * 90, 5)) - 0.5))
  const hang = 0.5 + 0.5 * smoothstep(0.1, -0.1, x - breit * 0.08)
  c = vec3(mix(c, vec3(mix(vec3(0.085, 0.045, 0.11), vec3(0.72, 0.5, 0.58) * hang, kappe * 0.8)), an))
  // Ufer im Dunst
  const huegel = -0.235 + 0.035 * rausch(vec2(x * 3 + 5, 2)) + 0.012 * rausch(vec2(x * 21, 7))
  c = vec3(mix(c, vec3(0.045, 0.02, 0.06), smoothstep(0.002, -0.002, y - huegel)))
  c = vec3(c + vec3(0.4, 0.14, 0.18) * exp(-abs(q.y - ufer) * 26) * 0.32)
  c = vec3(mix(c, c * vec3(0.55, 0.5, 0.62), spiegel))
  // Äste links und rechts: x läuft vom Rand nach innen.
  const links = step(q.x, 0)
  const wiege = 0.004 * sin(time * 0.6 + q.x * 4)
  const l = vec2(breit * 0.5 - abs(q.x) + (1 - links) * 0.05, q.y + wiege + (1 - links) * 0.02)
  if (l.x < 0.56) {
    let holz = 1
    for (const i of range(6)) {
      const s = AST.at(i)
      holz = min(holz, strecke(l, s.xy, s.zw) - 0.0085 * (1 - l.x * 1.7))
    }
    c = vec3(mix(c, vec3(0.05, 0.02, 0.035), smoothstep(0.0015, -0.0015, holz)))
    const b1 = blueten(vec2(l.x * 0.94 - l.y * 0.34, l.y * 0.94 + l.x * 0.34), 36, 3.3, 0.42)
    c = vec3(mix(c, b1.rgb, b1.w))
    const b2 = blueten(vec2(l + vec2(0.011, 0.006)), 25, 7.9, 0.5)
    c = vec3(mix(c, b2.rgb, b2.w))
    const b3 = blueten(vec2(l + vec2(-0.004, 0.013)), 21, 12.4, 0.85)
    c = vec3(mix(c, b3.rgb, b3.w * 0.96))
  }
  // Treibende Blütenblätter
  for (const i of range(18)) {
    const h = korn.at(vec2(i * 5 + 2, 2)).r
    const h2 = korn.at(vec2(i * 5 + 6, 6)).r
    const lauf = time * (0.018 + 0.02 * h) * 1.4 + h2
    const ort = vec2((fract(h * 7 + lauf * 0.6) - 0.5) * breit * 1.1 + 0.03 * sin(time * 0.8 + i), 0.55 - fract(lauf) * 1.1 + 0.02 * sin(time * 1.1 + i * 2))
    const v = vec2(q - ort + wind * 0.9)
    const dreh = time * (0.4 + h) + i
    const r = vec2(v.x * cos(dreh) + v.y * sin(dreh), v.y * cos(dreh) - v.x * sin(dreh))
    const g = 0.006 + 0.006 * h2
    const form = length(vec2(r.x / g, r.y / (g * (0.25 + 0.45 * abs(sin(dreh * 1.3))))))
    c = vec3(mix(c, vec3(vec3(1, 0.66, 0.76) * (0.55 + 0.35 * h + 0.2 * lage.arbeit)), smoothstep(1, 0.75, form) * 0.9))
  }
  c = vec3(1 - exp(-c * 1.35))
  return vec4(c + (hash(p.pixel) - 0.5) / 170, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
