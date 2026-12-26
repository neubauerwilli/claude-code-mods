// Drei Szenen als SVG-Text (Galaxie, Polarlicht, Tiefsee). Fester Zufall, damit jede Szene bei jedem Start gleich aussieht.

const random = (start: number): (() => number) => {
  let seed = start
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}
const f = (n: number): string => n.toFixed(1)
const pick = <T>(rand: () => number, list: readonly T[]): T => list[Math.floor(rand() * list.length)] as T
const delayRules = (count: number, step: number): string =>
  Array.from({ length: count }, (_, i) => `.d${i}{animation-delay:-${(i * step).toFixed(1)}s}`).join('')

const REDUCED = (selectors: string): string =>
  `@media (prefers-reduced-motion: reduce){${selectors}{animation:none}}`

// Nachthimmel: Milchstraße quer übers Bild, eine kleine Spiralgalaxie, Planeten in den Ecken, Nacht und Gold.
export const nacht = (): string => {
  const rand = random(20261114)
  const gauss = (): number => {
    const u = Math.max(rand(), 1e-6)
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand())
  }
  const colors = ['#fff6e0', '#f3e3b5', '#e8c77a', '#d4a24c', '#ffffff', '#cdd6ff'] as const

  // Verstreute Sterne über den ganzen Himmel.
  let stars = ''
  for (let i = 0; i < 130; i++) {
    const r = 0.5 + rand() * rand() * 1.9
    stars += `<circle cx="${f(rand() * 1600)}" cy="${f(rand() * 1000)}" r="${r.toFixed(2)}" fill="${pick(rand, colors)}" class="tw s${Math.floor(rand() * 4)} d${Math.floor(rand() * 8)}"/>`
  }

  // Sternenstaub der Milchstraße: tausende winzige Punkte als Pfade, im Koordinatensystem
  // des Bandes (waagrecht, wird gedreht). Je Pfad eine Größe, so bleibt das SVG klein.
  const dust = (count: number, spread: number): string => {
    let d = ''
    for (let i = 0; i < count; i++) {
      d += `M${Math.round(rand() * 2400 - 400)} ${Math.round(500 + gauss() * spread)}h0`
    }
    return d
  }
  const band = [
    `<path d="${dust(2600, 75)}" stroke="#e9eeff" stroke-width="1.1" stroke-linecap="round" opacity=".32"/>`,
    `<path d="${dust(1400, 55)}" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity=".4"/>`,
    `<path d="${dust(500, 45)}" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" opacity=".55"/>`,
    `<path d="${dust(1800, 28)}" stroke="#fff8ec" stroke-width="1.2" stroke-linecap="round" opacity=".36"/>`,
  ].join('')
  let sparkle = ''
  for (let i = 0; i < 60; i++) {
    sparkle += `<circle cx="${f(rand() * 2400 - 400)}" cy="${f(500 + gauss() * 60)}" r="${(0.9 + rand() * 1.1).toFixed(1)}" fill="#ffffff" class="tw s${Math.floor(rand() * 4)} d${Math.floor(rand() * 8)}"/>`
  }

  // Ein Hauch Licht im Band.
  let clouds = ''
  for (let i = 0; i < 14; i++) {
    clouds += `<ellipse cx="${f(rand() * 2200 - 300)}" cy="${f(500 + gauss() * 30)}" rx="${f(200 + rand() * 260)}" ry="${f(40 + rand() * 50)}" fill="#eef2ff" opacity="${(0.03 + rand() * 0.04).toFixed(2)}"/>`
  }

  // Spiralgalaxie: zwei Arme aus Punkten.
  let arms = ''
  for (let arm = 0; arm < 2; arm++) {
    for (let i = 0; i < 70; i++) {
      const t = i / 70
      const angle = arm * Math.PI + t * 3.4 * Math.PI
      const radius = 6 + t * 70
      const x = Math.cos(angle) * radius + gauss() * 3
      const y = Math.sin(angle) * radius + gauss() * 3
      arms += `<circle cx="${f(x)}" cy="${f(y)}" r="${(0.6 + rand() * 1.1).toFixed(2)}" fill="${pick(rand, ['#f3e3b5', '#cdd6ff', '#e8c77a'] as const)}" opacity="${(0.9 - t * 0.6).toFixed(2)}"/>`
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.tw{animation:twinkle 5s ease-in-out infinite}
.s0{animation-duration:3.4s}.s1{animation-duration:5.2s}.s2{animation-duration:7.1s}.s3{animation-duration:9.3s}
@keyframes twinkle{0%,100%{opacity:.25}50%{opacity:1}}
${delayRules(8, 1.7)}
.glow{animation:glow 18s ease-in-out infinite}
@keyframes glow{0%,100%{opacity:.8}50%{opacity:1}}
.spin{animation:spin 420s linear infinite;transform-origin:0 0}
@keyframes spin{to{transform:rotate(360deg)}}
.drift{animation:drift 300s linear infinite alternate}
@keyframes drift{from{transform:translate(0,0)}to{transform:translate(-50px,18px)}}
.planet{animation:hover 40s ease-in-out infinite alternate}
@keyframes hover{from{transform:translate(0,0)}to{transform:translate(0,-10px)}}
.shoot{animation:shoot 16s ease-in infinite;opacity:0}
@keyframes shoot{0%,88%{transform:translate(0,0);opacity:0}90%{opacity:.9}96%{transform:translate(380px,170px);opacity:0}100%{opacity:0}}
${REDUCED('.tw,.glow,.spin,.drift,.planet,.shoot')}
</style>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#03040a"/><stop offset=".5" stop-color="#070a16"/><stop offset="1" stop-color="#0a0b18"/></linearGradient>
<linearGradient id="bandGlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8c4ec" stop-opacity="0"/><stop offset=".3" stop-color="#b8c4ec" stop-opacity=".03"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".08"/><stop offset=".7" stop-color="#b8c4ec" stop-opacity=".03"/><stop offset="1" stop-color="#b8c4ec" stop-opacity="0"/></linearGradient>
<radialGradient id="core" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff" stop-opacity=".12"/><stop offset=".4" stop-color="#eef2ff" stop-opacity=".08"/><stop offset="1" stop-color="#eef2ff" stop-opacity="0"/></radialGradient>
<radialGradient id="galaxy" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff4d8" stop-opacity=".95"/><stop offset=".25" stop-color="#e8c77a" stop-opacity=".35"/><stop offset="1" stop-color="#8a74c9" stop-opacity="0"/></radialGradient>
<radialGradient id="ringed" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#f4dca0"/><stop offset=".55" stop-color="#c39248"/><stop offset="1" stop-color="#3a2a14"/></radialGradient>
<radialGradient id="giant" cx=".72" cy=".25" r=".85"><stop offset="0" stop-color="#2c3d73"/><stop offset=".4" stop-color="#141c3c"/><stop offset="1" stop-color="#04060d"/></radialGradient>
<radialGradient id="giantAir" cx=".5" cy=".5" r=".5"><stop offset=".86" stop-color="#e8c77a" stop-opacity="0"/><stop offset=".93" stop-color="#e8c77a" stop-opacity=".35"/><stop offset="1" stop-color="#e8c77a" stop-opacity="0"/></radialGradient>
<radialGradient id="red" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e3946a"/><stop offset=".6" stop-color="#8f3f2a"/><stop offset="1" stop-color="#2a100a"/></radialGradient>
<linearGradient id="trail" x1="0" y1="0" x2="1" y2=".45"><stop offset="0" stop-color="#f3e3b5" stop-opacity="0"/><stop offset="1" stop-color="#fff6e0" stop-opacity=".95"/></linearGradient>
<filter id="haze" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="30"/></filter>
<filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
<clipPath id="ringFront"><rect x="-200" y="0" width="400" height="200"/></clipPath>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g class="drift">
<g transform="rotate(-24 800 500)">
<rect x="-400" y="220" width="2400" height="560" fill="url(#bandGlow)" filter="url(#haze)" class="glow"/>
<g filter="url(#haze)" class="glow">${clouds}</g>
<ellipse cx="560" cy="500" rx="460" ry="170" fill="url(#core)" class="glow"/>
${band}
${sparkle}
</g>
${stars}
</g>
<g transform="translate(250 190) scale(1 .45) rotate(-20)">
<circle r="95" fill="url(#galaxy)" filter="url(#soft)"/>
<g class="spin">${arms}</g>
</g>
<g class="shoot"><line x1="180" y1="120" x2="300" y2="174" stroke="url(#trail)" stroke-width="1.6" stroke-linecap="round"/></g>
<svg x="0" y="0" width="1600" height="1000" viewBox="0 0 1000 1000" preserveAspectRatio="xMaxYMin meet">
<g transform="translate(830 175) rotate(-18)"><g class="planet">
<ellipse rx="96" ry="24" fill="none" stroke="#e2c48a" stroke-opacity=".55" stroke-width="7"/>
<ellipse rx="112" ry="29" fill="none" stroke="#c39248" stroke-opacity=".35" stroke-width="4"/>
<circle r="46" fill="url(#ringed)"/>
<g clip-path="url(#ringFront)">
<ellipse rx="96" ry="24" fill="none" stroke="#f0d79c" stroke-opacity=".8" stroke-width="7"/>
<ellipse rx="112" ry="29" fill="none" stroke="#c39248" stroke-opacity=".5" stroke-width="4"/>
</g>
</g></g>
<circle cx="900" cy="430" r="11" fill="url(#red)"/>
</svg>
<svg x="0" y="0" width="1600" height="1000" viewBox="0 0 1000 1000" preserveAspectRatio="xMinYMax meet">
<g class="planet">
<circle cx="40" cy="1060" r="300" fill="url(#giant)"/>
<circle cx="40" cy="1060" r="312" fill="url(#giantAir)"/>
</g>
</svg>
</svg>`
}

// Polarlicht: grüne und violette Lichtvorhänge über Sternen, unten eine verschneite Bergkette.
export const polar = (): string => {
  const rand = random(4206901)
  let stars = ''
  for (let i = 0; i < 110; i++) {
    const r = 0.4 + rand() * rand() * 1.5
    stars += `<circle cx="${f(rand() * 1600)}" cy="${f(rand() * 700)}" r="${r.toFixed(2)}" fill="${pick(rand, ['#ffffff', '#e6f2ff', '#dff8ee'] as const)}" class="tw s${Math.floor(rand() * 4)} d${Math.floor(rand() * 8)}"/>`
  }

  // Ein Lichtvorhang: oben und unten eine Welle, dazwischen der Verlauf.
  const curtain = (base: number, height: number, waves: number, phase: number, amp: number): string => {
    const top: string[] = []
    const bottom: string[] = []
    for (let i = 0; i <= 40; i++) {
      const x = -200 + (i / 40) * 2000
      const w = Math.sin((i / 40) * waves * Math.PI * 2 + phase)
      const w2 = Math.sin((i / 40) * (waves * 1.7) * Math.PI * 2 + phase * 1.3)
      const yb = base + w * amp + w2 * amp * 0.35
      bottom.push(`${f(x)},${f(yb)}`)
      top.unshift(`${f(x)},${f(yb - height - w2 * 40)}`)
    }
    return `M${bottom.join('L')}L${top.join('L')}Z`
  }

  let ridgeFar = 'M-50,1000'
  for (let x = -50; x <= 1650; x += 50) {
    ridgeFar += `L${x},${f(820 + Math.sin(x / 130) * 40 - rand() * 70)}`
  }
  ridgeFar += 'L1650,1000Z'

  // Nahe Berge: Gipfel mit Schneekappen, nur an den Seiten hoch.
  const peaks: [number, number, number][] = [
    [-40, 700, 260], [180, 780, 220], [420, 860, 200], [700, 900, 220], [980, 880, 200], [1250, 790, 230], [1500, 690, 270], [1700, 760, 240],
  ]
  let near = 'M-300,1000'
  let snow = ''
  for (const [x, y, w] of peaks) {
    near += `L${x - w},1000L${x},${y}L${x + w},1000`
    const sx = w * 0.28
    const sy = (1000 - y) * 0.28
    snow += `M${x},${y}L${f(x + sx)},${f(y + sy)}L${f(x + sx * 0.45)},${f(y + sy * 0.8)}L${f(x)},${f(y + sy * 1.05)}L${f(x - sx * 0.5)},${f(y + sy * 0.75)}L${f(x - sx)},${f(y + sy)}Z`
  }
  near += 'L1900,1000Z'

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
<style>
.tw{animation:twinkle 5s ease-in-out infinite}
.s0{animation-duration:3.4s}.s1{animation-duration:5.2s}.s2{animation-duration:7.1s}.s3{animation-duration:9.3s}
@keyframes twinkle{0%,100%{opacity:.25}50%{opacity:1}}
${delayRules(8, 1.7)}
.a1{animation:wave1 38s ease-in-out infinite alternate}
.a2{animation:wave2 52s ease-in-out infinite alternate}
.a3{animation:wave3 67s ease-in-out infinite alternate}
@keyframes wave1{from{transform:translate(-90px,0) skewX(4deg);opacity:.75}50%{opacity:1}to{transform:translate(110px,-10px) skewX(-5deg);opacity:.8}}
@keyframes wave2{from{transform:translate(80px,6px) skewX(-4deg);opacity:.6}50%{opacity:.95}to{transform:translate(-120px,-6px) skewX(5deg);opacity:.65}}
@keyframes wave3{from{transform:translate(-60px,0);opacity:.45}50%{opacity:.8}to{transform:translate(90px,-12px);opacity:.5}}
.rays{animation:rays 11s ease-in-out infinite alternate}
@keyframes rays{from{opacity:.45;transform:translate(0,0)}to{opacity:.8;transform:translate(30px,0)}}
${REDUCED('.tw,.a1,.a2,.a3,.rays')}
</style>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02040a"/><stop offset=".6" stop-color="#05101c"/><stop offset="1" stop-color="#0a1a24"/></linearGradient>
<linearGradient id="green" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#5ff2b0" stop-opacity=".9"/><stop offset=".25" stop-color="#2fd18f" stop-opacity=".55"/><stop offset=".65" stop-color="#3a9bd0" stop-opacity=".2"/><stop offset="1" stop-color="#8a5cf0" stop-opacity="0"/></linearGradient>
<linearGradient id="violet" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b48cff" stop-opacity=".7"/><stop offset=".35" stop-color="#7b5ce8" stop-opacity=".35"/><stop offset="1" stop-color="#e070c0" stop-opacity="0"/></linearGradient>
<linearGradient id="teal" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7ff5d0" stop-opacity=".6"/><stop offset=".4" stop-color="#3fc0a8" stop-opacity=".25"/><stop offset="1" stop-color="#3fc0a8" stop-opacity="0"/></linearGradient>
<linearGradient id="snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfeef0"/><stop offset="1" stop-color="#8fb3bd"/></linearGradient>
<radialGradient id="horizon" cx=".5" cy="1" r=".7"><stop offset="0" stop-color="#2fd18f" stop-opacity=".14"/><stop offset="1" stop-color="#2fd18f" stop-opacity="0"/></radialGradient>
<pattern id="stripes" width="22" height="1000" patternUnits="userSpaceOnUse"><rect width="3" height="1000" fill="#ffffff"/><rect x="9" width="6" height="1000" fill="#ffffff" opacity=".6"/></pattern>
<mask id="rayMask"><rect x="-200" y="0" width="2000" height="1000" fill="url(#stripes)"/></mask>
<filter id="b10" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="b18" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>
<filter id="soft2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.2"/></filter>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
${stars}
<rect width="1600" height="1000" fill="url(#horizon)"/>
<g class="a3"><path d="${curtain(470, 330, 1.2, 2.1, 70)}" fill="url(#violet)" filter="url(#b18)"/></g>
<g class="a1"><path d="${curtain(560, 380, 1.6, 0.4, 85)}" fill="url(#green)" filter="url(#b10)"/></g>
<g class="a2"><path d="${curtain(640, 260, 2.2, 4.0, 55)}" fill="url(#teal)" filter="url(#b10)"/></g>
<g class="rays" mask="url(#rayMask)"><g class="a1"><path d="${curtain(560, 380, 1.6, 0.4, 85)}" fill="url(#green)" opacity=".5" filter="url(#b10)"/></g></g>
<path d="${ridgeFar}" fill="#0b1a24"/>
<path d="${near}" fill="#050b11"/>
<path d="${snow}" fill="url(#snow)" opacity=".55" filter="url(#soft2)"/>
</svg>`
}

// Tiefsee: Lichtstrahlen von oben, leuchtende Quallen, die langsam aufsteigen, Plankton wie Sterne.
export const tiefsee = (): string => {
  const rand = random(9081726)
  const dust = (count: number, top: number): string => {
    let d = ''
    for (let i = 0; i < count; i++) {
      d += `M${Math.round(rand() * 1600)} ${Math.round(top + rand() * (1000 - top))}h0`
    }
    return d
  }
  // Eine Lage Plankton, versetzt verdoppelt, damit die Schleife nahtlos läuft.
  const loop = (d: string): string =>
    d + d.replace(/M(\d+) (\d+)/g, (_m, x: string, y: string) => `M${x} ${Number(y) + 1000}`)
  let glow = ''
  for (let i = 0; i < 80; i++) {
    glow += `<circle cx="${f(rand() * 1600)}" cy="${f(200 + rand() * 800)}" r="${(0.8 + rand() * 1.4).toFixed(1)}" fill="${pick(rand, ['#9ff4ff', '#7fe0ff', '#c8b4ff'] as const)}" class="tw s${Math.floor(rand() * 4)} d${Math.floor(rand() * 8)}"/>`
  }
  let bubbles = ''
  for (let i = 0; i < 18; i++) {
    bubbles += `<circle cx="${f(rand() * 1600)}" cy="${f(1000 + rand() * 80)}" r="${(1.5 + rand() * 3).toFixed(1)}" fill="none" stroke="#bfefff" stroke-opacity=".5" class="bub b${Math.floor(rand() * 3)} d${Math.floor(rand() * 8)}"/>`
  }

  // Eine Qualle am Ursprung, Glocke oben, Tentakel nach unten.
  const jelly = (id: string, size: number): string => {
    let tentacles = ''
    for (let i = 0; i < 7; i++) {
      const x = -30 + i * 10
      const len = 90 + rand() * 70
      tentacles += `<path d="M${x},2 C${x + 10},${f(len * 0.3)} ${x - 10},${f(len * 0.6)} ${f(x + 4)},${f(len)}" class="tent t${i % 3}"/>`
    }
    return `<g transform="scale(${size})">
<g class="tents" stroke="url(#tent-${id})" stroke-width="1.6" fill="none" stroke-linecap="round">${tentacles}</g>
<path d="M-6,4 C-4,60 6,60 4,120" stroke="url(#tent-${id})" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6" class="tent t1"/>
<path class="bell" d="M-42,0 C-42,-56 42,-56 42,0 Q32,7 21,2 Q11,9 0,3 Q-11,9 -21,2 Q-32,7 -42,0Z" fill="url(#bell-${id})"/>
<ellipse cx="0" cy="-20" rx="18" ry="12" fill="#ffffff" opacity=".18" class="bell"/>
</g>`
  }
  const jellyDefs = (id: string, a: string, b: string): string =>
    `<radialGradient id="bell-${id}" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="${a}" stop-opacity=".95"/><stop offset=".6" stop-color="${b}" stop-opacity=".55"/><stop offset="1" stop-color="${b}" stop-opacity=".15"/></radialGradient>
<linearGradient id="tent-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}" stop-opacity=".8"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></linearGradient>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.tw{animation:twinkle 5s ease-in-out infinite}
.s0{animation-duration:3.4s}.s1{animation-duration:5.2s}.s2{animation-duration:7.1s}.s3{animation-duration:9.3s}
@keyframes twinkle{0%,100%{opacity:.2}50%{opacity:.9}}
${delayRules(8, 2.3)}
.beams{animation:beams 26s ease-in-out infinite alternate;transform-origin:800px -200px}
@keyframes beams{from{transform:rotate(-3deg);opacity:.55}to{transform:rotate(3deg);opacity:.9}}
.drift1{animation:drift 90s linear infinite}
.drift2{animation:drift 140s linear infinite}
@keyframes drift{from{transform:translate(0,0)}to{transform:translate(-30px,-1000px)}}
.bub{animation:bub 22s linear infinite;opacity:0}
.b0{animation-duration:18s}.b1{animation-duration:26s}.b2{animation-duration:34s}
@keyframes bub{0%{transform:translate(0,0);opacity:0}10%{opacity:.8}90%{opacity:.6}100%{transform:translate(20px,-1100px);opacity:0}}
.rise1{animation:rise 120s linear infinite;animation-delay:-40s}
.rise2{animation:rise 150s linear infinite;animation-delay:-25s}
.rise3{animation:rise 135s linear infinite;animation-delay:-95s}
@keyframes rise{0%{transform:translate(0,280px)}100%{transform:translate(40px,-1080px)}}
.bell{animation:pulse 4.5s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 100%}
@keyframes pulse{0%,100%{transform:scale(1,1)}45%{transform:scale(.86,1.08)}}
.tent{animation:sway 4.5s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 0}
.t1{animation-delay:-1.2s}.t2{animation-delay:-2.4s}
@keyframes sway{0%,100%{transform:skewX(6deg)}50%{transform:skewX(-6deg)}}
.caustic{animation:caustic 14s ease-in-out infinite alternate}
@keyframes caustic{from{transform:translate(-40px,0);opacity:.25}to{transform:translate(40px,6px);opacity:.5}}
${REDUCED('.tw,.beams,.drift1,.drift2,.bub,.rise1,.rise2,.rise3,.bell,.tent,.caustic')}
</style>
<defs>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b3b5a"/><stop offset=".35" stop-color="#062237"/><stop offset=".75" stop-color="#03111d"/><stop offset="1" stop-color="#01060b"/></linearGradient>
<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff0ff" stop-opacity=".22"/><stop offset=".7" stop-color="#bff0ff" stop-opacity=".04"/><stop offset="1" stop-color="#bff0ff" stop-opacity="0"/></linearGradient>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="jglow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
${jellyDefs('a', '#ffb3e6', '#a05cf0')}
${jellyDefs('b', '#9ff4ff', '#2f8fd8')}
${jellyDefs('c', '#ffe0a6', '#e07ab8')}
</defs>
<rect width="1600" height="1000" fill="url(#sea)"/>
<g class="caustic" stroke="#cdf6ff" stroke-width="1.2" fill="none" opacity=".35">
<path d="M-100,40 Q100,10 300,45 T700,40 T1100,48 T1500,38 T1900,44"/>
<path d="M-100,90 Q120,60 320,95 T720,88 T1120,98 T1520,86 T1900,92" opacity=".6"/>
</g>
<g class="beams" filter="url(#soft)">
<polygon points="560,-50 660,-50 520,1000 300,1000" fill="url(#beam)"/>
<polygon points="780,-50 840,-50 900,1000 760,1000" fill="url(#beam)"/>
<polygon points="980,-50 1100,-50 1380,1000 1150,1000" fill="url(#beam)"/>
</g>
<g class="drift1"><path d="${loop(dust(500, 0))}" stroke="#9fdcff" stroke-width="1.2" stroke-linecap="round" opacity=".35"/></g>
<g class="drift2"><path d="${loop(dust(250, 0))}" stroke="#d6f6ff" stroke-width="2" stroke-linecap="round" opacity=".3"/></g>
${glow}
${bubbles}
<g transform="translate(230 760)"><g class="rise1"><g filter="url(#jglow)">${jelly('a', 1.5)}</g></g></g>
<g transform="translate(1390 820)"><g class="rise2"><g filter="url(#jglow)">${jelly('b', 1.25)}</g></g></g>
<g transform="translate(1120 760)"><g class="rise3"><g filter="url(#jglow)" opacity=".75">${jelly('c', 0.8)}</g></g></g>
</svg>`
}
