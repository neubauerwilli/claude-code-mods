// Fortschrittsbalken: eine schlanke Glaskapsel im Stil der Batterien darunter.
// Nur Balken, Prozent und "8 von 13". Keine Uhrzeit im Bild, sonst würde es bei jedem
// Takt neu gezeichnet und die Bewegung spränge an den Anfang.

const H = 28
const BALKEN = 168
const BH = 8
const FARBEN = ['#34d399', '#22d3ee', '#818cf8']
const FERTIG = ['#34d399', '#4ade80', '#a3e635']

const z = (n) => Number(n.toFixed(1))

// lage: 'plant' | 'laeuft' | 'ruht' | 'fertig' | 'gestoppt'
export function kapsel({ von = 0, bis = 0, pct = 0, fertig = 0, gesamt = 0, lage = 'laeuft', name = 'Ziel' }) {
  const plant = lage === 'plant'
  const lebt = lage === 'laeuft'
  const ganz = lage === 'fertig'
  const [a, b, c] = ganz ? FERTIG : FARBEN
  const gross = plant ? 'plant …' : ganz ? 'geschafft' : `${pct} %`
  const klein = plant || ganz ? '' : lage === 'gestoppt' ? 'gestoppt' : `${fertig} von ${gesamt}`

  const bx = 12 + name.length * 6.6 + 10
  const by = (H - BH) / 2
  const tx = bx + BALKEN + 12
  const kx = tx + gross.length * 7.8 + 8
  const W = Math.ceil((klein ? kx + klein.length * 6.4 : tx + gross.length * 7.6) + 12)
  const voll = (f) => (f <= 0 ? 0 : z(Math.max(BH, Math.min(1, f) * BALKEN)))
  const w0 = voll(von)
  const w1 = voll(ganz ? 1 : bis)
  const wachsen = 'dur="1.4s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.16 1 0.3 1"'

  let fuellung = ''
  if (plant) {
    fuellung = `<g clip-path="url(#spur)"><rect x="${z(bx - 60)}" y="${by}" width="60" height="${BH}" rx="${BH / 2}" fill="url(#licht)"><animate attributeName="x" values="${z(bx - 60)};${z(bx + BALKEN)}" dur="1.8s" repeatCount="indefinite"/></rect></g>`
  } else if (w1 > 0) {
    const kopf = z(bx + w1 - BH / 2)
    const kopf0 = z(bx + Math.max(BH, w0) - BH / 2)
    fuellung = `<g opacity="${lebt || ganz ? 1 : 0.6}">
<rect x="${z(bx)}" y="${by}" width="${w1}" height="${BH}" rx="${BH / 2}" fill="url(#farbe)" opacity="0.55" filter="url(#schein)"><animate attributeName="width" values="${w0};${w1}" ${wachsen}/></rect>
<rect x="${z(bx)}" y="${by}" width="${w1}" height="${BH}" rx="${BH / 2}" fill="url(#farbe)"><animate attributeName="width" values="${w0};${w1}" ${wachsen}/></rect>
<g clip-path="url(#stand)"><rect x="${z(bx)}" y="${by + 1}" width="${BALKEN}" height="2" rx="1" fill="#ffffff" fill-opacity="0.35"/>${
      lebt ? `<rect x="${z(bx - 50)}" y="${by}" width="50" height="${BH}" fill="url(#licht)"><animate attributeName="x" values="${z(bx - 50)};${z(bx + BALKEN)};${z(bx + BALKEN)}" keyTimes="0;0.7;1" dur="3.2s" repeatCount="indefinite"/></rect>` : ''
    }</g>${
      lebt
        ? `<circle cx="${kopf}" cy="${H / 2}" r="4" fill="${c}"><animate attributeName="cx" values="${kopf0};${kopf}" ${wachsen}/><animate attributeName="r" values="4;9;9" keyTimes="0;0.7;1" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values="0.5;0;0" keyTimes="0;0.7;1" dur="2.4s" repeatCount="indefinite"/></circle>
<circle cx="${kopf}" cy="${H / 2}" r="2.4" fill="#ffffff"><animate attributeName="cx" values="${kopf0};${kopf}" ${wachsen}/></circle>`
        : ''
    }</g>`
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Inter, Segoe UI, sans-serif">
<defs>
<linearGradient id="farbe" gradientUnits="userSpaceOnUse" x1="${z(bx)}" y1="0" x2="${z(bx + BALKEN)}" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="0.55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
<linearGradient id="licht" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.65"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<filter id="schein" x="-20%" y="-150%" width="140%" height="400%"><feGaussianBlur stdDeviation="3"/></filter>
<clipPath id="spur"><rect x="${z(bx)}" y="${by}" width="${BALKEN}" height="${BH}" rx="${BH / 2}"/></clipPath>
<clipPath id="stand"><rect x="${z(bx)}" y="${by}" width="${w1}" height="${BH}" rx="${BH / 2}"><animate attributeName="width" values="${w0};${w1}" ${wachsen}/></rect></clipPath>
</defs>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="${(H - 1) / 2}" fill="#ffffff" fill-opacity="0.05" stroke="#ffffff" stroke-opacity="0.1"/>
<text x="12" y="${H / 2 + 4.3}" font-size="12.5" font-weight="500" fill="#ffffff" fill-opacity="0.8">${name}</text>
<rect x="${z(bx)}" y="${by}" width="${BALKEN}" height="${BH}" rx="${BH / 2}" fill="#ffffff" fill-opacity="0.1"/>
${fuellung}
<text x="${z(tx)}" y="${H / 2 + 4.6}" font-size="13.5" font-weight="700" fill="${plant ? '#ffffff' : b}">${gross}</text>${
    klein ? `\n<text x="${z(kx)}" y="${H / 2 + 4.3}" font-size="12.5" fill="#ffffff" fill-opacity="0.6">${klein}</text>` : ''
  }
</svg>`
  return { svg, hoehe: H, text: `${name}: ${gross}${klein ? `, ${klein}` : ''}` }
}
