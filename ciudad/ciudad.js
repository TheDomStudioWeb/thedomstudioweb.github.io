// La ciudad The DOM: cada edificio es un proyecto de la DOM Store.
// Todo está hecho con formas simples. Para cambiar un edificio, buscá su id en EDIFICIOS.
import * as THREE from './libs/three.module.min.js';

const CREMA = '#e6dcc6', PAPEL = '#f6f1e6', GRAFITO = '#4a4d54', OSCURO = '#26282d', ORO = '#d4af37', BRONCE = '#9e7535', MADERA = '#8a6a48',
  VERDE = '#66775c', LADRILLO = '#a9603f', AZUL = '#44617c', PETROLEO = '#33605f', OCRE = '#c48f45', ROSA = '#cda08c', VIDRIO = '#39434d', PISO = '#b5a68b';
export const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const mezcla = (a, b, k) => a + (b - a) * k;
let semilla = 11; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;

// ---------- luz: sol con sombras, hora del día y ventanas que se prenden ----------
const VERT = `attribute vec3 color; attribute float aE, aM; uniform float uT; varying vec3 vW, vN, vC, vL; varying float vE, vM;
void main(){ mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
  M = modelMatrix * instanceMatrix;
  #endif
  vec4 w = M * vec4(position, 1.); if (aM > 3.5 && aM < 4.5) w.x += sin(uT * 1.2 + w.x * .5 + w.z) * .045 * max(0., w.y - 1.);
  vW = w.xyz; vL = position; vN = normalize(mat3(M) * normal); vC = color; vE = aE; vM = aM; gl_Position = projectionMatrix * viewMatrix * w; }`;
// Con ALTA suma vidrios con reflejo, texturas, brillo de metales y sombra de contacto del cielo. Sin ALTA es la versión liviana.
const FRAG = `precision highp float; varying vec3 vW, vN, vC, vL; varying float vE, vM;
uniform vec3 uSolDir, uSol, uAmb, uBruma, uCielo, uLamp, uFoco; uniform float uNoche, uLuz, uApaga, uCuarto; uniform sampler2D uSombra, uSombraC, uSombra2; uniform mat4 uMat, uMatC, uMat2;
#ifdef ALTA
#define TOMAS 14
#define RADIO .0019
#else
#define TOMAS 5
#define RADIO .0012
#endif
float leer(sampler2D m, vec2 u){ return dot(texture2D(m, u).rgb, vec3(1., 1./255., 1./65025.)); }
float azar(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
float ruido(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(azar(i), azar(i + vec2(1., 0.)), f.x), mix(azar(i + vec2(0., 1.)), azar(i + 1.), f.x), f.y); }
bool dentro(vec3 h){ return h.x > 0. && h.x < 1. && h.y > 0. && h.y < 1.; }
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float ndl = max(dot(N, uSolDir), 0.), s = 1., a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.28;
  vec3 h = (uMat * vec4(vW + N * .06, 1.)).xyz * .5 + .5;
  if (ndl > 0. && dentro(h)) { s = 0.; for (int i = 0; i < TOMAS; i++) { float fi = float(i), r = sqrt((fi + .5) / float(TOMAS)) * RADIO, an = fi * 2.4 + a; s += step(h.z - .0016, leer(uSombra, h.xy + r * vec2(cos(an), sin(an)))); } s /= float(TOMAS); }
  float ao = 1. - .38 * (1. - abs(N.y)) * exp(-max(vW.y, 0.) * 1.1); vec3 c = vC;
  #ifdef ALTA
  vec3 hc = (uMatC * vec4(vW + N * .45 + vec3(0., .05, 0.), 1.)).xyz * .5 + .5;
  if (dentro(hc)) { float q = 0.; for (int i = 0; i < 10; i++) { float fi = float(i), r = sqrt((fi + .5) / 10.) * .015, an = fi * 2.4 + a; q += step(hc.z - .002, leer(uSombraC, hc.xy + r * vec2(cos(an), sin(an)))); } ao *= mix(.5, 1.12, max(q / 10., uLuz)); }
  vec2 q = abs(N.x) > .6 ? vL.zy : vL.xy; bool pared = abs(N.y) < .5;
  if (vM < .5) c *= .965 + .07 * ruido(q * 5. + vL.z);
  else if (vM < 1.5) { if (pared) { float f = q.y / .17, fila = floor(f), u = q.x / .44 + .5 * mod(fila, 2.), ver = 1. - smoothstep(.22, .6, fwidth(f)); vec2 b = vec2(fract(u), fract(f)); float junta = max(step(b.x, .07), step(b.y, .15)); c *= mix(1., mix(.86 + .26 * azar(vec2(floor(u), fila)), 1.3, junta), ver); } }
  else if (vM < 2.5) c *= .84 + .3 * ruido(vec2(vL.x * 1.4, (vL.z + vL.y) * 17.));
  else if (vM < 3.5) {}
  else if (vM < 4.5) c *= .74 + .5 * ruido(vL.xz * 3.2 + vL.y * 2.);
  else if (vM < 5.5) { float f = vL.y / .2, ver = 1. - smoothstep(.25, .7, fwidth(f)); c *= mix(1., (.78 + .3 * fract(f)) * (.93 + .14 * azar(floor(vec2(vL.z / .3, f)))), ver); }
  else if (vM < 6.5) c *= .86 + .16 * ruido(vW.xz * .35) + .12 * ruido(vW.xz * 2.6);
  else c *= .92 + .13 * ruido(vW.xz * 7.);
  #endif
  vec3 luz = uSol * ndl * s + uAmb * (.78 + .3 * N.y) * ao;
  // interior abierto: un foco propio con su sombra
  if (uLuz > 0.) { float s2 = 1.; vec3 h2 = (uMat2 * vec4(vW + N * .04, 1.)).xyz * .5 + .5;
    if (uCuarto > .5 && dentro(h2)) { s2 = 0.; for (int i = 0; i < TOMAS; i++) { float fi = float(i), r = sqrt((fi + .5) / float(TOMAS)) * .0075, an = fi * 2.4 + a; s2 += step(h2.z - .004, leer(uSombra2, h2.xy + r * vec2(cos(an), sin(an)))); } s2 /= float(TOMAS); }
    vec3 d = uLamp - vW; float r2 = dot(d, d);
    luz = mix(luz, min(luz, vec3(.55)), uLuz * uCuarto) + uLuz * (vec3(1.05, .93, .76) * max(dot(N, uFoco), 0.) * s2 + vec3(.24, .23, .24) * (1. + .3 * N.y) + vec3(1., .82, .58) * max(dot(N, d / sqrt(r2)) * .8 + .2, 0.) * .5 / (1. + .16 * r2)); }
  c *= luz;
  if (vE > 1.) c += vC * (vE - 1.) * mix(.25, 1.3, max(uNoche, uLuz));
  else if (vE > 0.) { float luzV = smoothstep(vE * .8, vE * .8 + .14, uNoche);
    #ifdef ALTA
    vec3 V = normalize(cameraPosition - vW), G = normalize(N + vec3(fract(vE * 37.) - .5, fract(vE * 91.) - .5, 0.) * .07), R = reflect(-V, G);
    float borde = .1 + .16 * azar(vec2(floor(atan(R.x, R.z) * 9.), 3.)); vec3 refl = mix(uBruma, uCielo, clamp(R.y * 1.5, 0., 1.)); refl *= mix(.5, 1., smoothstep(borde - .02, borde + .02, R.y));
    c = mix(c, refl, (.24 + .6 * pow(1. - max(dot(G, V), 0.), 3.)) * (1. - luzV)); c += uSol * pow(max(dot(R, uSolDir), 0.), 160.) * s * .8;
    #endif
    c += vec3(1., .72, .36) * 1.15 * luzV; }
  #ifdef ALTA
  if (vM > 2.5 && vM < 3.5) { vec3 V = normalize(cameraPosition - vW), R = reflect(-V, N); c += vC * (uSol * s * pow(max(dot(R, uSolDir), 0.), 14.) * .8 + mix(uBruma, uCielo, clamp(R.y, 0., 1.)) * .22); }
  #endif
  c = c / (1. + max(max(c.r, c.g), c.b) * .16);
  c = mix(c, uBruma, max(uApaga * .62, smoothstep(48., 125., length(vW.xz))));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (azar(gl_FragCoord.xy + .5) - .5) / 220.;
}`;

// ---------- piezas ----------
// materias: 0 revoque, 1 ladrillo, 2 madera, 3 metal, 4 follaje, 5 teja, 6 pasto, 7 asfalto
const MATERIA = { [MADERA]: 2, [ORO]: 3, [GRAFITO]: 3, [BRONCE]: 3, '#a3a68e': 6, '#6f6b66': 7 }, LADRILLOS = new Set([LADRILLO, '#b8543f', OCRE, '#6e4350', ROSA]);
function pintar(g, color, brillo = 0, materia = MATERIA[color] || 0) {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, c = new THREE.Color(color), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aE', new THREE.BufferAttribute(new Float32Array(n).fill(brillo), 1)); g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(n).fill(materia), 1)); g.deleteAttribute('uv'); return g;
}
function unir(lista) {
  const out = new THREE.BufferGeometry();
  for (const [k, t] of [['position', 3], ['normal', 3], ['color', 3], ['aE', 1], ['aM', 1]]) {
    const a = new Float32Array(lista.reduce((s, g) => s + g.attributes[k].array.length, 0)); let o = 0;
    for (const g of lista) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, t));
  } return out;
}
const M4 = new THREE.Matrix4(), EU = new THREE.Euler(), CJ = new THREE.BoxGeometry(1, 1, 1);
// caja con los cantos apenas matados, como una maqueta de verdad
function biselada(w, h, d) {
  const b = Math.min(.07, Math.min(w, h, d) * .13), M = [w / 2, h / 2, d / 2], pos = [], nor = [], S = [-1, 1];
  const pt = (sg, eje) => ({ p: sg.map((s, i) => s * (M[i] - (i === eje ? 0 : b))), n: sg.map((s, i) => i === eje ? s : 0) });
  const tri = (a, b2, c) => { const u = b2.p.map((v, i) => v - a.p[i]), v = c.p.map((x, i) => x - a.p[i]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], q = a.n.map((k, i) => k + b2.n[i] + c.n[i]); for (const t of x[0] * q[0] + x[1] * q[1] + x[2] * q[2] > 0 ? [a, b2, c] : [a, c, b2]) { pos.push(...t.p); nor.push(...t.n); } };
  const cuad = (a, b2, c, e) => { tri(a, b2, c); tri(a, c, e); };
  for (let e = 0; e < 3; e++) { const f = (e + 1) % 3, g = (e + 2) % 3, sg = (x, y, z) => { const o = []; o[e] = x; o[f] = y; o[g] = z; return o; };
    for (const s of S) cuad(pt(sg(s, -1, -1), e), pt(sg(s, 1, -1), e), pt(sg(s, 1, 1), e), pt(sg(s, -1, 1), e));
    for (const y of S) for (const z of S) cuad(pt(sg(-1, y, z), f), pt(sg(1, y, z), f), pt(sg(1, y, z), g), pt(sg(-1, y, z), g)); }
  for (const x of S) for (const y of S) for (const z of S) tri(pt([x, y, z], 0), pt([x, y, z], 1), pt([x, y, z], 2));
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return o;
}
class Taller {
  constructor() { this.p = []; }
  pieza(g, color, x, y, z, ry = 0, brillo = 0, rx = 0, rz = 0) { g = pintar(g, color, brillo, this.m); g.applyMatrix4(M4.makeRotationFromEuler(EU.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); this.p.push(g); return this; }
  caja(w, h, d, color, x, y, z, ry = 0, brillo = 0, rx = 0, rz = 0) { return this.pieza(Math.min(w, h, d) > .24 && Math.max(w, h, d) < 40 ? biselada(w, h, d) : CJ.clone().scale(w, h, d), color, x, y + h / 2, z, ry, brillo, rx, rz); }
  tubo(r1, r2, h, color, x, y, z, n = 18, brillo = 0) { return this.pieza(new THREE.CylinderGeometry(r1, r2, h, n), color, x, y + h / 2, z, 0, brillo); }
  bola(r, color, x, y, z, brillo = 0) { return this.pieza(new THREE.SphereGeometry(r, 14, 10), color, x, y, z, 0, brillo); }
  aro(R, r, color, x, y, z, ry = 0, rx = 0, brillo = 0, arco = 6.2832) { return this.pieza(new THREE.TorusGeometry(R, r, 8, 40, arco), color, x, y, z, ry, brillo, rx); }
  disco(r, g, color, x, y, z, ry = 0, brillo = 0) { return this.pieza(new THREE.CylinderGeometry(r, r, g, 32), color, x, y, z, ry, brillo, Math.PI / 2); }
  prisma(pts, prof, color, x, y, z, ry = 0, brillo = 0) { return this.pieza(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth: prof, bevelEnabled: false }).translate(0, 0, -prof / 2), color, x, y, z, ry, brillo); }
  // volumen con ventanas al frente y a los costados
  torre(w, h, d, color, x = 0, y = 0, z = 0, { cols = 4, filas = Math.round(h / 1.15), marco = .56, vidrio = VIDRIO, desde = .5, fino = true } = {}) {
    this.m = LADRILLOS.has(color) ? 1 : undefined; this.caja(w, h, d, color, x, y, z); this.m = undefined; const dy = (h - desde - .25) / filas, vh = dy * .62;
    for (let f = 0; f < filas; f++) { const vy = y + desde + f * dy + (dy - vh) / 2;
      for (let c = 0; c < cols; c++) { const s = w / cols; this.caja(s * marco, vh, .05, vidrio, x - w / 2 + s * (c + .5), vy, z + d / 2, 0, .06 + azar() * .94); if (fino) this.caja(s * marco + .1, .05, .13, PAPEL, x - w / 2 + s * (c + .5), vy - .05, z + d / 2 + .04); }
      const cd = Math.max(1, Math.round(cols * d / w)), s = d / cd; for (let c = 0; c < cd; c++) for (const l of [-1, 1]) { this.caja(.05, vh, s * marco, vidrio, x + l * w / 2, vy, z - d / 2 + s * (c + .5), 0, .06 + azar() * .94); if (fino) this.caja(.13, .05, s * marco + .1, PAPEL, x + l * (w / 2 + .04), vy - .05, z - d / 2 + s * (c + .5)); } }
    return this;
  }
  techo2(w, h, d, color, x, y, z, ry = 0) { this.m = 5; this.prisma([[-w / 2, 0], [w / 2, 0], [0, h]], d, color, x, y, z, ry); this.m = undefined; return this; }
  toldo(w, x, y, z, a = ORO, b = PAPEL) { const n = Math.round(w / .42); for (let i = 0; i < n; i++) this.caja(w / n, .06, .95, i % 2 ? b : a, x - w / 2 + (i + .5) * w / n, y, z + .4, 0, 0, .42); return this; }
  persona(x, z, color = PAPEL, y = 0) { this.tubo(.15, .21, 1.05, color, x, y, z, 10); this.bola(.16, color, x, y + 1.24, z); return this; }
  mesa(w, d, x, z, color = MADERA, alto = .75) { this.caja(w, .08, d, color, x, alto - .08, z); for (const a of [-1, 1]) this.caja(.07, alto - .08, d * .85, OSCURO, x + a * (w / 2 - .1), 0, z); return this; }
  silla(x, z, ry = 0, color = GRAFITO) { this.caja(.46, .42, .46, color, x, 0, z, ry); return this.caja(.46, .5, .08, color, x - Math.sin(ry) * .2, .4, z - Math.cos(ry) * .2, ry); }
  monitor(x, y, z, ry = 0, color = '#e8c98a') { this.caja(.66, .44, .05, OSCURO, x, y + .12, z, ry); this.caja(.05, .14, .05, OSCURO, x, y, z, ry); return this.caja(.58, .36, .02, color, x + Math.sin(ry) * .03, y + .16, z + Math.cos(ry) * .03, ry, 1.7); }
  estante(w, x, y, z, n = 3) { const T = [CREMA, OCRE, AZUL, LADRILLO, PAPEL, GRAFITO]; for (let e = 0; e < n; e++) { this.caja(w, .05, .34, MADERA, x, y + e * .58, z); let u = -w / 2 + .05; while (u < w / 2 - .25) { const a = .12 + azar() * .22; if (azar() > .18) this.caja(a, .2 + azar() * .24, .24, T[Math.floor(azar() * 6)], x + u + a / 2, y + .05 + e * .58, z); u += a + .04; } } return this; }
  arbol(x, z, k = 1, color = VERDE) { this.tubo(.07 * k, .11 * k, 1.3 * k, '#6b5a48', x, 0, z, 6); this.m = 4; for (let i = 0; i < 4; i++) { const a = i * 2.4; this.pieza(new THREE.IcosahedronGeometry((.55 + azar() * .25) * k, 1), color, x + Math.cos(a) * .36 * k, (1.55 + azar() * .6) * k, z + Math.sin(a) * .36 * k); } this.m = undefined; return this; }
  cipres(x, z, k = 1) { this.m = 4; this.pieza(new THREE.ConeGeometry(.42 * k, 2.8 * k, 8), '#4f6350', x, 1.6 * k, z); this.m = undefined; return this; }
  sala(w, d, pared = CREMA, suelo = PISO, alto = 2.3) { this.caja(w, .12, d, suelo, 0, 0, 0); this.caja(w, alto, .12, pared, 0, .1, -d / 2 + .06); return this.caja(.12, alto, d, pared, -w / 2 + .06, .1, 0); }
  grua(x, z, h, ry = 0, color = ORO) {
    for (const [a, b] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) this.caja(.06, h, .06, color, x + a, 0, z + b);
    for (let y = .3; y < h; y += .62) { this.caja(.42, .04, .04, color, x, y, z + .17, 0, 0, 0, .75); this.caja(.04, .04, .42, color, x + .17, y, z, 0, 0, .75); }
    const c = Math.cos(ry), s = Math.sin(ry), P = (l, y, w, a) => this.caja(l, a, a, color, x + w * c, y, z - w * s, ry);
    P(5.4, h, 1.7, .1); P(4.6, h + .5, 1.3, .06); for (let i = 0; i < 8; i++) this.caja(.05, .55, .05, color, x + (-.7 + i * .6) * c, h, z - (-.7 + i * .6) * s, ry, 0, 0, i % 2 ? .5 : -.5);
    this.caja(.7, .6, .5, GRAFITO, x - .9 * c, h - .5, z + .9 * s, ry); this.caja(.5, .55, .45, PAPEL, x + .35 * c, h - .55, z - .35 * s, ry);
    const g = 3.3; this.caja(.03, 1.5, .03, OSCURO, x + g * c, h - 1.5, z - g * s); return this.caja(.8, .16, .4, LADRILLO, x + g * c, h - 1.65, z - g * s, ry);
  }
}
const corazon = k => { const s = new THREE.Shape(); s.moveTo(0, -1.1 * k); s.bezierCurveTo(-2 * k, .3 * k, -.95 * k, 1.5 * k, 0, .55 * k); s.bezierCurveTo(.95 * k, 1.5 * k, 2 * k, .3 * k, 0, -1.1 * k); return new THREE.ExtrudeGeometry(s, { depth: .45, bevelEnabled: false, curveSegments: 14 }); };

