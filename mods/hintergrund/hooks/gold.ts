// Nacht und Gold: dunkler Grund, weiches Goldlicht, feine Goldringe oben rechts.
// Die Szene lebt mit: Arbeitet Claude, atmet das Licht; wartet Claude auf dich, ist es still.
// Der innere Ring füllt sich mit dem Kontext, der äußere mit dem 5-Stunden-Limit.

export type GoldLage = {
  aktiv: boolean
  kontext?: number // 0 bis 100
  limit?: number // 0 bis 100
  blitz?: 'fertig' | 'fehler'
  blitzNr: number
  sekunden: number // seit Sitzungsstart, damit die Bewegung beim Neuzeichnen nicht springt
}

const RUHE: GoldLage = { aktiv: false, blitzNr: 0, sekunden: 0 }

const verzug = (sekunden: number, dauer: number): string => `-${(sekunden % dauer).toFixed(1)}s`

// Bogen auf einem Ring um (1380, 120), Start oben, im Uhrzeigersinn.
const bogen = (r: number, prozent: number): string => {
  const umfang = 2 * Math.PI * r
  const voll = Math.max(0, Math.min(100, prozent)) / 100
  return `stroke-dasharray="${(umfang * voll).toFixed(1)} ${umfang.toFixed(1)}"`
}

const ringFarbe = (prozent: number): string => (prozent >= 85 ? '#f2a38f' : prozent >= 70 ? '#f0c27a' : '#e9d5a1')

