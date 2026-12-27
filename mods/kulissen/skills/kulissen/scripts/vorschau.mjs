// Vorschau: übersetzt Szenen-Dateien (claude-code/shader) nach WebGL 2 und schreibt eine HTML-Seite, die sie live zeigt.
// Aufruf: node vorschau.mjs <ausgabe.html> <szene.ts> [weitere.ts ...]
// Braucht TypeScript nur zum Lesen der Dateien. Fehlt es, vorher einmal: npm install --prefix <ordner> typescript
// und den Ordner in der Umgebungsvariable KULISSEN_TS nennen (Pfad zu node_modules/typescript/lib/typescript.js).
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'

const require = createRequire(import.meta.url)
let ts
try { ts = require(process.env.KULISSEN_TS || 'typescript') } catch {
  console.error('TypeScript fehlt. Siehe Kopf dieser Datei.'); process.exit(1)
}
const K = ts.SyntaxKind
const EINS = new Set(['abs','sign','floor','trunc','fract','sqrt','sin','cos','exp','log','tanh','normalize','dx','dy','fwidth'])
const MEHR = new Set(['min','max','mod','pow','step','atan','mix','clamp','smoothstep','quot'])
const NAME = { dx: 'dFdx', dy: 'dFdy', pow: 'k_pow', min: 'k_min', max: 'k_max', mod: 'mod', mix: 'mix', atan: 'k_atan', quot: 'k_quot', smoothstep: 'k_ss', step: 'k_step', clamp: 'clamp' }
const GLOBAL = { time: ['uTime','float'], dt: ['uDt','float'], frame: ['uFrame','float'], size: ['uSize','vec2'], res: ['uRes','vec2'], px: ['(uSize.x/uRes.x)','float'], composer: ['uComposer','vec4'], still: ['0.0','float'], pointerCount: ['uPc','float'], PI: ['3.141592653589793','float'], first: ['(uFrame<0.5)','bool'], fresh: ['(uFrame<0.5)','bool'] }
const PIXEL = { uv: ['(gl_FragCoord.xy/uZiel)','vec2'], point: ['(gl_FragCoord.xy/uZiel*uSize)','vec2'], cell: ['floor(gl_FragCoord.xy)','vec2'], pixel: ['gl_FragCoord.xy','vec2'], px: ['(uSize.x/uZiel.x)','float'] }
const ZEIGER = { where: ['uPw[I]','vec4'], info: ['uPi[I]','vec4'], at: ['(uPw[I].xy*uSize)','vec2'], was: ['(uPw[I].zw*uSize)','vec2'], age: ['uPi[I].x','float'], down: ['uPi[I].y','float'], over: ['uPi[I].z','float'], gone: ['uPi[I].w','float'] }
const breite = t => ({ float: 1, vec2: 2, vec3: 3, vec4: 4 })[t] || 1
const typ = n => ['float', 'float', 'vec2', 'vec3', 'vec4'][n]
const zahl = s => /[.e]/i.test(s) ? s : s + '.0'

