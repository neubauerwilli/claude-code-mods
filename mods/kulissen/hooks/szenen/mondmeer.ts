// Mondmeer: offene See bei Vollmond, das Licht zieht eine glitzernde Straße übers Wasser. Die Maus legt einen Lichtfleck aufs Meer.
import {
  abs, buffer, clamp, dot, exp, floor, fract, length, max, mix, picture, pointers, pow, shader, sin,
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

const wolke = (p: vec2): number =>
  rausch(p) * 0.5 + rausch(vec2(p * 2.1 + 3)) * 0.27 + rausch(vec2(p * 4.3 + 7)) * 0.15 + rausch(vec2(p * 8.7 + 1)) * 0.08

const see = (w: vec2, t: number): number =>
  rausch(vec2(w.x * 0.8 + t * 0.4, w.y * 1.5 + t * 0.7)) * 0.52 + rausch(vec2(w.x * 2.1 - t * 0.5, w.y * 3.3 + t)) * 0.3 + rausch(vec2(w.x * 5.2 + t * 0.6, w.y * 8 + t * 1.5)) * 0.18 + rausch(vec2(w.x * 13 - t, w.y * 21 + t * 2.4)) * 0.075 + rausch(vec2(w.x * 31, w.y * 47 + t * 3)) * 0.03

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  const horizont = -0.09
  const mond = vec2(breit * 0.29, 0.24)
  let fleck = 0
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y)
    fleck = max(fleck, exp(-(weg.x * weg.x * 16 + weg.y * weg.y * 90)) * clamp(1 - m.gone, 0, 1))
  }
  let c = vec3(0)
  if (q.y > horizont) {
    const dm = length(vec2(q - mond))
    const h = q.y - horizont
    c = vec3(mix(vec3(0.05, 0.085, 0.15), vec3(0.008, 0.014, 0.036), smoothstep(0, 0.42, h)))
    c = vec3(c + vec3(0.36, 0.44, 0.6) * exp(-dm * 6) * 0.42)
    const krater = wolke(vec2((q - mond) * 26 + 5))
    const scheibe = smoothstep(0.0615, 0.0595, dm)
    c = vec3(mix(c, vec3(vec3(0.98, 0.95, 0.86) * (0.62 + 0.55 * krater)), scheibe))
    const sid = vec2(floor(vec2(q * 60)))
    const sh = hash(sid)
    c = vec3(c + smoothstep(0.965, 1, sh) * smoothstep(0.2, 0, length(vec2(fract(vec2(q * 60)) - 0.5))) * (0.4 + 0.25 * sin(time * sh * 2 + sh * 80)) * (1 - scheibe) * smoothstep(0.05, 0.3, h))
    const wv = vec2(q.x * 1.7 + time * 0.006, h * 6 / (0.55 + h))
    const w = wolke(vec2(wv + wolke(vec2(wv * 1.4)) * 0.7))
    const dicht = smoothstep(0.5, 0.78, w) * smoothstep(0.55, 0.12, h) * 0.9
    const saum = smoothstep(0.46, 0.6, w) * smoothstep(0.78, 0.58, w)
    c = vec3(mix(c, vec3(vec3(0.028, 0.044, 0.08) + vec3(0.5, 0.56, 0.66) * exp(-dm * 4.6) * saum * 0.9), dicht))
  } else {
    const tief = horizont - q.y
    const z = 0.1 / (tief + 0.004)
    const t = time * 0.42
    const w = vec2(q.x * z * 5, z * 5)
    const h0 = see(w, t)
    const neig = (see(vec2(w + vec2(0, 0.16)), t) - h0) * 3.2
    const quer = (see(vec2(w + vec2(0.16, 0)), t) - h0) * 3.2
    const fern = exp(-tief * 9)
    c = vec3(mix(vec3(0.004, 0.012, 0.024), vec3(0.026, 0.052, 0.09), clamp(fern + neig * 0.55, 0, 1)))
    // Mondstraße: Wellen, die zum Mond hin kippen, blitzen auf.
    const strasse = exp(-pow(abs(q.x - mond.x + quer * 0.09) / (0.035 + tief * 0.62), 1.7))
    const blitz = pow(clamp(0.5 + neig * 0.95, 0, 1), 5)
    c = vec3(c + vec3(0.92, 0.9, 0.8) * strasse * (blitz * 1.9 + 0.08) * (0.85 + 0.5 * lage.arbeit) * (0.5 + fern * 0.8))
    c = vec3(c + vec3(0.35, 0.5, 0.62) * blitz * fleck * 0.9)
    c = vec3(c + vec3(0.05, 0.08, 0.12) * exp(-tief * 60))
  }
  c = vec3(1 - exp(-c * 1.5))
  return vec4(c + (hash(p.pixel) - 0.5) / 170, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