// Obra en construcción: lo que en la tienda dice «Próximamente»
const obra = (pisos, color, extra) => t => {
  t.caja(6, .1, 5.2, '#a08f74', 0, 0, 0); for (let f = 0; f < pisos; f++) { t.caja(4.2, .16, 3.4, '#b9b3a6', 0, 1.6 + f * 1.6, 0); for (const a of [-1.9, 0, 1.9]) for (const b of [-1.5, 1.5]) t.caja(.2, 1.6, .2, '#aaa396', a, f * 1.6, b); }
  t.caja(4.2, 1.1, .12, color, 0, .1, -1.6); for (let i = 0; i < 6; i++) t.caja(.04, pisos * 1.6 + .9, .04, OCRE, -2.4 + i * .96, 0, 1.95); for (let f = 1; f <= pisos; f++) t.caja(5, .05, .4, MADERA, 0, f * 1.6 - .2, 1.95);
  for (let i = 0; i < 5; i++) t.caja(.05, .9, .05, '#aaa396', -1.9 + i * .95, pisos * 1.6 + .1, -1.4); t.caja(.9, .5, .6, LADRILLO, 2.3, .1, 2.1); t.persona(1.2, .6, OCRE, pisos * 1.6 + .16);
  t.grua(-2.4, -1.9, pisos * 1.6 + 4, extra ?? -.5);
};