export function uebersetze(datei) {
  const quelle = readFileSync(datei, 'utf8')
  const sf = ts.createSourceFile(datei, quelle, ts.ScriptTarget.ES2022, true)
  const fehl = (n, m) => { const { line } = sf.getLineAndCharacterOfPosition(n.getStart()); throw new Error(`${basename(datei)}:${line + 1} ${m}: ${n.getText().slice(0, 80)}`) }
  const oben = new Map(), fns = [], puffer = [], uniforms = [], konst = []
  let bild, fps = 30, nr = 0
  const typName = t => t ? ({ number: 'float', boolean: 'bool' }[t.getText()] || t.getText()) : undefined

  const ausdruck = (n, env) => {
    if (ts.isParenthesizedExpression(n)) { const a = ausdruck(n.expression, env); return [`(${a[0]})`, a[1]] }
    if (ts.isNonNullExpression(n) || ts.isAsExpression(n)) return ausdruck(n.expression, env)
    if (ts.isNumericLiteral(n)) return [zahl(n.text), 'float']
    if (n.kind === K.TrueKeyword) return ['true', 'bool']
    if (n.kind === K.FalseKeyword) return ['false', 'bool']
    if (ts.isIdentifier(n)) {
      const v = env.get(n.text) || oben.get(n.text) || GLOBAL[n.text]
      return v ? v : fehl(n, 'unbekannter Name')
    }
    if (ts.isPrefixUnaryExpression(n)) {
      const a = ausdruck(n.operand, env)
      const z = { [K.MinusToken]: '-', [K.ExclamationToken]: '!', [K.PlusToken]: '' }[n.operator]
      return [`(${z}${a[0]})`, a[1]]
    }
    if (ts.isConditionalExpression(n)) {
      const a = ausdruck(n.condition, env), b = ausdruck(n.whenTrue, env), c = ausdruck(n.whenFalse, env)
      return [`(${a[0]}?${b[0]}:${c[0]})`, b[1]]
    }
    if (ts.isBinaryExpression(n)) {
      const a = ausdruck(n.left, env), b = ausdruck(n.right, env), o = n.operatorToken.getText()
      if (['&&', '||'].includes(o)) return [`(${a[0]}${o}${b[0]})`, 'bool']
      if (['===', '!=='].includes(o)) return [`(${a[0]}${o.slice(0, 2)}${b[0]})`, 'bool']
      if (['<', '>', '<=', '>='].includes(o)) return [`(${a[0]}${o}${b[0]})`, 'bool']
      if (['=', '+=', '-=', '*=', '/='].includes(o)) return [`${a[0]}${o}${b[0]}`, a[1]]
      if (!['+', '-', '*', '/'].includes(o)) fehl(n, 'Zeichen nicht unterstützt')
      return [`(${a[0]}${o}${b[0]})`, typ(Math.max(breite(a[1]), breite(b[1])))]
    }
    if (ts.isPropertyAccessExpression(n)) {
      const f = n.name.text
      if (ts.isIdentifier(n.expression)) {
        const v = env.get(n.expression.text) || oben.get(n.expression.text)
        if (v?.[1] === 'PIXEL') return PIXEL[f] || fehl(n, 'Feld')
        if (v?.[1] === 'ZEIGER') { const z = ZEIGER[f] || fehl(n, 'Feld'); return [z[0].replace('I', v[0]), z[1]] }
        if (v?.[1] === 'WERTE') return [`uW_${f}`, 'float']
        if (v?.[1] === 'PUFFER' && f === 'size') return [`vec2(textureSize(${v[0]},0))`, 'vec2']
      }
      const a = ausdruck(n.expression, env)
      return [`${a[0]}.${f}`, typ(f.length)]
    }
    if (ts.isCallExpression(n)) {
      if (ts.isPropertyAccessExpression(n.expression)) {
        const was = n.expression.name.text, wen = ausdruck(n.expression.expression, env), a = n.arguments.map(x => ausdruck(x, env))
        if (wen[1] === 'PUFFER') return was === 'sample' ? [a[1] ? `textureLod(${wen[0]},${a[0][0]},${a[1][0]})` : `textureLod(${wen[0]},${a[0][0]},0.0)`, 'vec4'] : [`texelFetch(${wen[0]},ivec2(${a[0][0]}),0)`, 'vec4']
        if (wen[1].startsWith?.('TAFEL')) return [`${wen[0]}[int(${a[0][0]})]`, wen[1].slice(6)]
        fehl(n, 'Aufruf')
      }
      const f = n.expression.getText(), a = n.arguments.map(x => ausdruck(x, env)), s = a.map(x => x[0]).join(',')
      if (/^vec[234]$/.test(f)) return [`${f}(${s})`, f]
      if (f === 'length' || f === 'dot') return [`${f}(${s})`, 'float']
      if (EINS.has(f)) return [`${NAME[f] || f}(${s})`, a[0][1]]
      if (MEHR.has(f)) {
        const w = Math.max(...a.map(x => breite(x[1]))), t = typ(w)
        // Alle Teile auf dieselbe Breite, sonst findet GLSL keine passende Fassung.
        return [`${NAME[f]}(${a.map(x => x[1] === t ? x[0] : `${t}(${x[0]})`).join(',')})`, t]
      }
      const eigen = oben.get(f)
      if (eigen) return [`${eigen[0]}(${s})`, eigen[1]]
      fehl(n, 'unbekannte Funktion')
    }
    fehl(n, 'nicht unterstützt')
  }

  const block = (n, env) => {
    if (!ts.isBlock(n)) return `{${satz(n, env)}}`
    const innen = new Map(env)
    return `{${n.statements.map(x => satz(x, innen)).join('\n')}}`
  }
  const satz = (n, env) => {
    if (ts.isVariableStatement(n)) return n.declarationList.declarations.map(d => {
      const a = ausdruck(d.initializer, env), t = typName(d.type) || a[1], name = `v${nr++}_${d.name.text}`
      env.set(d.name.text, [name, t]); return `${t} ${name}=${a[0]};`
    }).join('')
    if (ts.isExpressionStatement(n)) return ausdruck(n.expression, env)[0] + ';'
    if (ts.isReturnStatement(n)) return `return ${ausdruck(n.expression, env)[0]};`
    if (ts.isIfStatement(n)) return `if(${ausdruck(n.expression, env)[0]})${block(n.thenStatement, env)}${n.elseStatement ? `else ${block(n.elseStatement, env)}` : ''}`
    if (ts.isBreakStatement(n)) return 'break;'
    if (ts.isContinueStatement(n)) return 'continue;'
    if (ts.isBlock(n)) return block(n, env)
    if (ts.isForOfStatement(n)) {
      const lauf = n.initializer.declarations[0].name.text, innen = new Map(env), name = `i${nr++}`
      if (n.expression.getText() === 'pointers') { innen.set(lauf, [name, 'ZEIGER']); return `for(int ${name}=0;${name}<int(uPc);${name}++)${block(n.statement, innen)}` }
      if (ts.isCallExpression(n.expression) && n.expression.expression.getText() === 'range') {
        const a = n.expression.arguments.map(x => ausdruck(x, env)[0]); innen.set(lauf, [name, 'float'])
        return `for(float ${name}=${a.length > 1 ? a[0] : '0.0'};${name}<${a.at(-1)};${name}+=1.0)${block(n.statement, innen)}`
      }
    }
    fehl(n, 'Satz nicht unterstützt')
  }
  const rumpf = (fn, env) => ts.isBlock(fn.body) ? fn.body.statements.map(x => satz(x, env)).join('\n') : `return ${ausdruck(fn.body, env)[0]};`

  for (const st of sf.statements) {
    if (ts.isImportDeclaration(st)) continue
    if (ts.isExportAssignment(st)) { const m = /fps:\s*(\d+)/.exec(st.getText()); if (m) fps = +m[1]; continue }
    if (!ts.isVariableStatement(st)) fehl(st, 'oben nur const')
    for (const d of st.declarationList.declarations) {
      const name = d.name.text, w = d.initializer, ruf = ts.isCallExpression(w) ? w.expression.getText() : ''
      if (ruf === 'values') { for (const e of w.arguments[0].properties) uniforms.push(e.name.text); oben.set(name, ['', 'WERTE']) }
      else if (ruf === 'table') {
        const z = w.arguments[0].elements, t = ts.isArrayLiteralExpression(z[0]) ? typ(z[0].elements.length) : 'float'
        const teile = z.map(e => ts.isArrayLiteralExpression(e) ? `${t}(${e.elements.map(x => ausdruck(x, new Map())[0]).join(',')})` : ausdruck(e, new Map())[0])
        konst.push(`const ${t} g_${name}[${z.length}]=${t}[${z.length}](${teile.join(',')});`); oben.set(name, [`g_${name}`, `TAFEL_${t}`])
      }
      else if (ruf === 'buffer') {
        const o = Object.fromEntries(w.arguments[0].properties.map(e => [e.name.text, e.initializer.getText()]))
        oben.set(name, [`p_${name}`, 'PUFFER'])
        const fn = w.arguments[1]
        puffer.push({ name, einmal: o.once === 'true', wrap: /repeat/.test(o.wrap || '') ? 'repeat' : 'clamp', scale: o.scale ? +o.scale : 0, size: o.size ? JSON.parse(o.size.replace(/\/\/.*$/gm, '')) : null, float: !!o.float, nah: /nearest/.test(o.filter || ''), code: rumpf(fn, new Map([[fn.parameters[0].name.text, ['', 'PIXEL']]])), bis: fns.length })
      }
      else if (ruf === 'picture') { const fn = w.arguments[0]; bild = rumpf(fn, new Map([[fn.parameters[0].name.text, ['', 'PIXEL']]])) }
      else if (ts.isArrowFunction(w)) {
        const env = new Map(), rt = typName(w.type) || fehl(w, 'Rückgabetyp fehlt'), ps = w.parameters.map(q => { const t = typName(q.type); env.set(q.name.text, [`a_${q.name.text}`, t]); return `${t} a_${q.name.text}` })
        fns.push(`${rt} f_${name}(${ps.join(',')}){${rumpf(w, env)}}`); oben.set(name, [`f_${name}`, rt])
      }
      else { const a = ausdruck(w, new Map()); konst.push(`const ${a[1]} g_${name}=${a[0]};`); oben.set(name, [`g_${name}`, a[1]]) }
    }
  }
  const G = ['float', 'vec2', 'vec3', 'vec4']
  const kopf = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
out vec4 aus; uniform float uTime,uDt,uFrame,uPc; uniform vec2 uSize,uRes,uZiel; uniform vec4 uComposer,uPw[4],uPi[4];
${uniforms.map(u => `uniform float uW_${u};`).join('')}
${G.map(t => `${t} k_pow(${t} a,${t} b){return pow(max(a,${t}(0.0)),b);} ${t} k_min(${t} a,${t} b){return min(a,b);} ${t} k_max(${t} a,${t} b){return max(a,b);} ${t} k_step(${t} a,${t} b){return step(a,b);} ${t} k_ss(${t} a,${t} b,${t} x){${t} t=clamp((x-a)/(b-a),${t}(0.0),${t}(1.0));return t*t*(3.0-2.0*t);} ${t} k_atan(${t} y,${t} x){return atan(y,x);} ${t} k_quot(${t} a,${t} b){return trunc(a/b);}`).join('\n')}
`
  const mach = (code, bis, ich) => `${kopf}${puffer.filter(q => q !== ich).map(q => `uniform sampler2D p_${q.name};`).join('')}\n${konst.join('\n')}\n${fns.slice(0, bis).join('\n')}\nvec4 haupt(){${code}}\nvoid main(){aus=haupt();}`
  return { name: basename(datei).replace(/\.\w+$/, ''), fps, werte: uniforms, puffer: puffer.map(q => ({ ...q, code: mach(q.code, q.bis, q) })), bild: mach(bild, fns.length) }
}

export const SPIELER = `
class Kulisse{constructor(c,s){this.s=s;const g=this.g=c.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});this.c=c;g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
const vs=g.createShader(g.VERTEX_SHADER);g.shaderSource(vs,'#version 300 es\\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.0-1.0,0,1);}');g.compileShader(vs);
const bau=f=>{const sh=g.createShader(g.FRAGMENT_SHADER);g.shaderSource(sh,f);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(s.name+': '+g.getShaderInfoLog(sh));const p=g.createProgram();g.attachShader(p,vs);g.attachShader(p,sh);g.linkProgram(p);return p};
this.p=bau(s.bild);this.q=s.puffer.map(b=>({...b,p:bau(b.code)}));this.f=0;this.w={};this.z=[];this.b=0}
tex(q,w,h){const g=this.g;if(q.t&&q.w===w&&q.h===h)return false;if(q.t)g.deleteTexture(q.t);q.t=g.createTexture();q.w=w;q.h=h;g.bindTexture(g.TEXTURE_2D,q.t);g.texStorage2D(g.TEXTURE_2D,1,q.float?g.RGBA16F:g.RGBA8,w,h);const n=q.nah?g.NEAREST:g.LINEAR,r=q.wrap==='repeat'?g.REPEAT:g.CLAMP_TO_EDGE;for(const[a,b]of[[g.TEXTURE_MIN_FILTER,n],[g.TEXTURE_MAG_FILTER,n],[g.TEXTURE_WRAP_S,r],[g.TEXTURE_WRAP_T,r]])g.texParameteri(g.TEXTURE_2D,a,b);q.fb=q.fb||g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,q.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,q.t,0);return true}
lauf(p,w,h,t,bis){const g=this.g,u=n=>g.getUniformLocation(p,n);g.viewport(0,0,w,h);g.useProgram(p);const B=this.c.width/this.dpr,H=this.c.height/this.dpr;g.uniform1f(u('uTime'),t);g.uniform1f(u('uDt'),1/30);g.uniform1f(u('uFrame'),this.f);g.uniform2f(u('uSize'),B,H);g.uniform2f(u('uRes'),this.c.width,this.c.height);g.uniform2f(u('uZiel'),w,h);g.uniform4f(u('uComposer'),.25,.04,.75,.16);g.uniform1f(u('uPc'),this.z.length);this.z.forEach((m,i)=>{g.uniform4f(u('uPw['+i+']'),...m.w);g.uniform4f(u('uPi['+i+']'),...m.i)});for(const n of this.s.werte)g.uniform1f(u('uW_'+n),this.w[n]||0);this.q.slice(0,bis).forEach((q,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,q.t);g.uniform1i(u('p_'+q.name),i)});g.drawArrays(g.TRIANGLES,0,3)}
zeichne(t,dpr){this.dpr=dpr||1;const g=this.g;this.q.forEach((q,i)=>{const w=q.size?q.size[0]:Math.round(this.c.width/this.dpr*(q.scale||this.dpr)),h=q.size?q.size[1]:Math.round(this.c.height/this.dpr*(q.scale||this.dpr));const neu=this.tex(q,w,h);if(neu||!q.einmal){g.bindFramebuffer(g.FRAMEBUFFER,q.fb);this.lauf(q.p,w,h,t,i)}});g.bindFramebuffer(g.FRAMEBUFFER,null);this.lauf(this.p,this.c.width,this.c.height,t,99);this.f++}}
`
if (process.argv[1] && import.meta.url.endsWith(basename(process.argv[1]))) {
  const [, , ziel, ...dateien] = process.argv
  const szenen = dateien.map(uebersetze)
  writeFileSync(ziel, `<!doctype html><meta charset="utf-8"><title>Kulissen</title><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}canvas{width:100vw;height:100vh;display:block}</style><canvas></canvas><script>${SPIELER}
const S=${JSON.stringify(szenen).replace(/</g, '\\u003c')};const q=new URLSearchParams(location.hash.slice(1)),c=document.querySelector('canvas');try{
const k=new Kulisse(c,S.find(s=>s.name===q.get('s'))||S[0]);const dpr=+(q.get('dpr')||1);c.width=innerWidth*dpr;c.height=innerHeight*dpr;k.w.arbeit=+(q.get('arbeit')||0);
if(q.has('m')){const[x,y]=q.get('m').split(',').map(Number);k.z=[{w:[x,y,x,y],i:[2,0,0,0]}]}
if(q.has('t'))k.zeichne(+q.get('t'),dpr);else{onmousemove=e=>{const x=e.clientX/innerWidth,y=1-e.clientY/innerHeight;k.z=[{w:[x,y,x,y],i:[1,0,0,0]}]};const f=t=>{k.zeichne(t/1000,dpr);requestAnimationFrame(f)};requestAnimationFrame(f)}
}catch(e){document.body.innerHTML='<pre style="color:#f66;font:14px monospace;white-space:pre-wrap">'+e.message+'</pre>'}</script>`)
  console.log(ziel, szenen.map(s => s.name).join(' '))
}
