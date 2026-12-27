// Neonstadt: Hochhäuser im Regen, Reklame in Pink und Türkis, alles spiegelt sich auf der nassen Straße. Die Maus wirft Ringe ins Wasser.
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

// Eine Häuserreihe: Farbe (xyz) und Deckung (w).
const haus = (q: vec2, dichte: number, boden: number, hoch: number, salz: number, breit: number, nah: number): vec4 => {
  const x = q.x * dichte + salz
  const id = floor(x)
  const f = fract(x)
  const h = hash(vec2(id, salz))
  const h2 = hash(vec2(id + 3, salz + 5))
  const mitte = (id + 0.5 - salz) / dichte
  const seite = smoothstep(0.04, 0.4, abs(mitte) / breit)
  let dach = boden + hoch * (0.3 + 0.75 * h) * (0.42 + 0.72 * seite)
  dach = dach + (f > 0.3 && f < 0.62 ? 0.035 * h2 * hoch * 2 : 0)
  const drin = step(q.y, dach) * step(0.035, f) * step(f, 0.965)
  if (drin < 0.5) {
    return vec4(0)
  }
  let c = vec3(mix(vec3(0.075, 0.03, 0.115), vec3(0.012, 0.01, 0.028), nah))
  c = vec3(c + vec3(0.1, 0.02, 0.12) * (1 - nah) * smoothstep(dach, boden, q.y))
  // Fenster
  const fg = vec2(f * (7 + floor(h * 4)), q.y * mix(95, 52, nah))
  const fid = vec2(floor(fg) + id * 17)
  const an = step(0.62, hash(vec2(fid + salz))) * step(0.12, hash(vec2(fid.y + 2, id + floor(time * 0.05 + h * 9))))
  const ff = fract(fg)
  const scheibe = step(0.22, ff.x) * step(ff.x, 0.78) * step(0.25, ff.y) * step(ff.y, 0.72)
  const ton = vec3(h2 < 0.55 ? mix(vec3(1, 0.62, 0.3), vec3(1, 0.4, 0.55), h) : mix(vec3(0.3, 0.8, 1), vec3(0.65, 0.5, 1), h))
  c = vec3(c + ton * (an * scheibe * mix(0.2, 0.42, nah) * (0.15 + 0.85 * hash(vec2(fid + 9)) * hash(vec2(fid + 4)))))
  // Leuchtstreifen an manchen Kanten
  const neon = step(0.52, h2)
  const kante = exp(-abs(f - 0.09) * 46 - abs(f - 0.09) * 5) * neon * smoothstep(dach, dach - 0.01, q.y)
  const farbe = vec3(h < 0.5 ? vec3(1, 0.12, 0.55) : vec3(0.08, 0.85, 1))
  const flack = 0.82 + 0.18 * sin(time * (0.7 + h) + h * 60)
  c = vec3(c + farbe * (kante * 1.25 * flack * (0.35 + 0.65 * nah)))
  // Reklametafel
  const tafelY = (q.y - (dach - 0.13 * hoch * 2.2)) / 0.05
  const tafelX = (f - 0.58) / 0.2
  const rahmen = max(abs(tafelX), abs(tafelY))
  const tafel = step(0.36, hash(vec2(id, salz + 11))) * step(0.35, nah)
  const linie = exp(-abs(rahmen - 1) * 9) + step(rahmen, 0.8) * (0.15 + 0.6 * step(0.5, rausch(vec2(tafelX * 3 + id * 5, tafelY * 2.4))))
  c = vec3(c + vec3(h < 0.5 ? vec3(0.08, 0.85, 1) : vec3(1, 0.15, 0.6)) * (tafel * linie * 0.62 * flack * smoothstep(1.8, 1, rahmen)))
  return vec4(c, 1)
}

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  let q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  const strasse = -0.27
  const nass = step(q.y, strasse)
  const tief = max(strasse - q.y, 0)
  let ring = 0
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y * vec2(1, 2.4))
    const d = length(weg)
    ring = ring + sin(d * 70 - time * 5) * exp(-d * 9) * clamp(1 - m.gone, 0, 1)
  }
  const z = 0.12 / (tief + 0.03)
  const kraus = (rausch(vec2(q.x * z * 9, z * 26 + time * 0.35)) - 0.5) * 0.06 + (rausch(vec2(q.x * 60, tief * 110 - time * 1.3)) - 0.5) * 0.022
  if (nass > 0.5) {
    q = vec2(q.x + (kraus * 0.5 + ring * 0.008) * smoothstep(0, 0.05, tief), strasse + tief * 1.5 + kraus + ring * 0.012)
  }
  let c = vec3(mix(vec3(0.3, 0.06, 0.26), vec3(0.018, 0.01, 0.045), smoothstep(-0.28, 0.32, q.y)))
  const dunst = rausch(vec2(q.x * 2 + time * 0.02, q.y * 5)) * 0.6 + rausch(vec2(q.x * 5 - time * 0.03, q.y * 11)) * 0.4
  c = vec3(c * (0.62 + 0.6 * dunst))
  const a = haus(q, 15, strasse, 0.34, 2.3, breit, 0)
  c = vec3(mix(c, a.rgb, a.w * 0.82))
  c = vec3(c + vec3(0.2, 0.03, 0.17) * dunst * exp(-(q.y - strasse) * 7) * 0.7)
  const b = haus(q, 8.5, strasse, 0.5, 7.1, breit, 0.5)
  c = vec3(mix(c, b.rgb, b.w * 0.94))
  c = vec3(c + vec3(0.13, 0.02, 0.14) * dunst * exp(-(q.y - strasse) * 9) * 0.5)
  if (abs(q.x) / breit > 0.23) {
    const d = haus(q, 4.6, strasse, 0.72, 13.7, breit, 1)
    c = vec3(mix(c, d.rgb, d.w))
  }
  c = vec3(c * (1.25 + 0.35 * lage.arbeit))
  c = vec3(mix(c, c * 0.62 + vec3(0.006, 0.004, 0.014), nass))
  c = vec3(c + vec3(0.5, 0.12, 0.4) * exp(-abs(p.uv.y - 0.5 - strasse) * 190) * 0.25)
  // Feiner Regen
  const r = vec2(p.uv.x * breit * 150 + p.uv.y * 14, p.uv.y * 1.7 + time * 1.9)
  const rs = hash(vec2(floor(r.x), 3))
  const tropf = smoothstep(0.86, 0.95, fract(r.y + rs * 17)) * smoothstep(1, 0.97, fract(r.y + rs * 17)) * smoothstep(0.5, 0.3, abs(fract(r.x) - 0.5)) * step(0.55, rs)
  c = vec3(c + vec3(0.42, 0.4, 0.6) * tropf * 0.1)
  c = vec3(1 - exp(-c * 1.5))
  return vec4(c + (hash(p.pixel) - 0.5) / 170, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