// ---------- interiores con vida: cada uno cuenta una sola cosa, en pocos segundos ----------
// nuevo(armar) crea una pieza que se mueve; letra(texto, ancho, alto) un cartel. mover(s) recibe el segundo de la vuelta.
const gente = c => t => t.persona(0, 0, c), arco = (o, a, b, k, alto = 0) => o.position.set(mezcla(a[0], b[0], k), mezcla(a[1], b[1], k) + Math.sin(k * Math.PI) * alto, mezcla(a[2], b[2], k));
const camina = (o, a, b, k) => { arco(o, a, b, k); if (k > 0 && k < 1) o.position.y += Math.abs(Math.sin(k * 22)) * .06; };
const ESCENAS = {
  hub(nuevo, letra) {
    const X = [-1.5, -.28, .94, 2.16], carta = nuevo(t => t.caja(.96, .27, .07, ORO, 0, -.135, 0, 0, 1.35)), tel = nuevo(t => t.caja(.2, .05, .36, OSCURO, 0, 0, 0).caja(.16, .02, .3, '#e8c98a', 0, .05, 0, 0, 1.9)), vende = nuevo(gente(OCRE)), barra = nuevo(t => t.caja(.08, 1, .34, ORO, 0, 0, 0, 0, 1.2));
    ['Nuevas', 'Llamar', 'Entrevista', 'Contrato'].forEach((n, i) => letra(n, 1.04, .24, null, ORO).position.set(X[i], 2.36, -2.07)); barra.position.set(-2.92, 1, -.62);
    return { dura: 12, foto: 7.8, textos: [[0, 'Entra una consulta'], [3.9, 'Hoy toca llamarla'], [6.3, 'Se agenda la entrevista'], [8.7, 'Contrato firmado']], mover(s) {
      tel.position.set(-.95, .77 + (s < 1.2 ? Math.abs(Math.sin(s * 40)) * .03 : 0), .75); const pasos = [suave(3.9, 5, s), suave(6.3, 7.4, s), suave(8.7, 9.8, s)], x = X[0] + 1.22 * (pasos[0] + pasos[1] + pasos[2]), v = suave(1, 2.6, s);
      if (v < 1) arco(carta, [-.95, 1, .75], [X[0], 1.96, -2.04], v, .5); else carta.position.set(x, 1.96, -2.04 + .12 * pasos.reduce((q, k) => q + Math.sin(k * Math.PI), 0));
      carta.scale.setScalar(Math.max(.001, suave(.7, 1.4, s) * (1 - suave(11.4, 11.9, s)) * (1 + .12 * Math.sin(suave(9.8, 10.5, s) * Math.PI)))); vende.position.set(x + .1, .1 + Math.abs(Math.sin((x - X[0]) * 7)) * .05 + (s > 9.8 ? Math.abs(Math.sin((s - 9.8) * 7)) * .16 * (1 - suave(11, 11.6, s)) : 0), -1.45);
      barra.scale.y = .35 + .72 * suave(9.8, 10.7, s) * (1 - suave(11.5, 12, s)); } };
  },
  veterinaria(nuevo, letra) {
    const PELO = '#b9793f', perro = new THREE.Group(), cuerpo = nuevo(t => { t.caja(.78, .34, .32, PELO, 0, .3, 0).caja(.34, .32, .3, PELO, .5, .56, 0).caja(.2, .16, .2, PAPEL, .72, .58, 0).caja(.05, .06, .06, OSCURO, .83, .67, 0).caja(.1, .26, .06, '#7d4e28', .44, .62, .17).caja(.1, .26, .06, '#7d4e28', .44, .62, -.17).caja(.09, .06, .34, LADRILLO, .33, .56, 0); for (const z of [-.1, .1]) t.bola(.03, OSCURO, .67, .8, z); }, perro), patas = [[-.28, .1], [.28, -.1], [-.28, -.1], [.28, .1]].map(([x, z]) => { const m = nuevo(t => t.caja(.1, .32, .1, PELO, 0, -.32, 0), perro); m.position.set(x, .34, z); return m; }), cola = nuevo(t => t.caja(.36, .08, .08, PELO, -.18, -.04, 0), perro);
    cola.position.set(-.38, .58, 0); const duenia = nuevo(gente(OCRE)), vete = nuevo(gente(AZUL)), lineas = [1.55, 1.25, 1.95, 1.7].map((w, i) => { const m = nuevo(t => t.caja(w, .11, .03, i ? '#8a8577' : ORO, w / 2, 0, 0)); m.position.set(i < 2 ? .98 : .2, [2.24, 1.95, 1.5, 1.25][i], -2.1); return m; }), dia = nuevo(t => t.caja(.31, .31, .05, ORO, 0, -.155, 0, 0, 1.4)); dia.position.set(-2.19 + 3 * .32, 2.095 - .34, -2.12);
    letra('Turnos', .9, .2, LADRILLO, PAPEL).position.set(-1.55, 2.43, -2.1); void cuerpo;
    return { dura: 13, foto: 8.8, textos: [[0, 'Llega el paciente'], [3.3, 'Su ficha, completa en el momento'], [7.3, 'El próximo turno queda agendado'], [10, 'Con su recordatorio']], mover(s) {
      const va = suave(0, 2.4, s), sube = suave(2.5, 3.2, s), baja = suave(9.6, 10.3, s), sale = suave(10.4, 12.8, s), A = [3.4, .1, 2.6], B = [1.55, .1, .75], M = [.25, .96, -.15];
      if (sale > 0) camina(perro, B, A, sale); else if (baja > 0) arco(perro, M, B, baja, .4); else if (sube > 0) arco(perro, B, M, sube, .6); else camina(perro, A, B, va); perro.rotation.y = sale > 0 ? -.8 : mezcla(2.35, 0, sube) - .8 * baja;
      const anda = (va < 1 && s < 2.4) || (sale > 0 && sale < 1); patas.forEach((m, i) => { m.rotation.z = anda ? Math.sin(s * 15 + (i < 2 ? 0 : Math.PI)) * .5 : 0; }); cola.rotation.set(0, Math.sin(s * 11) * .6, -.7);
      camina(duenia, sale > 0 ? [2.2, .1, .5] : [4, .1, 2.2], sale > 0 ? [4, .1, 2.2] : [2.2, .1, .5], sale > 0 ? sale : va); vete.position.set(.3 + .45 * suave(3.4, 4.2, s) - 1.9 * suave(6.6, 7.6, s) + 1.45 * suave(9, 10, s), .1, -1.25);
      const fin = 1 - suave(12.3, 12.9, s); lineas.forEach((m, i) => { m.scale.x = Math.max(.001, suave(3.5 + i * .7, 4.2 + i * .7, s) * fin); }); dia.scale.setScalar(Math.max(.001, (suave(7.5, 8, s) + .25 * Math.sin(suave(7.9, 8.5, s) * Math.PI)) * fin)); } };
  },
  claudio(nuevo, letra) {
    const CIAN = '#4cc4d8', esfera = nuevo(t => t.bola(.5, CIAN, 0, 0, 0, 2.1)), aros = [1.1, 1.9].map((rx, i) => { const m = nuevo(t => t.aro(.78 + i * .16, .03, '#9be6f1', 0, 0, 0, 0, rx, 2)); return m; }), onda = [0, 1, 2].map(() => nuevo(t => t.aro(1, .025, CIAN, 0, 0, 0, 0, 1.5708, 1.8)));
    const tareas = ['Llamar a un cliente', 'Reunión de equipo', 'Entrevista de la tarde'].map((x, i) => { const m = letra(x, 2.1, .26, null, PAPEL); m.position.set(1.52, 2.12 - i * .4, -2.09); return m; }), tildes = [0, 1, 2].map(i => { const m = nuevo(t => t.caja(.24, .24, .04, ORO, 0, -.12, 0, 0, 1.4)); m.position.set(.22, 2.12 - i * .4, -2.07); return m; }), resumen = nuevo(t => { t.caja(.5, .03, .66, PAPEL, 0, 0, 0); for (let i = 0; i < 4; i++) t.caja(.36 - i % 2 * .1, .01, .05, i ? '#8a8577' : ORO, 0, .03, -.2 + i * .13); });
    return { dura: 12, foto: 7, textos: [[0, 'Buen día, estos son sus pendientes'], [5.2, 'Le recuerda cada llamado'], [8, 'Y resume la reunión']], mover(s) {
      const habla = .5 + .5 * Math.sin(s * 9) * Math.sin(s * 2.3); esfera.position.set(-1.1, 1.55 + Math.sin(s * 1.57) * .06, -.9); esfera.scale.setScalar(1 + .07 * habla); aros.forEach((m, i) => { m.position.copy(esfera.position); m.rotation.set(0, s * Math.PI / 6 * (i ? -2 : 2), 0); });
      onda.forEach((m, i) => { const k = (s / 2 + i / 3) % 1; m.position.set(-1.1, .47, -.9); m.scale.set(.6 + k * 1.1, 1, .6 + k * 1.1); m.visible = k < .92; });
      const fin = 1 - suave(11.3, 11.9, s); tareas.forEach((m, i) => { const k = suave(.8 + i * 1.3, 1.5 + i * 1.3, s) * fin; m.material.opacity = k; m.visible = k > .01; }); tildes.forEach((m, i) => m.scale.setScalar(Math.max(.001, suave(5.4 + i * .8, 5.8 + i * .8, s) * fin)));
      const r = suave(8.2, 9.4, s); arco(resumen, [-1.1, 1.5, -.5], [1.15, .77, .55], r, .7); resumen.scale.setScalar(Math.max(.001, r * fin)); } };
  },
  inmobiliaria(nuevo, letra) {
    // sobre la mesa, el plano se levanta y se vuelve maqueta
    const G = new THREE.Group(), muros = nuevo(t => { const m = (w, d, x, z) => t.caja(w, 1, d, PAPEL, x, 0, z); m(1.9, .07, 0, -.65); m(.07, 1.3, -.95, 0); m(.07, 1.3, .95, 0); m(.07, .75, .1, -.3); m(.8, .07, -.5, .08); m(.6, .07, -.62, .65); m(.7, .07, .6, .65); }, G), planta = nuevo(t => t.caja(2.05, .03, 1.45, '#4f7fae', 0, 0, 0).caja(.85, .02, .6, '#c9a57c', -.45, .025, -.3).caja(.75, .02, 1.2, '#8fa98a', .52, .025, 0), G), techo = nuevo(t => t.techo2(2.2, .5, 1.6, LADRILLO, 0, 0, 0), G); G.position.set(1.15, .98, -.7); void planta;
    const cliente = nuevo(gente(OCRE)), llave = nuevo(t => t.aro(.12, .035, ORO, 0, .12, 0, 0, 0, 1.5).caja(.05, .3, .05, ORO, 0, -.28, 0, 0, 1.5).caja(.12, .05, .05, ORO, .07, -.26, 0, 0, 1.5)), firma = nuevo(t => t.caja(.9, .06, .03, AZUL, .45, 0, 0));
    ['Contrato', 'Propietario', 'Inquilino'].forEach((x, i) => letra(x, i ? 1.1 : 1.5, i ? .2 : .28, null, i ? '#5c5850' : OSCURO).position.set(-1.7, [2.2, 1.88, 1.64][i], -2.1)); firma.position.set(-2.15, 1.4, -2.09);
    return { dura: 12, foto: 6, textos: [[0, 'La propiedad, con su plano'], [2.6, 'El plano se recorre en 3D'], [6.6, 'El contrato, en orden'], [9, 'Y las llaves, entregadas']], mover(s) {
      const fin = 1 - suave(11.2, 11.9, s), sube = suave(2.5, 4, s) * fin; muros.scale.y = .02 + .55 * sube; const t2 = suave(5.2, 6.3, s) * fin; techo.position.y = .58 + (1 - t2) * 1.1; techo.scale.setScalar(Math.max(.001, t2)); G.rotation.y = .5 * Math.sin(suave(3.6, 10.5, s) * Math.PI * 2) * fin;
      firma.scale.x = Math.max(.001, suave(7, 8, s) * fin); const va = suave(.2, 2.2, s), se = suave(10.1, 11.7, s), P = [-.75, .1, 1.45], Q = [3.8, .1, 2.6]; camina(cliente, se > 0 ? P : Q, se > 0 ? Q : P, se > 0 ? se : va);
      const k = suave(8.9, 9.8, s); if (k < 1) arco(llave, [-1.7, 1.15, .4], [P[0], 1.85, P[2]], k, .4); else llave.position.set(cliente.position.x, 1.85, cliente.position.z); llave.scale.setScalar(Math.max(.001, suave(8.7, 9.1, s) * fin * 1.5)); llave.rotation.y = s * 2; } };
  },
  tablon(nuevo, letra) {
    const J = [[-1.7, .1], [-.9, -.8], [-.6, .8], [1.7, 0], [.9, .7], [.5, -.7]], jug = J.map((_, i) => { const m = nuevo(gente(i < 3 ? LADRILLO : '#5f8fb5')); m.scale.setScalar(.62); return m; }), pelota = nuevo(t => t.bola(.13, PAPEL, 0, 0, 0, 1.2)), tabla = new THREE.Group(); nuevo(t => t.caja(3.1, 1.55, .12, OSCURO, 0, 0, 0).caja(.1, 1.6, .1, GRAFITO, -1.2, -1.6, 0).caja(.1, 1.6, .1, GRAFITO, 1.2, -1.6, 0), tabla); letra('Tabla', 1.2, .26, null, ORO, tabla).position.set(0, 1.35, .07); tabla.position.set(0, 3.1, -3.3);
    const filas = [ORO, '#5f8fb5', LADRILLO].map((c, i) => nuevo(t => t.caja(.24, .24, .04, c, -1.2, -.12, 0, 0, i ? 1.1 : 1.3).caja(1.5 - i * .25, .14, .04, PAPEL, -.9 + (1.5 - i * .25) / 2, -.07, 0, 0, 1.1), tabla));
    return { dura: 11, foto: 7.6, textos: [[0, 'Se juega la fecha'], [3.6, '¡Gol!'], [5.4, 'La tabla se mueve sola'], [8, 'Y su prode suma puntos']], mover(s) {
      const pases = [[-1.7, .1], [-.6, .8], [-.9, -.8], [.3, .1], [2.32, .2], [2.32, .2]], T = [0, .9, 1.8, 2.7, 3.5, 11]; let i = 0; while (i < 4 && s > T[i + 1]) i++; const k = suave(T[i], T[i + 1], s); arco(pelota, [pases[i][0], .25, pases[i][1]], [pases[i + 1][0], .25, pases[i + 1][1]], k, i === 3 ? .5 : i > 3 ? 0 : .15);
      const gol = s > 3.5 && s < 6.2 ? 1 : 0; jug.forEach((m, n) => { const [x, z] = J[n]; m.position.set(x + Math.sin(s * 2 * Math.PI / 5.5 + n) * .28, .1 + (gol && n < 3 ? Math.abs(Math.sin(s * 8 + n)) * .4 : Math.abs(Math.sin(s * 9 + n)) * .05), z + Math.cos(s * 2 * Math.PI / 5.5 + n * 2) * .2); });
      const c = suave(5.6, 6.6, s) * (1 - suave(10.3, 10.9, s)), Y = [1, .67, .34]; filas[0].position.set(0, mezcla(Y[1], Y[0], c), .08 + Math.sin(c * Math.PI) * .15); filas[1].position.set(0, mezcla(Y[0], Y[1], c), .08); filas[2].position.set(0, Y[2], .08); } };
  },
  ganancias(nuevo, letra) {
    const B = [['Costo', .82, '#6b7078', PAPEL], ['Gastos', .56, AZUL, PAPEL], ['Ganancia', .62, ORO, OSCURO]].map(([n, h, c, tinta], i) => { const g = new THREE.Group(); nuevo(t => t.caja(1.6, h - .03, 1.1, c, 0, 0, 0, 0, i === 2 ? 1.12 : 0), g); const l = letra(n, 1.35, .32, null, tinta, g); l.position.set(0, h / 2, .57); return { g, h }; });
    const precio = new THREE.Group(); nuevo(t => t.caja(1.96, .46, .08, PAPEL, 0, 0, 0).caja(.05, .3, .05, GRAFITO, 0, -.3, 0), precio); letra('Precio de venta', 1.84, .36, null, OSCURO, precio).position.set(0, .23, .06); const prod = nuevo(t => t.caja(.4, .46, .3, LADRILLO, 0, 0, 0).caja(.42, .14, .32, PAPEL, 0, .15, 0)), cliente = nuevo(gente(AZUL));
    return { dura: 12, foto: 8, textos: [[0, 'Lo que le cuesta el producto'], [2.4, 'Los gastos del local'], [4.6, 'Lo que quiere ganar'], [6.8, 'Así sale su precio de venta']], mover(s) {
      const fin = suave(11.4, 11.95, s); let y = .24; B.forEach((b, i) => { const k = suave(.4 + i * 2.2, 1.2 + i * 2.2, s); b.g.visible = k > .01; b.g.position.set(1.7, y + (1 - k) * (1 - k) * 2.6, -.9); b.g.scale.setScalar(Math.max(.001, 1 - fin)); y += b.h * (1 - fin); });
      const p = suave(6.8, 7.4, s) * (1 - fin); precio.position.set(1.7, 2.55, -.9); precio.scale.setScalar(Math.max(.001, p + .15 * Math.sin(p * Math.PI)));
      const va = suave(6.6, 8.4, s), se = suave(9.4, 11.4, s), P = [-.55, .1, 1.55], Q = [3.6, .1, 2.5]; camina(cliente, se > 0 ? P : Q, se > 0 ? Q : P, se > 0 ? se : va); const lleva = suave(8.5, 9.2, s); prod.scale.setScalar(Math.max(.001, 1 - suave(11, 11.4, s))); if (lleva < 1) arco(prod, [-.7, 1.03, .5], [P[0] + .3, .75, P[2] + .1], lleva, .35); else prod.position.set(cliente.position.x + .3, .75, cliente.position.z + .1); } };
  }
};

