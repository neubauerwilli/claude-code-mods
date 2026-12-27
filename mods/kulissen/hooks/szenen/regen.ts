// Regenfenster: beschlagene Scheibe bei Nacht. Tropfen laufen ab und zeigen die Lichter der Stadt scharf und gebrochen.
// Die Maus wischt den Beschlag weg.
import {
  abs, buffer, clamp, dot, exp, floor, fract, length, max, mix, mod, picture, pointers, range, shader,
  sin, size, smoothstep, step, table, time, values, vec2, vec3, vec4,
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

const LICHT = table([[1, 0.62, 0.28], [1, 0.36, 0.2], [0.42, 0.72, 1], [1, 0.8, 0.5], [0.95, 0.25, 0.35], [1, 0.52, 0.2]])

// Die Stadt hinter der Scheibe: je weicher, desto größer und blasser die Lichtkreise.
const stadt = (q: vec2, weich: number, breit: number): vec3 => {
  let c = vec3(mix(vec3(0.006, 0.01, 0.022), vec3(0.05, 0.045, 0.075), smoothstep(0.5, -0.4, q.y)))
  for (const i of range(30)) {
    const h = korn.at(vec2(i * 5 + 3, 3)).r
    const h2 = korn.at(vec2(i * 5 + 9, 9)).r
    const h3 = korn.at(vec2(i * 5 + 17, 17)).r
    const seite = h < 0.5 ? h * 0.72 : 1 - (1 - h) * 0.72
    const ort = vec2((seite - 0.5) * breit * 1.05, -0.4 + h2 * h2 * 0.78)
    const r = mix(0.007, 0.02 + 0.05 * h3 * h3, weich)
    const d = length(vec2(q - ort))
    const kreis = smoothstep(r, r * mix(0.2, 0.72, weich), d) * (0.72 + 0.28 * smoothstep(r * 0.5, r, d))
    const hell = mix(2.6, 0.62 - 0.3 * h3, weich) * (0.85 + 0.15 * sin(time * (0.3 + h3) + i))
    c = vec3(c + LICHT.at(mod(i, 6)) * (kreis * hell) + LICHT.at(mod(i, 6)) * (0.0013 / (d + 0.04)))
  }
  return c
}

// Laufende Tropfen: Versatz (x, y), Tropfen (z) und Spur (w).
const laufend = (q: vec2, spalten: number, tempo: number, salz: number): vec4 => {
  const x = q.x * spalten
  const spalte = floor(x)
  const hs = hash(vec2(spalte, salz))
  const y = q.y * 1.5 + time * tempo * (0.6 + 0.8 * hs) + hs * 13
  const reihe = floor(y)
  const h = hash(vec2(spalte + salz * 3, reihe))
  const f = vec2(fract(x), fract(y))
  const da = step(0.42, h)
  const mitteX = 0.3 + 0.4 * hash(vec2(reihe, spalte + 2)) + 0.07 * sin(q.y * 26 + h * 9) * sin(q.y * 11)
  // Haften und rutschen: der Tropfen bleibt hängen und läuft dann ein Stück.
  const mitteY = 0.24 + 0.1 * sin(time * 0.7 * (0.5 + h) + h * 40 + 0.6 * sin(time * 0.9 + h * 7))
  const v = vec2((f.x - mitteX) / spalten, (f.y - mitteY) / 1.5)
  const r = (0.1 + 0.09 * h) / spalten * 1.7
  const tropf = smoothstep(r, r * 0.72, length(vec2(v.x, v.y * (v.y > 0 ? 0.62 : 0.95)))) * da
  const oben = smoothstep(0, 0.03, v.y) * smoothstep(1, 0.3, f.y)
  const spur = smoothstep(r * 0.62, r * 0.3, abs(v.x)) * oben * da
  const perle = vec2(v.x, (fract(q.y * 34) - 0.5) / 34)
  const perlen = smoothstep(r * 0.42, r * 0.22, length(perle)) * oben * da * step(0.35, hash(vec2(floor(q.y * 34), spalte)))
  const versatz = vec2(v * tropf + perle * perlen)
  return vec4(versatz, max(tropf, perlen), spur)
}

const bild = picture((p): vec4 => {
  const breit = size.x / size.y
  const q = vec2((p.uv.x - 0.5) * breit, p.uv.y - 0.5)
  let wisch = 0
  for (const m of pointers) {
    const weg = vec2((p.point - m.at) / size.y)
    wisch = max(wisch, exp(-dot(weg, weg) * 55) * clamp(1 - m.gone, 0, 1))
  }
  const tempo = 0.05 + 0.05 * lage.arbeit
  const a = laufend(q, 9, tempo, 1.7)
  const b = laufend(vec2(q.x * 1.02 + 0.37, q.y * 1.35 + 0.2), 15, tempo * 1.4, 5.3)
  // Kleine Tropfen, die stehen bleiben und langsam verdunsten.
  const g = vec2(q * 34)
  const id = floor(g)
  const h = hash(id)
  const leben = fract(time * 0.03 + h * 7)
  const vk = vec2(fract(g) - 0.5 - vec2(h - 0.5, hash(vec2(id + 4.4)) - 0.5) * 0.55)
  const rk = 0.23 * fract(h * 57) * smoothstep(0, 0.1, leben) * smoothstep(1, 0.5, leben)
  const klein = smoothstep(rk, rk * 0.6, length(vk)) * step(0.35, h) * step(0.03, rk)
  const wasser = max(max(a.z, b.z), klein)
  const versatz = vec2(a.xy * 17 + b.xy * 21 + vk * klein * 0.9)
  const klar = max(max(wasser, max(a.w, b.w) * 0.72), wisch * 0.9)
  const beschlag = 0.9 + 0.1 * rausch(vec2(q * 7))
  let c = stadt(vec2(q - versatz), clamp(beschlag - klar * 0.62 + wasser * 0.3, 0.05, 1), breit)
  c = vec3(c * mix(1, 2.3, wasser))
  // Milchiger Hauch auf der Scheibe und Glanzkante am Tropfen.
  c = vec3(c + vec3(0.016, 0.021, 0.034) * (1 - klar) * beschlag)
  // Ein Tropfen dreht das Bild um: oben dunkel, unten hell, dazu ein kleiner Glanzpunkt.
  const oben = clamp(versatz.y * 3.2 + 0.5, 0, 1)
  c = vec3(c * mix(1, 1.25 - 0.95 * oben, wasser) + vec3(0.3, 0.27, 0.32) * wasser * (1 - oben) * (1 - oben) * 0.22)
  c = vec3(c + vec3(0.85, 0.92, 1) * wasser * exp(-dot(vec2(versatz - vec2(-0.09, 0.1)), vec2(versatz - vec2(-0.09, 0.1))) * 900) * 0.8)
  c = vec3(c * mix(0.6, 1.15, smoothstep(0.1, 0.46, abs(q.x) / breit)))
  c = vec3(1 - exp(-c * 1.7))
  return vec4(c + (hash(p.pixel) - 0.5) / 170, 1)
})

export default shader({ fps: 30, passes: [korn, bild] })
