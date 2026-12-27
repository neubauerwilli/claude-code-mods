// Nebelwald: Tannen in Schichten, Mondlicht fällt schräg durch den Dunst, Glühwürmchen treiben. Die Maus trägt eine Laterne.
import {
  abs, atan, buffer, clamp, dot, exp, floor, fract, length, max, min, mix, picture, pointers, pow,
  range, shader, sin, size, smoothstep, time, values, vec2, vec3, vec4,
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

// Eine Reihe Tannen: gibt an, wie weit ein Punkt innerhalb eines Baums liegt (über 0 heißt im Baum).
const reihe = (q: vec2, dichte: number, boden: number, hoch: number, salz: number, breit: number): number => {
  let drin = -1
  for (const k of range(2)) {
    const x = q.x * dichte + k * 0.5 + salz
    const id = floor(x)
    const h = hash(vec2(id, salz + k * 3))
    const mitte = (id + 0.5 + (h - 0.5) * 0.5 - k * 0.5 - salz) / dichte
    const seite = smoothstep(0.05, 0.42, abs(mitte) / breit)
    const hoehe = hoch * (0.55 + 0.6 * h) * (0.3 + 1 * seite)
    const y = (q.y - boden) / hoehe
    const yb = max(y, 0)
    const zack = fract(y * (8 + 4 * h) + 0.25 * rausch(vec2(q.x * 60, y * 30 + id)))
    const rau = rausch(vec2(q.x * dichte * 22, q.y * dichte * 26)) * 0.35
    const weite = hoehe * 0.19 * (1 - yb) * (0.5 + 0.5 * (1 - zack) + rau * 0.5) + 0.0035 * hoehe
    const nadel = min(weite - abs(q.x - mitte), min((1 - y) * 0.05, y + 1.5))
    drin = max(drin, nadel)
  }
  return drin
}

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  let lampe = 0
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y)
    lampe = max(lampe, exp(-length(weg) * 6.5) * clamp(1 - m.gone, 0, 1))
  }
  const mond = vec2(breit * 0.2, 0.3)
  const dm = length(vec2(q - mond))
  let c = vec3(mix(vec3(0.06, 0.13, 0.13), vec3(0.018, 0.045, 0.06), smoothstep(-0.2, 0.5, q.y)))
  c = vec3(c + vec3(0.32, 0.46, 0.42) * exp(-dm * 5.2) * 0.55)
  c = vec3(c + vec3(0.92, 0.96, 0.86) * smoothstep(0.043, 0.0405, dm) * (0.75 + 0.25 * rausch(vec2((q - mond) * 42))))
  // Von hinten nach vorn: jede Reihe dunkler, dazwischen ziehender Dunst.
  for (const i of range(5)) {
    const nah = i / 4
    const baum = reihe(q, mix(15, 4.4, nah), mix(-0.17, -0.5, nah), mix(0.3, 0.86, nah), i * 7.3 + 1.7, breit)
    const farbe = vec3(mix(vec3(0.05, 0.108, 0.108), vec3(0.003, 0.009, 0.011), nah))
    c = vec3(mix(c, farbe, smoothstep(-0.0012, 0.0012, baum)))
    const zug = rausch(vec2(q.x * (2 + i) + time * (0.03 + 0.014 * i), q.y * 7 + i * 3)) * 0.6 + rausch(vec2(q.x * 7 - time * 0.04, q.y * 16 + i)) * 0.4
    const dunst = zug * exp(-abs(q.y + 0.14 + 0.075 * i) * 5) * (1 - nah * 0.6)
    c = vec3(c + vec3(0.09, 0.19, 0.175) * dunst * 1.05)
  }
  // Lichtschächte vom Mond her.
  const w = atan(q.x - mond.x, mond.y + 0.12 - q.y)
  const schacht = pow(rausch(vec2(w * 9 + 3, time * 0.05)), 2) * smoothstep(0.02, 0.4, dm) * exp(-dm * 1.7) * smoothstep(0.02, -0.2, q.y - mond.y)
  c = vec3(c + vec3(0.24, 0.4, 0.34) * schacht * 0.8)
  for (const i of range(16)) {
    const h = korn.at(vec2(i * 5 + 1, 1)).r
    const h2 = korn.at(vec2(i * 5 + 8, 8)).r
    const ort = vec2((h - 0.5) * breit + 0.07 * sin(time * 0.21 + h * 40), -0.34 + 0.4 * h2 + 0.05 * sin(time * 0.33 + h2 * 50))
    const an = pow(0.5 + 0.5 * sin(time * (0.5 + 0.5 * h) + h2 * 30), 3) * (0.55 + 0.75 * lage.arbeit)
    const d = length(vec2(q - ort))
    c = vec3(c + vec3(0.85, 1, 0.35) * (an * (0.00006 / (d * d + 0.00003) + 0.0014 / (d + 0.02)) * 0.62))
  }
  c = vec3(c + (c * 2.4 + 0.02) * vec3(1, 0.72, 0.36) * lampe * 0.9)
  c = vec3(1 - exp(-c * 1.55))
  return vec4(c + (hash(p.pixel) - 0.5) / 170, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