// ---------- cada proyecto: [barrio x, z, armar(cáscara, interior)] ----------
const EDIFICIOS = {
  // Centros de gestión
  hub: [-36, -9, (t, a) => {
    [[-2.1, 9.5], [-.7, 7.4], [.7, 5.4], [2.1, 3.8]].forEach(([x, h], i) => { t.torre(1.3, h, 4, [AZUL, '#58748d', '#7c93a5', ORO][i], x, 0, 0, { cols: 2 }); t.caja(1.36, .14, 4.06, PAPEL, x, h, 0); });
    a.sala(6.2, 4.6, '#c3ccd1', MADERA, 2.9); a.caja(5.1, 2.25, .1, OSCURO, .35, .5, -2.18); for (let c = 0; c < 4; c++) { a.caja(1.14, 1.98, .04, '#32363d', -1.5 + c * 1.22, .58, -2.12); for (let k = 1; k <= [3, 2, 2, 1][c]; k++) a.caja(.96, .27, .05, PAPEL, -1.5 + c * 1.22, 1.96 - k * .36, -2.08); }
    a.mesa(1.7, .8, -1.5, .7).monitor(-1.75, .75, .6, .35).silla(-1.5, -.1, 0).mesa(1.7, .8, 1.5, .9).monitor(1.7, .75, .8, -.2).silla(1.5, .1, 0).persona(1.5, .1, AZUL, .1); a.tubo(.2, .16, .4, PAPEL, 2.7, .1, -1.6).bola(.38, VERDE, 2.7, .85, -1.6); a.caja(.05, 1.3, 2.2, PAPEL, -2.97, .9, .2); for (let i = 0; i < 3; i++) a.caja(.06, .3 + i * .17, .34, AZUL, -2.93, 1, .95 - i * .5); }, 'hub'],
  claudio: [-27, -9, (t, a) => {
    t.tubo(2.5, 2.7, 3.4, '#6b7680', 0, 0, 0, 40); for (let i = 0; i < 14; i++) { const g = i / 14 * 6.283; t.caja(.62, 1.9, .06, VIDRIO, Math.sin(g) * 2.62, .8, Math.cos(g) * 2.62, g, .1 + azar() * .8); }
    t.tubo(2.9, 2.9, .22, PAPEL, 0, 3.4, 0, 40); t.bola(1.55, '#4cc4d8', 0, 5.3, 0, 1.75); t.aro(2.3, .06, '#9be6f1', 0, 5.3, 0, .3, 1.2, 1.6); t.aro(2.7, .06, '#9be6f1', 0, 5.3, 0, -.6, 1.9, 1.6);
    a.sala(6.2, 4.6, '#566874', '#4b5560', 2.9); a.tubo(.75, .9, .35, OSCURO, -1.1, .1, -.9, 32); a.mesa(1.8, .85, 1.5, .5).silla(1.5, -.35, 0).persona(1.5, -.35, PAPEL, .1).monitor(2, .75, .4, -.3);
    a.caja(2.9, 1.7, .08, OSCURO, 1.3, .95, -2.18).caja(2.74, 1.54, .03, '#1d2a33', 1.3, 1.03, -2.13); for (let i = 0; i < 3; i++) a.caja(.24, .24, .03, '#3c5563', .22, 2 - i * .4, -2.1); a.tubo(.2, .16, .4, PAPEL, -2.6, .1, 1.5).bola(.38, VERDE, -2.6, .85, 1.5); }, 'claudio'],
  redes: [-18, -9, (t, a) => {
    t.torre(3.8, 6.6, 3.6, ROSA, 0, 0, 0); for (const [w, x, y, c] of [[2.6, -.3, 4.3, '#d9777f'], [1.7, .8, 2.7, '#5f8fb5'], [1.9, -.7, 1.1, '#e0b04c']]) { t.caja(w, 1.25, .16, OSCURO, x, y, 1.95); t.caja(w - .16, 1.09, .05, c, x, y + .08, 2.05, 0, 1.5); t.caja(w * .55, .12, .04, PAPEL, x, y + .55, 2.09, 0, 1.5); }
    t.caja(.12, 3, .12, GRAFITO, 0, 6.6, 0); for (let i = 1; i < 4; i++) t.aro(.35 * i, .05, ORO, 0, 8.6, 0, 0, 0, 1.4, 1.2); t.bola(.18, ORO, 0, 9.6, 0, 1.9);
    a.sala(3.6, 3.4, '#e3c6ba'); a.caja(2.4, 1.5, .05, PAPEL, .3, .6, -1.55); for (let i = 0; i < 15; i++) a.caja(.38, .32, .04, [CREMA, '#d9777f', '#5f8fb5', '#e0b04c'][(i * 5) % 4], -.6 + i % 5 * .45, .75 + Math.floor(i / 5) * .43, -1.51);
    a.mesa(1.5, .6, .4, .3).monitor(.4, .75, .2).persona(.4, -.4); }],
  simulador: [-9, -9, (t, a) => {
    [1.8, 3, 4.6, 6.6, 9].forEach((h, i) => t.torre(.92, h, 3.4, i === 4 ? ORO : ['#7a6552', '#8c7159', '#a07f60', '#b48d66'][i], -2 + i, 0, 0, { cols: 1, marco: .6 }));
    for (let i = 0; i < 4; i++) { const h = [1.8, 3, 4.6, 6.6, 9], dy = h[i + 1] - h[i]; t.caja(Math.hypot(1, dy), .1, .1, PAPEL, -1.5 + i, (h[i] + h[i + 1]) / 2 + .8, 1.3, 0, 1.3, 0, Math.atan2(dy, 1)); }
    a.sala(4.8, 3.2, '#e0d2b8'); a.caja(3, 1.5, .05, OSCURO, .3, .6, -1.45); for (let i = 0; i < 6; i++) a.caja(.3, .25 + i * .2, .05, i > 4 ? ORO : BRONCE, -.8 + i * .45, .7, -1.4, 0, 1.4); a.mesa(1.6, .8, .2, .5).persona(-.4, -.2).persona(.9, 1.2, OCRE).persona(-.1, 1.35, ROSA); }],
  profesional: [-31.5, -18, (t, a) => {
    t.caja(5.8, .3, 5, PAPEL, 0, 0, .1); t.torre(5, 4.2, 3.8, CREMA, 0, .3, -.3, { cols: 5 }); for (let i = 0; i < 6; i++) t.tubo(.2, .24, 3.7, PAPEL, -2.3 + i * .92, .3, 2.05, 14);
    t.caja(5.5, .4, 5, PAPEL, 0, 4.1, .05); t.techo2(5.7, 1.5, 5, '#d8cbb0', 0, 4.5, .05); t.disco(.42, .1, ORO, 0, 5.05, 2.6);
    a.sala(4.6, 3.6, CREMA, MADERA); a.estante(3.4, .4, .5, -1.55); a.mesa(2.2, .9, .3, .4).persona(.3, -.3).persona(-.3, 1.3, AZUL).persona(.9, 1.3, OCRE); a.caja(.4, .06, .5, PAPEL, .1, .75, .4); }],
  bienestar: [-22.5, -18, (t, a) => {
    t.torre(5, 3.6, 4, PETROLEO, 0, 0, 0, { cols: 5, filas: 2, marco: .8 }); t.caja(5.3, .25, 4.3, PAPEL, 0, 3.6, 0); t.pieza(new THREE.CylinderGeometry(.16, .16, 3.4, 12), PAPEL, 0, 5, 0, 0, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) for (const [d, r] of [[1.15, 1], [1.5, .75]]) t.pieza(new THREE.CylinderGeometry(r, r, .3, 28), r > .9 ? OSCURO : ORO, s * d, 5, 0, 0, 0, 0, Math.PI / 2);
    a.sala(4.6, 3.7, '#a9c0bb', '#5b5f63'); a.caja(3.4, 1.4, .04, '#b8cdd0', .3, .6, -1.7, 0, 1.15); a.caja(.7, .2, 1.6, OSCURO, -1, .1, .3).caja(.06, 1.1, .06, GRAFITO, -1.3, .2, -.4).caja(.7, .3, .06, ORO, -1, 1.2, -.45); a.persona(-1, .4, OCRE, .2); a.caja(.5, .4, 1.4, LADRILLO, .8, .1, .5); a.persona(1.7, .3).persona(.4, -.9, ROSA); }],
  veterinaria: [-13.5, -18, (t, a) => {
    t.torre(5.2, 2.7, 4, '#8fa98a', 0, 0, 0, { cols: 4, filas: 1, marco: .7 }); t.caja(5.5, .22, 4.4, PAPEL, 0, 2.7, 0);
    t.disco(.8, .3, PAPEL, 0, 4, .6); for (const [x, y] of [[-1, 4.7], [-.36, 5.25], [.36, 5.25], [1, 4.7]]) t.disco(.32, .3, PAPEL, x, y, .6); t.caja(.14, .5, .14, GRAFITO, 0, 2.8, .6);
    a.sala(6.2, 4.6, '#d3dfcc', '#b9ae98', 2.9); a.caja(1.9, .78, .85, PETROLEO, .3, .1, -.3).caja(2.05, .08, 1, PAPEL, .3, .88, -.3); a.caja(2.7, 1.75, .08, OSCURO, 1.3, .95, -2.18).caja(2.54, 1.59, .03, PAPEL, 1.3, 1.03, -2.13).caja(.7, .7, .03, '#8fa98a', .5, 1.75, -2.1); a.disco(.13, .04, PAPEL, .5, 2, -2.08); for (const [x, y] of [[-.17, 2.16], [-.06, 2.25], [.06, 2.25], [.17, 2.16]]) a.disco(.05, .04, PAPEL, .5 + x, y, -2.08);
    a.caja(1.75, 1.5, .06, PAPEL, -1.55, 1.05, -2.18).caja(1.75, .24, .03, LADRILLO, -1.55, 2.31, -2.14); for (let i = 0; i < 15; i++) a.caja(.27, .27, .02, '#ddd5c2', -2.19 + i % 5 * .32, 1.96 - Math.floor(i / 5) * .34, -2.13); a.caja(.45, .9, 2, PAPEL, -2.7, .1, -.6); for (let i = 0; i < 6; i++) a.tubo(.09, .09, .26, [LADRILLO, AZUL, ORO][i % 3], -2.65, 1, -1.4 + i * .3, 12); a.silla(2.5, 1.1, -1.57).tubo(.17, .13, .16, AZUL, 2.6, .1, 0); }, 'veterinaria'],
  inmobiliaria: [-31.5, -27, (t, a) => {
    t.torre(3.6, 2.6, 3.6, PAPEL, -.7, 0, 0, { cols: 3, filas: 1 }); t.techo2(4.2, 1.7, 4, LADRILLO, -.7, 2.6, 0); t.torre(2, 3.8, 2.8, OCRE, 1.7, 0, .2, { cols: 2 }); t.techo2(2.5, 1.2, 3.2, '#7d4632', 1.7, 3.8, .2); t.caja(.4, 1.2, .4, '#7d4632', -1.7, 3.4, -.6);
    t.caja(.09, 1.7, .09, MADERA, -2.9, 0, 2.3).caja(1.1, .7, .07, ORO, -2.45, 1, 2.3);
    a.sala(6.2, 4.6, '#f0e3cf', MADERA, 2.9); a.caja(2.3, .8, 1.7, PETROLEO, 1.15, .1, -.7).caja(2.5, .08, 1.9, PAPEL, 1.15, .9, -.7); a.caja(2.1, 1.35, .08, OSCURO, -1.7, 1.15, -2.18).caja(1.96, 1.21, .03, PAPEL, -1.7, 1.22, -2.13);
    a.mesa(1.5, .8, -1.7, .4).silla(-1.7, -.4, 0).persona(-1.7, -.4, PAPEL, .1); a.caja(.05, 1.1, 1.5, PAPEL, -2.97, 1.1, .2); for (let i = 0; i < 6; i++) a.caja(.05, .36, .4, [OCRE, AZUL, VERDE, LADRILLO, '#8fa98a', ROSA][i], -2.94, 1.2 + Math.floor(i / 3) * .48, .68 - i % 3 * .48); a.tubo(.2, .16, .4, PAPEL, 2.7, .1, 1.7).bola(.38, VERDE, 2.7, .85, 1.7); }, 'inmobiliaria'],
  padrinos: [-22.5, -27, obra(3, ROSA, -.4)], gestoria: [-13.5, -27, obra(2, AZUL, -.7)],
  // Herramientas
  ganancias: [-27, 9, (t, a) => {
    t.torre(5, 2.7, 3.8, OCRE, 0, 0, 0, { cols: 4, filas: 1, marco: .74 }); t.toldo(5.2, 0, 2.05, 1.9, LADRILLO); t.caja(5.2, .3, 4, PAPEL, 0, 2.7, 0); for (const [x, n] of [[-1.2, 3], [0, 5], [1.2, 8]]) for (let i = 0; i < n; i++) t.tubo(.52, .52, .2, i % 2 ? ORO : '#e3c25a', x, 3 + i * .23, 0, 26);
    a.sala(6.2, 4.6, '#ecd8b2', MADERA, 2.9); a.estante(3.3, -1.1, .55, -2.0, 4); a.caja(2.7, .85, .75, '#7a5a3c', -1.15, .1, .5).caja(2.86, .08, .9, PAPEL, -1.15, .95, .5).caja(.42, .34, .36, GRAFITO, -2.1, 1.03, .45).caja(.34, .2, .03, '#e8c98a', -2.1, 1.16, .64, 0, 1.6); a.persona(-1.3, -.35, PAPEL, .1); a.caja(1.9, .14, 1.4, GRAFITO, 1.7, .1, -.9); for (let i = 0; i < 3; i++) a.caja(.6, .34, .45, [OCRE, VERDE, LADRILLO][i], -2.5 + i * .02, .1 + i * .34, 1.7); a.caja(.7, .4, .5, MADERA, 2.5, .1, 1.5); for (let i = 0; i < 5; i++) a.bola(.13, i % 2 ? LADRILLO : OCRE, 2.28 + i * .11, .55, 1.4 + i % 2 * .2); }, 'ganancias'],
  servicios: [-18, 9, (t, a) => {
    t.torre(5.2, 2.6, 4, LADRILLO, 0, 0, 0, { cols: 4, filas: 1 }); for (let i = 0; i < 3; i++) { t.prisma([[-.86, 0], [.86, 0], [.86, 1.3]], 4, '#8b4d33', -1.73 + i * 1.73, 2.6, 0); t.caja(.05, .95, 3.6, VIDRIO, -.86 + i * 1.73, 2.72, 0, 0, .25); } t.tubo(.24, .32, 3.4, GRAFITO, -2.1, 2.4, -1.4, 14);
    a.sala(4.8, 3.6, '#d9b8a3', '#7a7670'); a.caja(3, 1.2, .05, MADERA, .3, .8, -1.65); for (let i = 0; i < 6; i++) a.caja(.08, .6, .05, i % 2 ? GRAFITO : ORO, -.9 + i * .48, 1.1, -1.6, 0, 0, 0, (i - 3) * .12).caja(.24, .14, .06, GRAFITO, -.9 + i * .48 - (i - 3) * .06, 1.65, -1.6);
    a.mesa(2.2, .9, .3, .3).tubo(.34, .34, .22, PAPEL, .8, .75, .3).tubo(.22, .22, .18, ROSA, .8, .97, .3).caja(.5, .24, .3, GRAFITO, -.3, .75, .3); a.persona(.2, -.5).persona(1.8, .9, OCRE); }],
  vector: [-9, 9, (t, a) => {
    t.tubo(1.6, 1.9, 2.4, GRAFITO, 0, 0, 0, 4); t.caja(3, .24, 3, ORO, 0, 2.4, 0, .785); t.pieza(new THREE.CylinderGeometry(.06, 1.5, 4.4, 4), PAPEL, 0, 4.8, 0); t.bola(.24, OSCURO, 0, 4.2, 1.05); t.caja(.06, 2.4, .06, OSCURO, 0, 4.3, .72, 0, 0, -.33);
    a.sala(2.6, 2.6, CREMA); a.mesa(1.5, .8, .2, .2).monitor(.2, .75, .1); a.caja(1.4, 1, .05, PAPEL, .2, .9, -1.17).aro(.32, .03, OSCURO, .2, 1.4, -1.12); for (const g of [0, 1.57, 3.14, 4.71]) a.caja(.1, .1, .05, ORO, .2 + Math.cos(g) * .32, 1.35 + Math.sin(g) * .32, -1.1); a.persona(.2, -.5); }],
  escaner: [-27, 18, null],
  ruta: [-18, 18, (t, a) => {
    t.torre(4.8, 2.4, 3.6, AZUL, 0, 0, 0, { cols: 5, filas: 1, marco: .78 }); t.caja(5.1, .22, 3.9, PAPEL, 0, 2.4, 0); t.pieza(new THREE.ConeGeometry(.95, 2.2, 28), LADRILLO, 0, 3.75, 0, 0, 0, Math.PI); t.bola(1.12, LADRILLO, 0, 5.2, 0); t.bola(.45, PAPEL, 0, 5.3, .82); t.aro(1.5, .07, PAPEL, 0, 2.72, 0, 0, 1.5708, 1.3);
    a.sala(4.4, 3.2, '#c3cfd8'); a.caja(3, 1.5, .05, '#7f9a82', .3, .6, -1.45); a.caja(2.6, .07, .06, ORO, .2, 1.3, -1.41, 0, 1.4, 0, .4).caja(1, .07, .06, ORO, -.4, 1.1, -1.41, 0, 1.4, 0, -.8).bola(.12, LADRILLO, 1.2, 1.85, -1.35); a.caja(1.5, .45, .75, PAPEL, .3, .3, .5).caja(.85, .4, .68, VIDRIO, .25, .75, .5); for (const x of [-.2, .8]) a.disco(.2, .8, OSCURO, x, .3, .5); a.persona(-1.3, .6); }],
  ensayo: [-9, 18, (t, a) => {
    t.torre(4.8, 2.6, 4, '#6e4350', 0, 0, 0, { cols: 4, filas: 1 }); t.pieza(new THREE.CylinderGeometry(2, 2, 4, 32, 1, false, -Math.PI / 2, Math.PI), '#874f5f', 0, 2.6, 0, 0, 0, -Math.PI / 2, 0); [.9, 1.5, 2.3, 1.7, 2.6, 1.3, .8].forEach((h, i) => t.caja(.34, h * .55, .1, ORO, -1.38 + i * .46, 2.75, 2.06, 0, 1.45));
    a.sala(4.4, 3.6, '#a3808a', MADERA); a.caja(2.8, .25, 1.4, '#5b3641', .2, .1, -.9); for (const x of [-.7, .2, 1.1]) a.persona(x, -.8, [PAPEL, ROSA, OCRE][Math.round(x + .7)], .35).caja(.03, 1.1, .03, OSCURO, x, .35, -.4).bola(.07, OSCURO, x, 1.5, -.4); for (const x of [-1.7, 1.9]) a.caja(.5, 1.2, .4, OSCURO, x, .1, .6); a.silla(.2, 1.1, Math.PI); }],
  bici: [-27, 27, (t, a) => {
    t.torre(5, 2.1, 3.4, '#7f9b78', 0, 0, -.3, { cols: 4, filas: 1, marco: .74 }); t.caja(5.2, .2, 3.6, PAPEL, 0, 2.1, -.3); for (const x of [-1.35, 1.35]) { t.aro(1.1, .1, OSCURO, x, 3.5, 0); for (let i = 0; i < 6; i++) t.caja(.03, 2.1, .03, GRAFITO, x, 2.45, 0, 0, 0, 0, i * Math.PI / 6); }
    const b = (x1, y1, x2, y2) => t.caja(Math.hypot(x2 - x1, y2 - y1), .13, .13, ORO, (x1 + x2) / 2, (y1 + y2) / 2 - .06, 0, 0, 0, 0, Math.atan2(y2 - y1, x2 - x1)); b(-1.35, 3.5, -.1, 3.4); b(-1.35, 3.5, -.6, 4.7); b(-.1, 3.4, -.6, 4.7); b(-.6, 4.7, .9, 4.8); b(-.1, 3.4, .9, 4.8); b(.9, 5.2, 1.35, 3.5); t.caja(.6, .1, .24, OSCURO, -.68, 4.85, 0); t.caja(.5, .1, .5, OSCURO, 1, 5.2, 0);
    a.sala(4.6, 3, '#dbe4d2'); a.caja(2.6, 1.3, .05, '#8fae86', .3, .7, -1.35).caja(2.2, .08, .06, PAPEL, .3, 1.3, -1.31, 0, 1.4, 0, .25); a.aro(.32, .04, OSCURO, -.6, .45, .5).aro(.32, .04, OSCURO, .3, .45, .5).caja(.9, .06, .06, ORO, -.15, .75, .5); a.persona(1.2, .4).persona(-1.3, .1, OCRE); }],
  'agenda-excel': [-18, 27, obra(2, '#7f9b78', -.6)], correo: [-9, 27, obra(3, LADRILLO, -.4)],
  // Aplicaciones
  cinta: [9, 9, (t, a) => {
    t.pieza(new THREE.CylinderGeometry(2, 2, 2, 44), ORO, 0, 2, 0, 0, 0, Math.PI / 2); t.disco(1.3, 2.1, OSCURO, 0, 2, 0); t.disco(.5, 2.2, PAPEL, 0, 2, 0); t.caja(3.6, 1.2, 1.9, ORO, .2, 0, 0); a.sala(3.2, 1.7, '#efe0b0', PISO, 1); a.persona(.2, .1);
    a.caja(6.4, .05, .95, '#f0d36a', 4.2, .06, 1.8, 0); for (let i = 0; i < 14; i++) a.caja(.05, .03, i % 5 ? .35 : .7, OSCURO, 1.3 + i * .45, .1, 1.65); }],
  tablon: [18, 9, (t, a) => {
    const el = (rx, rz, h, y, c, g) => { const s = new THREE.Shape(); s.absellipse(0, 0, rx, rz, 0, Math.PI * 2); const o = new THREE.Path(); o.absellipse(0, 0, rx - g, rz - g, 0, Math.PI * 2); s.holes.push(o); a.pieza(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 36 }), c, 0, y + h, 0, 0, 0, Math.PI / 2); };
    a.caja(5, .08, 3.1, '#6f9a58', 0, 0, 0); for (let i = 0; i < 5; i++) a.caja(.5, .02, 3, '#82ad68', -2 + i, .08, 0); a.caja(.05, .03, 3, PAPEL, 0, .09, 0).aro(.45, .025, PAPEL, 0, .11, 0, 0, 1.5708); for (const x of [-2.25, 2.25]) a.caja(.06, .5, 1, PAPEL, x, .08, 0);
    el(3.6, 2.9, .7, 0, PAPEL, .5); el(3.95, 3.25, 1.3, 0, '#9fc0d8', .45); el(4.2, 3.5, 1.9, 0, PAPEL, .3); for (let i = 0; i < 40; i++) { const g = i / 40 * 6.283, r = i % 2; a.persona(Math.cos(g) * (3.45 + r * .28), Math.sin(g) * (2.75 + r * .28), [PAPEL, '#5f8fb5', LADRILLO, OCRE][(i * 7) % 4], r ? .55 : .1); }
    for (const [x, z] of [[-3.6, -2.8], [3.6, -2.8], [-3.6, 2.8], [3.6, 2.8]]) t.caja(.12, 4, .12, GRAFITO, x, 0, z).caja(.9, .5, .14, PAPEL, x, 3.9, z, x * z > 0 ? .7 : -.7, 1.7); }, 'tablon'],
  vital: [27, 9, (t, a) => {
    t.torre(4, 2.3, 3.2, PAPEL, 0, 0, 0, { cols: 4, filas: 1, marco: .8 }); t.caja(4.4, .2, 3.6, PETROLEO, 0, 2.3, 0); t.pieza(corazon(1.05), '#cf5f52', 0, 4, -.2);
    a.aro(3, .22, LADRILLO, 0, -.1, 0, 0, 1.5708); a.sala(3.6, 2.8, '#cfe0da'); a.persona(-.7, .3).persona(.2, .5, OCRE).persona(1, .2, ROSA); a.caja(.6, .1, 1.2, PETROLEO, -.7, .1, .4).caja(1.6, .8, .05, PETROLEO, .3, 1, -1.28).caja(.3, .5, .06, '#8fd3b8', 0, 1.1, -1.25, 0, 1.4).caja(.3, .3, .06, '#8fd3b8', .5, 1.1, -1.25, 0, 1.4); }],
  galeria: [9, 18, (t, a) => {
    t.caja(4.6, 4.8, 3.4, '#5d6672', 0, 0, 0); const T = ['#c98d5a', '#7f9fb5', '#8fa98a', ORO, '#d9777f', '#a3808a', PAPEL]; for (const [x, y, w, h, c] of [[-1.4, 2.7, 1.5, 1.7, 0], [.35, 3.1, 1.6, 1.3, 1], [1.7, 2.9, .8, 1.5, 2], [-1.55, .9, 1.2, 1.5, 3], [.1, 1.1, 1.7, 1.6, 4], [1.65, .8, .9, 1.8, 5]]) t.caja(w, h, .12, PAPEL, x, y, 1.72).caja(w - .22, h - .22, .06, T[c], x, y + .11, 1.79, 0, 1.18); t.caja(1.5, .9, 1, OSCURO, .6, 4.8, 0).disco(.5, .7, GRAFITO, .6, 5.25, .6).disco(.32, .1, '#7fb4c9', .6, 5.25, .97, 0, 1.4);
    a.sala(4.2, 3, PAPEL, MADERA); for (let i = 0; i < 4; i++) a.caja(.72, .9, .05, OSCURO, -1.3 + i * .92, .85, -1.36).caja(.6, .78, .04, T[i], -1.3 + i * .92, .91, -1.32, 0, 1.15); a.persona(-.5, .3, OCRE).persona(1, .1); a.caja(1.2, .35, .4, MADERA, .2, .1, .9); }],
  arriba: [18, 18, (t, a) => {
    t.torre(2.4, 3.6, 2.4, '#b8543f', 0, 0, 0, { cols: 2 }); t.disco(1.75, 1.3, '#c9604a', 0, 5, 0); t.disco(1.45, 1.4, PAPEL, 0, 5, 0, 0, 1.15); t.caja(.1, 1, .06, OSCURO, 0, 5, .74).caja(.75, .1, .06, OSCURO, .34, 4.95, .74); for (let i = 0; i < 12; i++) t.caja(.08, .2, .05, OSCURO, Math.sin(i * .5236) * 1.2, 4.9 + Math.cos(i * .5236) * 1.2, .72, 0, 0, 0, -i * .5236);
    for (const s of [-1, 1]) t.pieza(new THREE.SphereGeometry(.62, 18, 10, 0, 6.2832, 0, 1.5708), ORO, s * 1.15, 6.5, 0, 0, 0, 0, -s * .6); t.caja(.5, .22, .22, OSCURO, 0, 6.85, 0);
    a.sala(2.2, 2.2, '#efcdbf', MADERA); a.caja(1.2, .4, 1.5, PAPEL, .2, .1, -.1).caja(1.1, .12, .9, AZUL, .2, .5, .2).caja(.7, .16, .3, CREMA, .2, .5, -.6); a.persona(-.65, .6, OCRE); }],
  planos: [27, 18, obra(2, '#4f7fae', -.5)], calendario: [9, 27, (t, a) => {
    t.torre(5, 2.4, 3.4, PETROLEO, 0, 0, 0, { cols: 5, filas: 1, marco: .74 }); t.caja(5.3, .22, 3.7, PAPEL, 0, 2.4, 0);
    // el almanaque gigante de la terraza
    t.caja(4.6, 4.3, .5, PAPEL, 0, 2.7, 0).caja(4.6, .95, .56, LADRILLO, 0, 6.05, 0); for (let i = 0; i < 6; i++) t.aro(.24, .05, GRAFITO, -1.75 + i * .7, 7, 0, Math.PI / 2); t.caja(2, .2, .04, PAPEL, 0, 6.42, .29);
    for (let i = 0; i < 28; i++) t.caja(.48, .56, .05, i === 16 ? ORO : i % 7 > 4 ? '#d9cbb0' : CREMA, -1.83 + i % 7 * .61, 5.28 - Math.floor(i / 7) * .74, .27, 0, i === 16 ? 1.5 : 0);
    a.sala(4.6, 3, '#c9dad5', MADERA); a.caja(2.5, 1.5, .05, PAPEL, .4, .65, -1.35).caja(2.5, .26, .04, LADRILLO, .4, 1.9, -1.32); for (let i = 0; i < 21; i++) a.caja(.27, .3, .03, i === 9 ? ORO : [CREMA, '#8fb3a8', CREMA, CREMA, '#d9a08a'][i * 3 % 5], -.62 + i % 7 * .34, 1.48 - Math.floor(i / 7) * .37, -1.31, 0, i === 9 ? 1.5 : 0);
    a.mesa(1.5, .7, .6, .4).monitor(.8, .75, .3, -.2).persona(.5, -.35).persona(-1.3, .6, OCRE); }],
  launcher: [18, 27, (t, a) => {
    t.caja(4.4, .5, 3.4, GRAFITO, 0, 0, 0).caja(4.5, .1, 3.5, ORO, 0, .5, 0);
    // un teléfono del tamaño de un edificio: pantalla limpia, reloj, clima y el índice de letras
    t.caja(3.9, 7.2, .9, OSCURO, 0, .6, 0); for (const x of [-1.93, 1.93]) t.caja(.1, 7.2, .96, ORO, x, .6, 0); for (const y of [.6, 7.7]) t.caja(3.9, .1, .96, ORO, 0, y, 0); t.caja(3.56, 6.7, .04, '#101114', 0, .86, .46);
    t.caja(.9, .09, .05, GRAFITO, 0, 7.36, .49); const g = '#e3c25a', H = (x, y) => t.caja(.36, .08, .05, g, x, y, .5, 0, 1.6), P = (x, y) => t.caja(.08, .36, .05, g, x, y, .5, 0, 1.6); for (const [x, d] of [[-1.05, 1], [-.52, 0], [.2, 1], [.73, 0]]) { P(x + .16, 5.62); P(x + .16, 6); if (!d) { P(x - .16, 5.62); P(x - .16, 6); H(x, 5.58); H(x, 6.32); } } for (const y of [5.82, 6.08]) t.caja(.09, .09, .05, g, -.1, y, .5, 0, 1.6);
    t.disco(.42, .06, ORO, -.85, 4.55, .5, 0, 1.6); for (let i = 0; i < 8; i++) t.caja(.07, .2, .04, ORO, -.85 + Math.sin(i * .785) * .62, 4.45 + Math.cos(i * .785) * .62, .5, 0, 1.5, 0, -i * .785); t.caja(1, .14, .04, PAPEL, .55, 4.6, .5, 0, 1.2).caja(.7, .1, .04, '#8d8a82', .4, 4.35, .5, 0, 1.1);
    for (let i = 0; i < 14; i++) t.caja(.13, .13, .05, i === 5 ? ORO : '#8d8a82', 1.52, 1.5 + i * .38, .5, 0, i === 5 ? 1.8 : 1.1); for (let i = 0; i < 3; i++) t.caja(.5, .5, .05, [ORO, '#8d8a82', ORO][i], -1.1 + i * .75, 1.25, .5, 0, 1.15);
    a.sala(4, 3, '#3a3d44', '#2c2e33'); a.caja(2.2, 1.3, .05, '#101114', .3, .7, -1.35); for (let i = 0; i < 4; i++) a.caja(.32, .32, .04, i % 2 ? '#8d8a82' : ORO, -.4 + i * .46, 1.15, -1.31, 0, 1.4); a.mesa(1.3, .7, .3, .3).caja(.22, .04, .4, OSCURO, .2, .76, .3).caja(.18, .02, .34, ORO, .2, .8, .3, 0, 1.6); a.persona(.3, -.4).persona(-1.2, .5, OCRE); }]
};
EDIFICIOS.escaner[2] = (t, a) => {
  t.torre(4.2, 5.4, 2, '#dcd3bf', 0, 0, 0, { cols: 1, filas: 6, marco: .74, vidrio: '#7d7768' }); t.prisma([[0, 0], [1.1, 0], [0, 1.1]], 2.06, '#cfc4ac', 1.02, 5.38, 0); t.caja(3.15, 1.1, 2, '#dcd3bf', -.52, 5.4, 0);
  a.sala(3.8, 1.8, '#e9e2d2'); a.mesa(1.7, .7, .3, .2).caja(.45, .02, .6, PAPEL, 0, .76, .2).caja(.45, .02, .6, PAPEL, .6, .76, .2, .2); a.persona(-1, .3).persona(1.5, .2, AZUL);
};
EDIFICIOS.vida = [36, 9, (t, a) => {
  const BOSQUE = '#1d4a3a', CORAL = '#ff9d85', MENTA = '#a5dcb9';
  t.caja(5.4, 2.3, 3.4, BOSQUE, 0, 0, 0); for (let i = 0; i < 5; i++) t.caja(.7, 1.15, .06, VIDRIO, -2.04 + i * 1.02, .62, 1.72, 0, .2 + i * .15); t.caja(5.7, .2, 3.7, PAPEL, 0, 2.3, 0);
  // en la terraza, la fila de fichas: cada tarea hecha empuja a la que sigue
  const pinta = (x, y, z, r, c) => t.disco(r, .06, c, x, y, z, 0, 1.25);
  t.caja(1.5, 3, .5, BOSQUE, -1.75, 2.5, 0).caja(1.3, .06, .04, CORAL, -1.75, 3.97, .27, 0, 1.4); for (const [x, y, r] of [[-2.08, 4.95, .15], [-1.42, 4.45, .15], [-1.75, 3.25, .26]]) pinta(x, y, .27, r, CORAL);
  [[-.35, .32, CORAL], [.55, .62, MENTA], [1.5, .95, PAPEL]].forEach(([x, giro, c]) => t.caja(.36, 2.2, 1.2, c, x + Math.sin(giro) * .75, 2.5 - (1 - Math.cos(giro)) * .72, 0, 0, 1.08, 0, -giro));
  a.sala(4.8, 3, '#cfe3d8', MADERA); a.caja(2.7, 1.45, .05, BOSQUE, .5, .72, -1.36); for (let i = 0; i < 4; i++) a.caja(.2, .2, .04, i < 3 ? CORAL : '#7d9a8c', -.6, 1.85 - i * .32, -1.32, 0, i < 3 ? 1.4 : 0).caja([1.5, 1.1, 1.7, 1.3][i], .09, .03, PAPEL, -.3 + [1.5, 1.1, 1.7, 1.3][i] / 2, 1.9 - i * .32, -1.32);
  a.mesa(1.6, .7, .7, .45).monitor(.9, .75, .35, -.2, MENTA).silla(.6, -.3).persona(.6, -.3, CORAL, .1).persona(-1.3, .6, MENTA); a.tubo(.2, .16, .36, PAPEL, 1.95, .1, -1).bola(.34, VERDE, 1.95, .78, -1); }];