export const gold = (lage: GoldLage = RUHE): string => {
  const s = lage.sekunden
  const kontext = lage.kontext
  const limit = lage.limit
  const blitz =
    lage.blitz === 'fertig'
      ? `<g class="blitz"><ellipse cx="1300" cy="160" rx="900" ry="620" fill="url(#licht)"/></g>`
      : lage.blitz === 'fehler'
        ? `<g class="blitz"><ellipse cx="800" cy="980" rx="1100" ry="380" fill="url(#rot)"/></g>`
        : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.drift-a { animation: driftA 70s ease-in-out infinite alternate; animation-delay: ${verzug(s, 140)}; transform-origin: 1250px 180px; }
.drift-b { animation: driftB 90s ease-in-out infinite alternate; animation-delay: ${verzug(s, 180)}; transform-origin: 250px 850px; }
.drift-c { animation: driftC 110s ease-in-out infinite alternate; animation-delay: ${verzug(s, 220)}; transform-origin: 800px 500px; }
.ringe { animation: dreh 240s linear infinite; animation-delay: ${verzug(s, 240)}; transform-origin: 1380px 120px; }
.atem { animation: atem 6s ease-in-out infinite; transform-origin: 1380px 120px; }
.funke { animation: glimm 9s ease-in-out infinite; }
.funke.z2 { animation-delay: -3s; animation-duration: 11s; }
.funke.z3 { animation-delay: -6s; animation-duration: 13s; }
.blitz { opacity: 0; animation: blitz 2.6s ease-out 1; }
@keyframes driftA { from { transform: translate(0px, 0px) scale(1); } to { transform: translate(-140px, 90px) scale(1.12); } }
@keyframes driftB { from { transform: translate(0px, 0px) scale(1); } to { transform: translate(160px, -70px) scale(1.15); } }
@keyframes driftC { from { transform: translate(0px, 0px); opacity: 0.55; } to { transform: translate(-90px, 40px); opacity: 0.9; } }
@keyframes dreh { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes glimm { 0%, 100% { opacity: 0.15; } 50% { opacity: 0.6; } }
@keyframes atem { 0%, 100% { opacity: 0.25; transform: scale(0.96); } 50% { opacity: 0.85; transform: scale(1.04); } }
@keyframes blitz { 0% { opacity: 0; } 18% { opacity: 1; } 100% { opacity: 0; } }
</style>
<defs>
<linearGradient id="grund" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#0e0d0c"/>
<stop offset="1" stop-color="#090909"/>
</linearGradient>
<radialGradient id="licht" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="#e9d5a1" stop-opacity="0.20"/>
<stop offset="0.45" stop-color="#c9b27a" stop-opacity="0.08"/>
<stop offset="1" stop-color="#c9b27a" stop-opacity="0"/>
</radialGradient>
<radialGradient id="kern" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="#f3e6c2" stop-opacity="0.28"/>
<stop offset="1" stop-color="#e9d5a1" stop-opacity="0"/>
</radialGradient>
<radialGradient id="glut" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="#b8925a" stop-opacity="0.13"/>
<stop offset="1" stop-color="#b8925a" stop-opacity="0"/>
</radialGradient>
<radialGradient id="kuehl" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="#26303f" stop-opacity="0.45"/>
<stop offset="1" stop-color="#26303f" stop-opacity="0"/>
</radialGradient>
<radialGradient id="rot" cx="0.5" cy="0.5" r="0.5">
<stop offset="0" stop-color="#d9604f" stop-opacity="0.22"/>
<stop offset="1" stop-color="#d9604f" stop-opacity="0"/>
</radialGradient>
<radialGradient id="rand" cx="0.5" cy="0.5" r="0.75">
<stop offset="0.55" stop-color="#000000" stop-opacity="0"/>
<stop offset="1" stop-color="#000000" stop-opacity="0.55"/>
</radialGradient>
<pattern id="punkte" width="40" height="40" patternUnits="userSpaceOnUse">
<circle cx="20" cy="20" r="0.9" fill="#e9d5a1" fill-opacity="0.07"/>
</pattern>
</defs>
<!-- grund -->
<rect width="1600" height="1000" fill="url(#grund)"/>
<rect width="1600" height="1000" fill="url(#punkte)"/>
<!-- licht -->
<g class="drift-c"><ellipse cx="800" cy="500" rx="700" ry="420" fill="url(#kuehl)"/></g>
<g class="drift-b"><ellipse cx="250" cy="850" rx="620" ry="460" fill="url(#glut)"/></g>
<g class="drift-a"><ellipse cx="1250" cy="180" rx="720" ry="560" fill="url(#licht)" opacity="${lage.aktiv ? 1 : 0.75}"/></g>
${lage.aktiv ? '<g class="atem"><circle cx="1380" cy="120" r="300" fill="url(#kern)"/></g>' : ''}
<!-- ringe -->
<g class="ringe" fill="none" stroke="#e9d5a1">
<circle cx="1380" cy="120" r="220" stroke-opacity="0.10" stroke-width="1"/>
<circle cx="1380" cy="120" r="320" stroke-opacity="0.07" stroke-width="1" stroke-dasharray="2 14"/>
<circle cx="1380" cy="120" r="430" stroke-opacity="0.05" stroke-width="1"/>
<circle cx="1380" cy="120" r="560" stroke-opacity="0.04" stroke-width="1" stroke-dasharray="80 40"/>
<circle cx="1380" cy="-100" r="6" fill="#e9d5a1" fill-opacity="0.35" stroke="none"/>
</g>
<!-- anzeige -->
<g fill="none" stroke-linecap="round" transform="rotate(-90 1380 120)">
${kontext === undefined ? '' : `<circle cx="1380" cy="120" r="220" stroke="${ringFarbe(kontext)}" stroke-opacity="0.45" stroke-width="2.5" ${bogen(220, kontext)}/>`}
${limit === undefined ? '' : `<circle cx="1380" cy="120" r="430" stroke="${ringFarbe(limit)}" stroke-opacity="0.32" stroke-width="2" ${bogen(430, limit)}/>`}
</g>
<!-- funken -->
<g fill="#f3e6c2">
<circle class="funke" cx="1120" cy="300" r="1.6" opacity="0.3"/>
<circle class="funke z2" cx="1460" cy="420" r="1.3" opacity="0.3"/>
<circle class="funke z3" cx="980" cy="140" r="1.2" opacity="0.3"/>
<circle class="funke z2" cx="180" cy="160" r="1.2" opacity="0.3"/>
<circle class="funke" cx="420" cy="760" r="1.4" opacity="0.3"/>
<circle class="funke z3" cx="1500" cy="860" r="1.2" opacity="0.3"/>
</g>
<!-- blitz ${lage.blitzNr} -->
${blitz}
<!-- rand -->
<rect width="1600" height="1000" fill="url(#rand)"/>
</svg>`
}