EDIFICIOS.ciudad = [36, 18, (t, a) => {
  const PLACA = '#12304c', NOCHE = '#0d2238', CELESTE = '#38c6ff', AZUL2 = '#2f86ff', HIELO = '#a6f3ff';
  // un chip del tamaño de una manzana, con sus patas, y encima la ciudad del ícono
  t.caja(5, 2.2, 4, PLACA, 0, .25, 0).caja(4.5, .16, 3.5, NOCHE, 0, 2.45, 0); for (let i = 0; i < 7; i++) for (const l of [-1, 1]) t.caja(.3, .12, .5, '#8fb4cc', -2.1 + i * .7, .95, l * 2.2).caja(.3, .95, .12, '#8fb4cc', -2.1 + i * .7, 0, l * 2.42); for (let i = 0; i < 5; i++) for (const l of [-1, 1]) t.caja(.5, .12, .3, '#8fb4cc', l * 2.7, .95, -1.4 + i * .7).caja(.12, .95, .3, '#8fb4cc', l * 2.92, 0, -1.4 + i * .7);
  for (let i = 0; i < 6; i++) t.caja(.07, .03, 1.1, CELESTE, -1.9 + i * .76, 2.61, 1.2, 0, 1.7); t.caja(4.1, .03, .07, CELESTE, 0, 2.61, .66, 0, 1.7); t.caja(2.9, .06, .04, CELESTE, 0, 1.3, 2.01, 0, 1.6);
  [[-1.35, 2.7, AZUL2], [0, 5, CELESTE], [1.35, 3.8, HIELO]].forEach(([x, h, c], i) => { t.caja(1.05, h, 1.3, NOCHE, x, 2.6, -.4).caja(1.15, .14, 1.4, c, x, 2.6 + h, -.4, 0, 1.6); for (let f = 0; f < Math.floor(h / .55) - 1; f++) for (const l of [-.25, .25]) t.caja(.28, .3, .05, c, x + l, 2.95 + f * .55, .27, 0, (f * 3 + i + (l > 0 ? 1 : 0)) % 4 ? 1.45 : 0).caja(.05, .3, .3, c, x + .54, 2.95 + f * .55, -.4 + l, 0, (f + i) % 3 ? 1.35 : 0); });
  a.sala(4.4, 3.2, '#1b3a58', '#16283c'); a.mesa(2.2, 1.3, .35, -.1, NOCHE); for (const [x, z, h, c] of [[-.4, -.3, .5, AZUL2], [.1, .1, .8, CELESTE], [.65, -.35, .6, HIELO], [1.05, .15, .35, AZUL2], [-.35, .3, .3, HIELO]]) a.caja(.28, h, .28, c, x, .75, z, 0, 1.35);
  a.caja(1.5, 1.2, .05, NOCHE, .4, 1, -1.5); for (let i = 0; i < 6; i++) a.caja(.3, .3, .04, [AZUL2, CELESTE, HIELO][i % 3], -.05 + i % 3 * .45, 1.7 - Math.floor(i / 3) * .45, -1.46, 0, 1.4); a.persona(-1.4, .5, HIELO).persona(.4, 1.1, OCRE); }];
// Mientras su ficha diga «pronto» se ve la obra; al cambiar el modelo en proyectos.json aparece el edificio terminado
const EN_OBRA = { calendario: obra(3, OCRE, -.5), launcher: obra(2, OSCURO, -.3), ciudad: obra(3, '#38c6ff', -.4) };
const ESTUDIO = [10, -10], LOTE = [24, -11];
const BARRIOS = { centros: [-24, -17], herramientas: [-18, 18], apps: [22.5, 18] };

// El estudio: el edificio en corte del primer prototipo, ahora en el centro de la ciudad
function armarEstudio(t) {
  const H = 3.4, L = 3.1, pared = ['#cfc4b0', '#b9b4aa', '#d6ccb9', '#7d8b95'], suelo = ['#8c7a63', '#7b6a57', '#93836c', '#55606a'];
  const alto = y => new Proxy(t, { get: (o, k) => k === 'persona' ? (x, z, c = PAPEL, b = 0) => (o.persona(x, z, c, y + b), sub) : k === 'caja' ? (w, h, d, c, x, b, z, ...r) => (o.caja(w, h, d, c, x, y + b, z, ...r), sub) : k === 'monitor' ? (x, b, ...r) => (o.monitor(x, y + b, ...r), sub) : k === 'estante' ? (w, x, b, z, n) => (o.estante(w, x, y + b, z, n), sub) : o[k] }); let sub;
  const mesa = (s, w, d, x, z) => s.caja(w, .08, d, MADERA, x, .7, z).caja(.07, .7, d * .85, OSCURO, x - w / 2 + .1, 0, z).caja(.07, .7, d * .85, OSCURO, x + w / 2 - .1, 0, z);
  for (let f = 0; f <= 4; f++) { sub = alto(f * H); const oro = [ORO, 0, .4];
    sub.caja(8, .3, 4.8, suelo[f] || '#8f8878', 0, -.3, 0); sub.caja(8.04, .3, .05, oro[0], 0, -.3, 2.41, 0, 1.25); sub.caja(.05, .3, 4.8, oro[0], 4.01, -.3, 0, 0, 1.25);
    if (f < 4) { sub.caja(8, L, .2, pared[f], 0, 0, -2.3, 0, 1.4); sub.caja(.2, L, 4.6, pared[f], -3.9, 0, 0, 0, 1.4); sub.caja(.22, L, .05, ORO, -3.9, 0, 2.41, 0, 1.25); sub.caja(4, .04, .3, PAPEL, .3, 3, 0, 0, 1.7); } else { sub.caja(8, .5, .16, CREMA, 0, 0, -2.3); sub.caja(.16, .5, 4.6, CREMA, -3.9, 0, 0); } }
  sub = alto(0); sub.caja(2.7, 1, .7, MADERA, 1.9, 0, .1).caja(2.86, .08, .84, PAPEL, 1.9, 1, .1).persona(1.9, -.7).persona(.4, .8, OCRE).persona(-.6, 1, ROSA).estante(4, 1.4, .8, -2).caja(1, 2.1, .06, OSCURO, -2, 0, -2.18);
  sub = alto(H); sub.caja(5.8, 2, .08, OSCURO, .6, .7, -2.15); for (let c = 0; c < 4; c++) for (let k = 0; k < [4, 3, 3, 2][c]; k++) sub.caja(1.15, .34, .05, k ? PAPEL : ORO, -1.5 + c * 1.4, 2.2 - k * .43, -2.08); for (const x of [-1, 1.8]) mesa(sub, 1.6, .8, x, .7).monitor(x, .78, .5, .3).persona(x, -.1, x > 0 ? PAPEL : AZUL);
  sub = alto(2 * H); sub.caja(4.6, 2.2, .08, PAPEL, 1, .5, -2.15); for (let i = 0; i < 35; i++) sub.caja(.56, .32, .03, i === 16 ? ORO : [CREMA, CREMA, '#8fa98a', CREMA, '#b58a5a'][i * 3 % 5], -.92 + i % 7 * .64, 2.2 - Math.floor(i / 7) * .39, -2.09); mesa(sub, 1.9, .7, 2, .8).monitor(2.2, .78, .7, -.3).persona(2, .1).persona(-1.5, .6, OCRE);
  sub = alto(3 * H); t.bola(.55, '#4cc4d8', .8, 3 * H + 1.6, -.5, 2.1); t.aro(.95, .035, '#9be6f1', .8, 3 * H + 1.6, -.5, .4, 1.1, 2); t.aro(1.2, .035, '#9be6f1', .8, 3 * H + 1.6, -.5, -.5, 1.9, 2); sub.caja(1.3, .3, 1.3, OSCURO, .8, 0, -.5).persona(-1.1, .8).estante(1.8, -2.4, .5, -2, 4);
  sub = alto(4 * H); mesa(sub, 2, 1, -.8, .7).persona(-2.2, .5).persona(.7, .6, OCRE); t.tubo(.6, .6, 1, '#a9a69d', 3, 4 * H + .9, -1.4, 22); t.pieza(new THREE.ConeGeometry(.66, .28, 22), '#8d8a82', 3, 4 * H + 2.04, -1.4); for (const [a, b] of [[-.35, -.35], [.35, -.35], [-.35, .35], [.35, .35]]) sub.caja(.07, .9, .07, GRAFITO, 3 + a, 0, -1.4 + b);
  for (const x of [-1.2, 1]) sub.caja(.1, 3.2, .1, GRAFITO, x, 0, -2);
}

export async function crearCiudad(canvas, proyectos, { quieto = false } = {}) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 5, 600);
  const solDir = new THREE.Vector3(-.52, .62, .58).normalize(), V = v => ({ value: v }), C = c => new THREE.Color(c);
  const comun = { uSolDir: V(solDir), uSol: V(C('#fff')), uAmb: V(C('#fff')), uBruma: V(C('#fff')), uCielo: V(C('#fff')), uNoche: V(0), uT: V(0), uSombra: V(null), uSombraC: V(null), uSombra2: V(null), uMat: V(M4.clone()), uMatC: V(M4.clone()), uMat2: V(M4.clone()), uFoco: V(new THREE.Vector3(.5, .78, .62).normalize()) };
  const materiales = [];
  const material = () => { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, defines: { ALTA: 1 }, uniforms: { ...comun, uLuz: V(0), uApaga: V(0), uCuarto: V(0), uLamp: V(new THREE.Vector3()) } }); materiales.push(m); return m; };

  await Promise.all([document.fonts.load('700 80px Cinzel'), document.fonts.load('600 40px Montserrat')]).catch(() => {});

  // ---------- edificios ----------
  const lugares = {}, sombra = new THREE.Scene(), anim = [];
  const letrero = (texto, w, h, fondo, tinta) => { const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 512; c.height = Math.round(512 * h / w); if (fondo) { k.fillStyle = fondo; k.fillRect(0, 0, 512, c.height); } k.fillStyle = tinta; k.textAlign = 'center'; k.textBaseline = 'middle'; let z = c.height * .72; k.font = `600 ${z}px Montserrat, sans-serif`; z *= Math.min(1, 480 / k.measureText(texto).width); k.font = `600 ${z}px Montserrat, sans-serif`; k.fillText(texto, 256, c.height * .54); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: !fondo })); };
  const alzar = (id, x, z, armar, giro = 0, conVida) => {
    const t = new Taller(), a = new Taller(); armar(t, a); const g = new THREE.Group(), mat = material(); g.position.set(x, .12, z); g.rotation.y = giro; escena.add(g);
    const casco = new THREE.Mesh(unir(t.p), mat), adentro = a.p.length ? new THREE.Mesh(unir(a.p), mat) : null; g.add(casco); if (adentro) g.add(adentro);
    mat.uniforms.uLamp.value.set(x + .9, 2.5, z + 1.3); casco.geometry.computeBoundingBox(); const b = casco.geometry.boundingBox;
    const click = new THREE.Mesh(new THREE.BoxGeometry(b.max.x - b.min.x, b.max.y, b.max.z - b.min.z)); click.position.set(x, b.max.y / 2, z); click.userData.id = id; click.updateMatrixWorld();
    let vida = null; if (conVida) { const G = new THREE.Group(); G.visible = false; g.add(G); const nuevo = (f, en = G) => { const q = new Taller(); f(q); const m = new THREE.Mesh(unir(q.p), mat); if (en !== G && !en.parent) G.add(en); en.add(m); return m; }, letra = (tx, w, h, f, c, en = G) => { const m = letrero(tx, w, h, f, c); en.add(m); return m; }; vida = { G, ...ESCENAS[conVida](nuevo, letra) }; G.traverse(o => o.layers.enable(1)); }
    if (adentro) { adentro.visible = id !== 'launcher'; adentro.layers.enable(1); mat.uniforms.uCuarto.value = 1; }
    return lugares[id] = { id, x, z, g, casco, adentro, vida, mat, alto: b.max.y, abre: 0, baja: 0, click };
  };
  for (const p of proyectos) { const e = EDIFICIOS[p.id]; if (e) { const l = alzar(p.id, e[0], e[1], p.modelo === 'pronto' && EN_OBRA[p.id] || e[2], 0, e[3]); l.gondola = p.gondola; l.obra = p.modelo === 'pronto'; } }
  alzar('estudio', ...ESTUDIO, armarEstudio);
  const medalla = await new THREE.TextureLoader().loadAsync('ciudad/medallon.webp').catch(() => null); let sello;
  if (medalla) { medalla.colorSpace = THREE.SRGBColorSpace; medalla.anisotropy = 8; sello = new THREE.Mesh(new THREE.CircleGeometry(1.7, 56), new THREE.MeshBasicMaterial({ map: medalla, transparent: true })); sello.position.set(-.1, 13.6 + 2.8, -1.9); lugares.estudio.g.add(sello); lugares.estudio.alto = 18.5; }

  // la luz del escáner recorre la hoja
  if (lugares.escaner) { const luz = new THREE.Mesh(new THREE.BoxGeometry(4.5, .14, 2.3), new THREE.MeshBasicMaterial({ color: '#3fd0e6' })); lugares.escaner.casco.add(luz); anim.push(t => { luz.position.y = 3.2 + 2.6 * Math.sin(t * .9); }); }

  // El lote libre: un edificio que se arma piso por piso con el scroll
  const lote = alzar('lote', ...LOTE, t => { t.caja(7, .08, 6.4, '#a08f74', 0, 0, 0); for (let i = 0; i < 9; i++) for (const z of [-3.2, 3.2]) t.caja(.08, .7, .08, ORO, -3.5 + i * .875, 0, z); t.caja(7, .06, .06, ORO, 0, .6, 3.2).caja(7, .06, .06, ORO, 0, .6, -3.2); t.caja(.8, .5, .6, LADRILLO, 2.7, .08, 2.3).caja(1.4, .3, .5, '#b9b3a6', -2.6, .08, 2.4); });
  const plantas = []; for (let i = 0; i < 6; i++) { const t = new Taller(); t.caja(4.6, .18, 4, ORO, 0, 0, 0, 0, 1.12); if (i < 5) t.torre(4.2, 1.7, 3.6, PAPEL, 0, .18, 0, { cols: 4, filas: 1, marco: .74, desde: .2 }); const m = new THREE.Mesh(unir(t.p), lote.mat); m.visible = false; lote.g.add(m); plantas.push(m); }
  const pluma = new THREE.Group(), tm = new Taller(), tp = new Taller(); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) tm.caja(.08, 15, .08, ORO, a, 0, b); for (let y = .3; y < 15; y += .7) tm.caja(.5, .05, .05, ORO, 0, y, .2, 0, 0, 0, .75).caja(.05, .05, .5, ORO, .2, y, 0, 0, 0, .75);
  tp.caja(9, .12, .12, ORO, 2.4, 15, 0).caja(7.4, .08, .08, ORO, 1.8, 15.7, 0).caja(1, .9, .7, GRAFITO, -1.7, 14.4, 0).caja(.7, .7, .6, PAPEL, .5, 14.3, 0); for (let i = 0; i < 12; i++) tp.caja(.06, .8, .06, ORO, -1.6 + i * .66, 15, 0, 0, 0, 0, i % 2 ? .5 : -.5);
  const mastil = new THREE.Mesh(unir(tm.p), lote.mat); mastil.position.set(-4.4, 0, -2.6); pluma.position.copy(mastil.position); pluma.add(new THREE.Mesh(unir(tp.p), lote.mat)); lote.g.add(mastil, pluma);
  const cable = new THREE.Mesh(new THREE.BoxGeometry(.05, 1, .05).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: '#777' })), tf = new Taller(); tf.caja(1, 2, .28, PAPEL, 0, -2, 0).caja(.8, .05, .3, OSCURO, 0, -1.03, 0); for (const [x, y] of [[-.25, -.25], [0, -.5], [.25, -.75], [-.25, -1.3], [.25, -1.7]]) tf.disco(.09, .31, OSCURO, x, y, 0);
  const ficha = new THREE.Mesh(unir(tf.p), lote.mat); pluma.add(cable, ficha);

  // ---------- suelo, calles, autos, faroles ----------
  const s = new Taller(); s.caja(420, .1, 420, '#a3a68e', 0, -.16, 0);
  const calle = (w, d, x, z) => s.caja(w, .06, d, '#6f6b66', x, -.05, z); calle(130, 6, 0, 0); calle(6, 130, 0, 0); calle(110, 1.8, 0, 13.5); calle(110, 1.8, 0, 22.5); calle(110, 1.8, 0, -13.5 - .2); calle(110, 1.8, 0, -22.6);
  for (let i = -30; i < 31; i++) if (Math.abs(i) > 1) s.caja(1, .02, .12, PAPEL, i * 2, .02, 0).caja(.12, .02, 1, PAPEL, 0, .02, i * 2);
  for (const l of Object.values(lugares)) { if (l.id !== 'lote') s.caja(l.id === 'estudio' ? 11 : 7.4, .14, l.id === 'estudio' ? 8 : 6.9, '#c4beb0', l.x, -.03, l.z); }
  s.caja(8, .1, 7, '#8b9b74', 27, 0, 27); for (const [x, z] of [[25, 25.4], [28.6, 25], [26.4, 28.8], [29.4, 28], [24.6, 28]]) s.arbol(x, z, 1.35); s.tubo(1.1, 1.2, .3, PAPEL, 27.2, .1, 26.8, 28).tubo(.95, .95, .04, '#7fb4c9', 27.2, .38, 26.8, 28);
  for (let i = 0; i < 13; i++) for (const l of [-1, 1]) { const x = -46 + i * 7.6; if (Math.abs(x) > 5) s.arbol(x, l * 4.2, .8 + azar() * .3); const z = 8 + i * 4.5; s.arbol(l * 4.1, z, .8 + azar() * .25); }
  for (let i = 0; i < 9; i++) s.cipres(3.8 + i * 4.2, -16.6, 1 + azar() * .4); for (let i = 0; i < 46; i++) { const g = azar() * 6.283, r = 48 + azar() * 26, x = Math.cos(g) * r, z = Math.sin(g) * r * .9; if (Math.abs(x) > 6 && Math.abs(z) > 6) azar() > .5 ? s.cipres(x, z, 1.4) : s.arbol(x, z, 1.4); }
  // casas de relleno, lejos: dan escala de ciudad
  for (let i = 0; i < 70; i++) { const g = azar() * 6.283, r = 56 + azar() * 34, x = Math.cos(g) * r, z = Math.sin(g) * r; if (Math.abs(x) < 6 || Math.abs(z) < 6 || (z < -34 && x < 30)) continue; const h = 1.6 + azar() * 4.5; s.torre(3 + azar() * 2, h, 3, ['#cfc3a9', '#c4b498', '#b9ab93', '#d8cdb6'][i % 4], x, 0, z, { cols: 3, fino: false }); }
  const faroles = []; for (let i = 0; i < 12; i++) for (const l of [-1, 1]) { const u = -42 + i * 7.6; if (Math.abs(u) > 5) faroles.push([u, l * 3.4], [l * 3.4, u]); } for (const [x, z] of faroles) s.caja(.08, 2.6, .08, GRAFITO, x, 0, z).bola(.17, '#ffd98a', x, 2.7, z, 1.9);
  const suelo = new THREE.Mesh(unir(s.p), material()); escena.add(suelo);
  const pozas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNoche: comun.uNoche }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uNoche;void main(){float d=max(0.,1.-length(u)*2.);gl_FragColor=vec4(vec3(1.,.7,.34)*d*d*.42*uNoche,1.);}' }), faroles.length + 40);
  faroles.forEach(([x, z], i) => pozas.setMatrixAt(i, M4.makeScale(8, 1, 8).setPosition(x, .16, z))); Object.values(lugares).forEach((l, i) => pozas.setMatrixAt(faroles.length + i, M4.makeScale(13, 1, 13).setPosition(l.x, .16, l.z + 2))); pozas.count = faroles.length + Object.keys(lugares).length; pozas.frustumCulled = false; escena.add(pozas);
  // peatones: caminan por las veredas (solo en calidad completa)
  const PASEO = 45, veredas = [[0, 3.15], [0, -3.15], [1, 3.15], [1, -3.15], [0, 12.2], [0, -12.2]], peatones = [PAPEL, OCRE, AZUL].map(c => { const t = new Taller(); t.persona(0, 0, c); const m = new THREE.InstancedMesh(unir(t.p), suelo.material, 15); m.frustumCulled = false; escena.add(m); return m; });
  const manchas = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float d=max(0.,1.-length(u)*2.);gl_FragColor=vec4(.08,.07,.06,min(1.,d*1.6)*.42);}' }), PASEO + 7); manchas.frustumCulled = false; escena.add(manchas);
  anim.push(t => { for (let i = 0; i < PASEO; i++) { const [eje, lado] = veredas[i % 6], dir = i % 4 < 2 ? 1 : -1, u = ((t * (.75 + i % 5 * .12) * dir + i * 17.3) % 84 + 84) % 84 - 42, x = eje ? lado : u, z = eje ? u : lado, y = .06 + Math.abs(Math.sin(t * 6 + i)) * .05; peatones[i % 3].setMatrixAt(Math.floor(i / 3), M4.makeScale(.92, .92, .92).setPosition(x, y, z)); manchas.setMatrixAt(i, M4.makeScale(.95, 1, .95).setPosition(x, .09, z)); } for (const m of peatones) m.instanceMatrix.needsUpdate = true; manchas.instanceMatrix.needsUpdate = true; });
  [[1.4, 34, 0, 1, PAPEL], [-1.4, 30, 0, -1, LADRILLO], [1.4, 26, 0, 1, AZUL], [1.4, 30, 1, 1, ORO], [-1.4, 34, 1, -1, PAPEL], [-1.4, 24, 1, -1, PETROLEO], [1.4, 22, 1, 1, '#d9777f']].forEach(([carril, v, eje, dir, c], i) => {
    const t = new Taller(); t.caja(2, .45, .95, c, 0, .22, 0).caja(1.1, .4, .85, VIDRIO, -.1, .66, 0); for (const a of [-.6, .6]) for (const b of [-.45, .45]) t.disco(.22, .14, OSCURO, a, .22, b); for (const b of [-.3, .3]) t.caja(.06, .14, .2, '#ffe9b0', 1, .36, b, 0, 2).caja(.06, .12, .2, '#d8483a', -1, .38, b, 0, 1.6);
    const m = new THREE.Mesh(unir(t.p), suelo.material); escena.add(m); anim.push(t0 => { const u = ((t0 * v * .16 * dir + i * 31) % 100 + 100) % 100 - 50; m.position.set(eje ? u : -carril, 0, eje ? carril : u); m.rotation.y = eje ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2); manchas.setMatrixAt(PASEO + i, M4.makeScale(eje ? 2.9 : 1.7, 1, eje ? 1.7 : 2.9).setPosition(m.position.x, .08, m.position.z)); }); });

  // ---------- carteles: una ficha con el ícono de la tienda ----------
  const at = document.createElement('canvas'), ax = at.getContext('2d'); at.width = at.height = 1024; const pos = [], uv = []; ax.fillStyle = '#f6f1e6'; ax.fillRect(0, 0, 1024, 1024);
  // La ciudad abre sin esperar los íconos: cada cartel se completa cuando llega el suyo
  let tx = null; const iconos = Promise.all(proyectos.map(async (p, i) => { const cx = i % 6 * 170, cy = Math.floor(i / 6) * 170;
    if (p.icono) { const im = new Image(); im.src = p.icono; await im.decode().catch(() => {}); if (im.naturalWidth || im.complete) try { ax.drawImage(im, cx + 14, cy + 14, 142, 142); if (tx) tx.needsUpdate = true; return; } catch {} }
    ax.fillStyle = '#16181c'; ax.fillRect(cx + 14, cy + 14, 142, 142); ax.fillStyle = ORO; ax.font = '700 92px Cinzel, serif'; ax.textAlign = 'center'; ax.textBaseline = 'middle'; ax.fillText(p.monograma || p.nombre[0], cx + 85, cy + 92); }));
  const postes = new Taller();
  proyectos.forEach((p, i) => { const l = lugares[p.id]; if (!l) return; const cx = i % 6 * 170 / 1024, cy = 1 - Math.floor(i / 6) * 170 / 1024, q = 170 / 1024, bx = l.x - 2.75, bz = l.z + 3.15, w = .72, y0 = .75, y1 = 2.19; postes.caja(1.6, 1.62, .16, PAPEL, bx, .66, bz - .1).caja(.12, .8, .12, GRAFITO, bx, 0, bz - .1);
    const P = [[-w, y0], [w, y0], [w, y1], [-w, y0], [w, y1], [-w, y1]], U = [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]; P.forEach(([x, y], k) => { pos.push(bx + x, y, bz); uv.push(cx + U[k][0] * q, cy - U[k][1] * q); }); });
  const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gC.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tx = new THREE.CanvasTexture(at); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const carteles = new THREE.Mesh(gC, new THREE.MeshBasicMaterial({ map: tx })); escena.add(carteles, new THREE.Mesh(unir(postes.p), suelo.material));

  // ---------- cielo y cordillera ----------
  const cielo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { a: V(C('#fff')), b: V(C('#fff')), uNoche: comun.uNoche }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: 'varying vec2 u;uniform vec3 a,b;uniform float uNoche;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}void main(){vec3 c=mix(b,a,smoothstep(.35,1.,u.y));vec2 g=floor(gl_FragCoord.xy/3.);c+=step(.9985,h(g))*uNoche*u.y*.5;gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/150.;}' })); cielo.frustumCulled = false; cielo.renderOrder = -2; escena.add(cielo);
  const sierras = [[-190, 62, .45, 1], [-150, 34, .75, 0]].map(([z, alto, k, nieve]) => {
    const pts = []; for (let i = 0; i <= 90; i++) pts.push([-330 + i * 7.4, alto * (.5 + .26 * Math.sin(i * .41 + z) + .2 * Math.sin(i * 1.13) + azar() * .2)]);
    const forma = b => new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(b.map(q => new THREE.Vector2(...q)))), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { color: V(C('#fff')), uBruma: comun.uBruma }, vertexShader: 'varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform vec3 color,uBruma;void main(){gl_FragColor=vec4(mix(uBruma,color,smoothstep(-4.,26.,y)),1.);\n#include <colorspace_fragment>\n}' })); const m = forma([[-330, -80], ...pts, [336, -80]]); m.position.z = z; const g = new THREE.Group(); g.add(m); let n;
    if (nieve) { n = forma([...pts, ...pts.slice().reverse().map(([x, y], i) => [x, Math.min(y, alto * .66 + (i % 2 ? 4 : -3))])]); n.position.z = z + .5; g.add(n); } g.rotation.y = 0; escena.add(g); return { g, m, n, k }; });

  // ---------- sombra del sol: se calcula una sola vez ----------
  const md = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', fragmentShader: 'void main(){vec3 e=fract(min(gl_FragCoord.z,.99999)*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}' });
  const hoja = n => new THREE.WebGLRenderTarget(n, n, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), matriz = (q, c) => q.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); gl.setClearColor(0xffffff, 1);
  { const ver = [suelo, ...Object.values(lugares).map(l => l.g)]; sombra.overrideMaterial = md; for (const o of ver) sombra.add(o); if (sello) sello.visible = false;
    const sacar = (c, n, mapa, m) => { const rt = hoja(n); c.updateMatrixWorld(); gl.setRenderTarget(rt); gl.clear(); gl.render(sombra, c); mapa.value = rt.texture; matriz(m, c); };
    const lc = new THREE.OrthographicCamera(-52, 52, 46, -46, 1, 190); lc.position.copy(solDir).multiplyScalar(95); lc.lookAt(0, 0, 0); sacar(lc, 3072, comun.uSombra, comun.uMat);
    const cc = new THREE.OrthographicCamera(-52, 52, 52, -52, 1, 60); cc.up.set(0, 0, -1); cc.position.set(0, 50, 0); cc.lookAt(0, 0, 0); sacar(cc, 1536, comun.uSombraC, comun.uMatC);
    gl.setRenderTarget(null); for (const o of ver) escena.add(o); if (sello) sello.visible = true; }
  // la sombra del interior abierto se vuelve a sacar en cada cuadro: es chica y solo tiene ese cuarto
  const ls = new THREE.OrthographicCamera(-4.6, 4.6, 4.6, -4.6, 1, 24), rs = hoja(1024); ls.layers.set(1); comun.uSombra2.value = rs.texture;
  const sombrearCuarto = l => { ls.position.set(l.x, 1.2, l.z).addScaledVector(comun.uFoco.value, 12); ls.lookAt(l.x, 1.2, l.z); ls.updateMatrixWorld(); matriz(comun.uMat2, ls); const v = []; for (const o of Object.values(lugares)) if (o !== l && o.adentro?.visible) { o.adentro.visible = false; v.push(o.adentro); } escena.overrideMaterial = md; gl.setRenderTarget(rs); gl.render(escena, ls); gl.setRenderTarget(null); escena.overrideMaterial = null; for (const o of v) o.visible = true; };

  // ---------- hora del día según el recorrido ----------
  const HORAS = [[0, '#c6cdca', '#f4e7cc', [1.72, 1.55, 1.28], [.5, .54, .6], 0], [2.1, '#c3cbc9', '#f4e3c2', [1.74, 1.5, 1.18], [.5, .52, .57], 0], [3.2, '#a99a92', '#f0bf85', [1.8, 1.2, .75], [.42, .39, .45], .16], [4, '#5d4c50', '#db945a', [1.5, .85, .48], [.36, .32, .4], .45], [4.9, '#12141b', '#3a2f36', [.35, .34, .45], [.2, .21, .3], .92], [6, '#0a0a0a', '#1c1f2a', [.26, .3, .42], [.13, .145, .21], 1]].map(([p, a, b, sol, amb, n]) => ({ p, a: C(a), b: C(b), sol: new THREE.Color(...sol), amb: new THREE.Color(...amb), n }));
  const PARADAS = [
    { x: -2, y: 1, z: 1, w: 74, h: 34, az: .38, el: .27 }, { x: 10, y: 8.6, z: -10, w: 15, h: 22, az: .42, el: .24 }, { x: BARRIOS.centros[0], y: 3, z: BARRIOS.centros[1], w: 39, h: 27, az: .34, el: .6 },
    { x: BARRIOS.herramientas[0], y: 2, z: BARRIOS.herramientas[1], w: 32, h: 26, az: .4, el: .62 }, { x: BARRIOS.apps[0], y: 2, z: BARRIOS.apps[1], w: 41, h: 26, az: .3, el: .62 }, { x: -2, y: 1, z: 2, w: 78, h: 48, az: -.35, el: .62 }, { x: 22.5, y: 6.6, z: -11, w: 19, h: 21, az: .5, el: .22 }];
  let ancho = 1, alto = 1, movil = false, p = 0, giro = 0, sel = null, k = 0, act = null, ultimo = 0, quiere = 0, inicio = 0, texto = '';
  const rayo = new THREE.Raycaster(), v3 = new THREE.Vector3(), tmp = new THREE.Color();
  const vistaDe = l => l.id === 'estudio' ? { ...PARADAS[1] } : l.id === 'lote' ? { ...PARADAS[6] } : l.vida && l.id !== 'tablon' ? { x: l.x + .15, y: 1.6, z: l.z, w: 7.6, h: 4.9, az: l.id === 'hub' ? .68 : .5, el: .34 } : { x: l.x + .4, y: Math.max(2.6, (l.alto + (l.obra ? 0 : 3)) / 2 - .4), z: l.z, w: 9.6, h: Math.max(7.5, l.alto + (l.obra ? 1 : 3.9)), az: .42, el: l.id === 'tablon' ? .72 : .3 };

  return { iconos,
    lugares, PARADAS: PARADAS.length, ir(v) { p = v; }, girar(v) { giro = v; }, elegir(id) { sel = lugares[id] || null; if (sel) sel.desde = 0; if (sel && k < .02) act = vistaDe(sel); }, get texto() { return texto; }, interno: { gl, escena, cam },
    calidad(n) { for (const m of materiales) { if (n > 1) m.defines.ALTA = 1; else delete m.defines.ALTA; m.needsUpdate = true; } for (const m of peatones) m.visible = n > 1; },
    // cuánto tarda de verdad este equipo en dibujar la ciudad, en milisegundos
    probar() { const c = gl.getContext(), b = new Uint8Array(4), ms = []; for (let i = 0; i < 6; i++) { const t0 = performance.now(); this.dibujar(1 + i / 60); c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, b); if (i > 1) ms.push(performance.now() - t0); if (i > 1 && ms.at(-1) > 200) break; } ultimo = 0; return ms.sort((a, b2) => a - b2)[Math.floor(ms.length / 2)]; }, get moviendo() { return quiere; },
    medir(w, h, dpr) { ancho = w; alto = h; movil = w < 820; gl.setPixelRatio(dpr); gl.setSize(w, h, false); },
    tocar(cx, cy) { rayo.setFromCamera(new THREE.Vector2(cx / ancho * 2 - 1, 1 - cy / alto * 2), cam); const r = rayo.intersectObjects(Object.values(lugares).map(l => l.click))[0]; return r ? r.object.userData.id : null; },
    enPantalla(id) { const l = lugares[id]; v3.set(l.x, l.alto * l.g.scale.y + .7, l.z).project(cam); return [(v3.x * .5 + .5) * ancho, (.5 - v3.y * .5) * alto]; },
    dibujar(t) {
      const dt = quieto || !ultimo ? 1 : Math.min(.1, t - ultimo); ultimo = t; const ir = (a, b, tau) => quieto ? b : a + (b - a) * (1 - Math.exp(-dt / tau));
      k = ir(k, sel ? 1 : 0, .28); if (Math.abs(k - (sel ? 1 : 0)) < .001) k = sel ? 1 : 0; quiere = k !== (sel ? 1 : 0) ? 1 : 0;
      const i = Math.min(PARADAS.length - 2, Math.floor(p)), u = suave(.1, .9, p - i), v = {}, hero = 1 - suave(.1, .8, p);
      for (const c in PARADAS[0]) v[c] = mezcla(PARADAS[i][c], PARADAS[i + 1][c], u);
      if (sel) { const m = vistaDe(sel); for (const c in m) { act[c] = ir(act[c], m[c], .3); if (Math.abs(act[c] - m[c]) > .01) quiere = 1; } }
      const kk = k * k * (3 - 2 * k); if (act) for (const c in v) v[c] = mezcla(v[c], act[c], kk);
      // zona libre de la pantalla: abajo en la portada; a la derecha (compu) o arriba (celular) con texto
      const L = movil ? [1, .52, .5, .335] : [.62, .84, .675, .53], P = movil ? [1.45, .6, .47, .68] : [.94, .62, .54, .67], h = hero * (1 - kk), S = movil ? [1, .43, .5, .235] : L, [zw, zh, fx, fy] = L.map((a, j) => mezcla(mezcla(a, P[j], h), S[j], kk));
      const dist = Math.max(v.w / (zw * ancho / alto), v.h / zh) / (2 * Math.tan(cam.fov * Math.PI / 360)), az = v.az + giro; cam.aspect = ancho / alto; cam.far = dist + 420; cam.near = Math.max(2, dist - 110);
      cam.setViewOffset(ancho, alto, (.5 - fx) * ancho, (.5 - fy) * alto, ancho, alto); cam.position.set(v.x + Math.sin(az) * Math.cos(v.el) * dist, v.y + Math.sin(v.el) * dist, v.z + Math.cos(az) * Math.cos(v.el) * dist); cam.lookAt(v.x, v.y, v.z); cam.updateMatrixWorld();
      let q = 0; while (q < HORAS.length - 2 && p > HORAS[q + 1].p) q++; const A = HORAS[q], B = HORAS[q + 1], f = suave(A.p, B.p, p);
      comun.uSol.value.copy(A.sol).lerp(B.sol, f); comun.uAmb.value.copy(A.amb).lerp(B.amb, f); comun.uNoche.value = mezcla(A.n, B.n, f); cielo.material.uniforms.a.value.copy(A.a).lerp(B.a, f); comun.uBruma.value.copy(A.b).lerp(B.b, f); cielo.material.uniforms.b.value.copy(comun.uBruma.value); comun.uCielo.value.copy(cielo.material.uniforms.a.value); comun.uT.value = quieto ? 0 : t;
      const noche = comun.uNoche.value; for (const r of sierras) { r.m.material.uniforms.color.value.set('#6f7683').lerp(tmp.set('#14161c'), noche).lerp(comun.uBruma.value, 1 - r.k * .8); if (r.n) r.n.material.uniforms.color.value.set('#fdfaf2').lerp(tmp.set('#2b303c'), noche).lerp(comun.uBruma.value, .25); r.g.rotation.y = az; r.g.position.set(v.x * .5, 0, v.z * .5); }
      carteles.material.color.setScalar(mezcla(1, .82, noche)); if (sello) sello.material.color.setScalar(mezcla(1.05, .92, noche)); suelo.material.uniforms.uApaga.value = kk * .35;
      // el elegido se abre; los que tapan la vista se hunden
      const sx = Math.sin(az), cx = Math.cos(az); if (!sel?.vida) texto = '';
      for (const l of Object.values(lugares)) {
        const es = l === sel; l.abre = ir(l.abre, es && k > .6 ? 1 : 0, .32); if (l.abre > .002 && l.abre < .998) quiere = 1; const ab = l.abre * l.abre * (3 - 2 * l.abre);
        if (l.adentro) { if (l.id === 'launcher') l.adentro.visible = ab > .01; l.casco.position.y = ab * (l.id === 'tablon' ? .01 : l.vida ? 13 : 3); l.casco.visible = !(l.vida && l.id !== 'tablon' && ab > .97); }
        if (l.vida) { const V = l.vida; V.G.visible = ab > .01; if (V.G.visible) { if (!l.desde && ab > .75) l.desde = t; const s = quieto ? V.foto : l.desde ? (t - l.desde) % V.dura : 0; V.mover(s); if (es) texto = ab > .75 ? V.textos.filter(x => x[0] <= s).at(-1)[1] : ''; } } l.mat.uniforms.uLuz.value = ab * (l.adentro ? 1 : .35);
        let tapa = 0; if (sel && !es) { const dx = l.x - sel.x, dz = l.z - sel.z, d = dx * sx + dz * cx, lat = Math.abs(dx * cx - dz * sx); if (d > 2 && d < 44 && lat < 10) tapa = 1; }
        l.baja = ir(l.baja, tapa, .22); if (Math.abs(l.baja - tapa) > .004) quiere = 1; l.g.scale.y = 1 - .94 * suave(0, 1, l.baja); l.mat.uniforms.uApaga.value = es ? 0 : kk * .6;
      }
      // el lote: la grúa baja cada piso
      const o = suave(5.15, 5.98, p) * 6, tt = quieto ? 1 : t; plantas.forEach((m, n) => { const e = Math.min(1, Math.max(0, o - n)); m.visible = e > .01; m.position.y = .1 + n * 1.88 + (1 - e) * (1 - e) * 5; }); lote.alto = 12;
      pluma.rotation.y = -.55 + .1 * Math.sin(tt * .4) + suave(5, 6, p) * .12; const largo = 2.2 + .5 * Math.sin(p * 9); cable.position.set(5.2, 15, 0); cable.scale.y = largo; cable.rotation.z = ficha.rotation.z = Math.sin(tt * 1.25) * .035; ficha.position.set(5.2 + Math.sin(cable.rotation.z) * largo, 15 - largo, 0); ficha.scale.setScalar(.9);
      for (const a of anim) a(quieto ? 3 : t); if (sel?.adentro && sel.abre > .01) sombrearCuarto(sel); gl.render(escena, cam);
    }
  };
}
