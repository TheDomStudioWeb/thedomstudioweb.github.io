// Une el scroll, los barrios y las fichas de cada proyecto. Los textos de los proyectos salen de proyectos.json (copia del catálogo de la tienda).
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], raiz = document.documentElement;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const wa = t => 'https://wa.me/5492613431216?text=' + encodeURIComponent(t), fuera = 'target="_blank" rel="noopener"';
const obra = $('#obra'), lienzo = $('#c'), paneles = $$('.panel'), N = paneles.length, ficha = $('#ficha'), calmo = matchMedia('(prefers-reduced-motion: reduce)');
let ciudad = null, lista = false, cargando = null, meta = 0, p = 0, activo = -1, giro = 0, giroMeta = 0, abierto = null, scrollAlAbrir = 0;

$('#planes').innerHTML = [['Presencia', 'Su vitrina digital.', ['Diseño de estética premium', 'Pensada primero para el celular', 'Formularios de captura de consultas', 'Enlace directo a su WhatsApp']], ['Comercio', 'Su sucursal digital, abierta las 24 horas.', ['Catálogo que crece con usted', 'Cobro integrado', 'Cotizador automático', 'Estrategias de venta cruzada']], ['Potencia', 'Aplicaciones a la medida de su estructura.', ['Hubs de gestión comercial', 'Calculadoras, simuladores y portales', 'Agendas, turnos y asistentes', 'Conexión con sus sistemas']]]
  .map(([n, b, l]) => `<div class="plan"><div><h3>${n}</h3><p>${b}</p></div><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul><a class="btn" href="${wa(`Hola Daniel, quiero consultar por el Paquete ${n}.`)}" ${fuera}>Consultar</a></div>`).join('');

const proyectos = await (await fetch('ciudad/proyectos.json')).json(), porId = Object.fromEntries(proyectos.map(x => [x.id, x]));
const corto = n => n.replace(/^DOMino |:.*$/g, ''), esObra = a => a.modelo === 'pronto', BARRIO = { centros: 2, herramientas: 3, apps: 4 };
const orden = ['centros', 'herramientas', 'apps'].flatMap(g => proyectos.filter(a => a.gondola === g));
const letras = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'], num = n => letras[n] || n, May = t => t[0].toUpperCase() + t.slice(1);
const nG = proyectos.filter(a => a.gondola === 'herramientas' && a.modelo === 'gratis').length, nO = proyectos.filter(esObra).length;
$('#gratis').textContent = `${May(num(nG))} ya se usan gratis.`; $('#obras').textContent = `Hay ${num(nO)} proyectos en construcción.`;
const icono = a => a.icono ? `<img src="${esc(a.icono)}" alt="">` : `<span class="mono" aria-hidden="true">${esc(a.monograma || a.nombre[0])}</span>`;
const GRUPOS = [['centros', 'Centros de gestión'], ['herramientas', 'Herramientas'], ['apps', 'Aplicaciones']], puntos = await fetch('ciudad/dibujos/puntos.json').then(r => r.json()).catch(() => ({}));
$('#guia').innerHTML = GRUPOS.map(([g, t]) => `<h2>${t}</h2><div class="lamina" aria-hidden="true"><img src="ciudad/dibujos/${g}.webp" alt="" loading="lazy" width="1200" height="800">${Object.entries(puntos[g] || {}).map(([id, [x, y, w, h]]) => `<button tabindex="-1" data-abre="${esc(id)}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"></button>`).join('')}</div><div class="guia">${proyectos.filter(a => a.gondola === g).map(a => `<button data-abre="${esc(a.id)}">${icono(a)}<span><b>${esc(a.nombre)}</b><small>${esc(a.bajada)}${esObra(a) ? '. En construcción' : ''}</small></span></button>`).join('')}</div>`).join('');
const rotulos = [...proyectos.map(a => [a.id, corto(a.nombre), esObra(a)])].map(([id, t, o]) => { const b = document.createElement('button'); b.textContent = t; b.dataset.abre = id; b.hidden = true; if (o) b.className = 'en-obra'; $('#rotulos').append(b); return { id, b, o }; });

// ---------- ficha de un edificio ----------
function pintarFicha(id) { armarFicha(id); if (lista) ficha.insertAdjacentHTML('afterbegin', `<img class="dibujo" src="ciudad/dibujos/${esc(id)}.webp" alt="">`); }
const EJEMPLO = { claudio: 'cla', simulador: 'sim' }, tienda = id => 'https://domstore.web.app/#/app/' + encodeURIComponent(id);
const verFotos = a => a.fotos?.length ? `<div class="fotos">${a.fotos.map((f, i) => `<img src="${esc(f)}" alt="Captura ${i + 1} de ${esc(a.nombre)}" loading="lazy">`).join('')}</div>` : '';
function armarFicha(id) {
  if (id === 'estudio') { ficha.innerHTML = `<h2>El estudio</h2><p>Cada piso muestra una parte del sistema que armamos para un negocio. Pruébelas con datos de ejemplo.</p><div class="acts"><button class="btn lleno" data-demo="hub">Hub comercial</button><button class="btn" data-demo="cal">Agenda</button><button class="btn" data-demo="cla">Claudio</button></div><div class="pasa"><button data-volver>Volver a la ciudad</button></div>`; return; }
  const a = porId[id], b = [];
  if (esObra(a)) b.push(`<a class="btn lleno" href="${esc(wa(`Hola Daniel, avisame cuando esté ${a.nombre}.`))}" ${fuera}>Pedir aviso cuando abra</a>`);
  else {
    // las demos se abren directo; las aplicaciones y descargas pasan por la tienda, que pide ingresar con Google
    if (EJEMPLO[id]) b.push(`<button class="btn lleno" data-demo="${EJEMPLO[id]}">Probar un ejemplo</button>`);
    else if (a.url) b.push(a.modelo === 'centro' ? `<a class="btn lleno" href="${esc(a.url)}" ${fuera}>Probar la demo</a>` : `<a class="btn lleno" href="${tienda(id)}" ${fuera}>${a.tipo === 'apk' ? 'Descargar desde la DOM Store' : 'Abrir en la DOM Store'}</a>`);
    if (a.modelo === 'centro') b.push(`<a class="btn${b.length ? '' : ' lleno'}" href="${esc(wa(`Hola Daniel, quiero consultar por ${a.nombre}.`))}" ${fuera}>Consultar</a>`); }
  ficha.innerHTML = `<div class="cab2">${icono(a)}<div><h2>${esc(a.nombre)}</h2><p class="baja">${esc(a.bajada)}</p></div></div>${esObra(a) ? '<p class="obra-si">En construcción</p>' : `<p class="precio">${esc(a.precio)}</p>`}<div class="acts">${b.join('')}</div>${verFotos(a)}<p>${esc(a.descripcion)}</p><ul>${(a.incluye || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>${a.aviso ? `<p class="chico">${esc(a.aviso)}</p>` : ''}<p class="chico">${a.modelo === 'centro' || esObra(a) ? `<a href="${tienda(id)}" ${fuera}>Ver en la DOM Store</a> (se ingresa con Google)` : 'En la DOM Store se ingresa con su cuenta de Google.'}</p><div class="pasa"><button data-volver>Volver a la ciudad</button><button data-sigue>Siguiente edificio</button></div>`;
}
function abrir(id) {
  if (id !== 'estudio' && !porId[id]) return; const antes = abierto; abierto = id; pintarFicha(id); ficha.hidden = false; ficha.scrollTop = 0; raiz.classList.add('con-ficha');
  if (!lista) { const i = id === 'estudio' ? 1 : BARRIO[porId[id].gondola]; if (scrollY > obra.offsetHeight - innerHeight || (activo !== i && !(activo === 5 && esObra(porId[id] || {})))) { scrollTo({ top: i * paso(), behavior: 'instant' }); meta = p = i; } }
  scrollAlAbrir = scrollY; ciudad?.elegir(id); if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id); if (!antes) ficha.querySelector('button,a')?.focus({ preventScroll: true }); despertar();
}
function cerrar() { if (!abierto) return; const id = abierto; abierto = null; ficha.hidden = true; raiz.classList.remove('con-ficha'); ciudad?.elegir(null); history.replaceState(null, '', location.pathname + location.search); despertar(); (lista ? $(`#guia [data-abre="${id}"]`) : null)?.focus({ preventScroll: true }); }

// ---------- recorrido ----------
const paso = () => (obra.offsetHeight - innerHeight) / (N - 1), ir = i => { cerrar(); scrollTo({ top: i * paso(), behavior: calmo.matches ? 'instant' : 'smooth' }); };
const leer = () => { if (lista) return; if (abierto && Math.abs(scrollY - scrollAlAbrir) > 140) cerrar(); meta = Math.min(N - 1, Math.max(0, scrollY / paso())); despertar(); };
function mostrar(i) { if (i === activo) return; activo = i; paneles.forEach((e, k) => e.classList.toggle('on', k === i)); $$('.mapa button').forEach(b => b.setAttribute('aria-current', +b.dataset.ir === i)); }
function rotular() {
  const quieto = Math.abs(p - activo) < .3 && !abierto, puestos = [];
  const ver = rotulos.filter(r => { const g = BARRIO[porId[r.id].gondola], si = quieto && ciudad.lugares[r.id] && (activo === g || (activo === 5 && r.o)); r.b.hidden = !si; if (si) [r.x, r.y] = ciudad.enPantalla(r.id); return si; });
  for (const r of ver) { r.w = r.b.offsetWidth; r.h = r.b.offsetHeight; }
  // de adelante hacia atrás; si dos carteles se pisan, el de atrás sube
  for (const r of ver.sort((a, b) => b.y - a.y)) { const x = Math.min(innerWidth - r.w - 4, Math.max(4, r.x - r.w / 2)); let y = r.y - r.h; for (let n = 0; n < 12; n++) { const c = puestos.find(q => x < q.x + q.w + 3 && x + r.w + 3 > q.x && y < q.y + q.h + 3 && y + r.h + 3 > q.y); if (!c) break; y = c.y - r.h - 4; } y = Math.max(4, y); puestos.push({ x, y, w: r.w, h: r.h }); r.b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; }
}
function enLista(si) { lista = si; raiz.classList.toggle('en-lista', si); $('#carga').hidden = true; cerrar(); scrollTo(0, 0); if (!si) medir(); }

// ---------- calidad: se mide cuánto tarda el equipo en dibujar y se elige sola; también se puede fijar a mano ----------
const ESCALONES = [[2, 2], [2, 1.5], [1, 1.25], [1, 1]], NOMBRES = { auto: 'Automática', 2: 'Completa', 1: 'Liviana', 0: 'Dibujada' };
let fijada = 'auto', escalon = 0; try { fijada = localStorage.getItem('calidad') || 'auto'; } catch {} if (!(fijada in NOMBRES)) fijada = 'auto';
function subirA(i) { escalon = i; const [n, d] = ESCALONES[i]; nitidez = Math.min(devicePixelRatio || 1, d); ciudad.calidad(n); medir(); }
function contar(extra = '') { const n = lista ? 0 : ESCALONES[escalon][0]; $$('[data-cal]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cal === fijada)); $('#cal-dice').textContent = (fijada === 'auto' ? `Elegimos la versión ${NOMBRES[n].toLowerCase()} para este equipo.` : `Está viendo la versión ${NOMBRES[n].toLowerCase()}.`) + extra; $('#aviso-dib').hidden = !lista; }
async function levantar() { if (ciudad) return true; $('#carga').hidden = false;
  return cargando ||= (async () => { try { const { crearCiudad } = await import('./ciudad.js'); ciudad = await crearCiudad(lienzo, proyectos, { quieto: calmo.matches }); ciudad.iconos.then(() => despertar()); lienzo.addEventListener('webglcontextlost', () => { ciudad = null; cargando = null; enLista(true); contar(); }); return true; } catch (error) { console.warn('Sin 3D, va la versión dibujada:', error); cargando = null; return false; } })(); }
async function aplicarCalidad() {
  if (fijada === '0') { enLista(true); return contar(); }
  const flojo = navigator.connection?.saveData || (navigator.deviceMemory || 8) <= 2;
  if (fijada === 'auto' && flojo && !ciudad) { enLista(true); return contar(); }
  if (!await levantar()) { enLista(true); return contar(' Este navegador no pudo abrir el 3D.'); }
  if (lista) enLista(false); $('#carga').hidden = true;
  if (fijada !== 'auto') { subirA(fijada === '2' ? 0 : 2); return contar(); }
  for (let i = 0; i < ESCALONES.length; i++) { subirA(i); const ms = ciudad.probar(); if (ms < (i < 2 ? 21 : 32)) { despertar(); return contar(); } if (i < 2 && ms > 90) i = 1; }
  enLista(true); contar();
}

let nitidez = Math.min(devicePixelRatio || 1, 2), ultimo = 0, lentos = 0, cuadros = 0, pedido = 0, vivo = 0, anchoPrev = 0, leyenda = '';
function medir() { if (ciudad && !lista) ciudad.medir($('#escena').clientWidth, $('#escena').clientHeight, nitidez); leer(); }
function despertar(ms = 900) { vivo = performance.now() + ms; if (!pedido && !lista) { ultimo = 0; pedido = requestAnimationFrame(cuadro); } }
function cuadro(t) {
  pedido = 0; if (lista || !ciudad) return; const dt = ultimo ? Math.min(100, t - ultimo) : 16;
  if (ultimo && document.hasFocus()) { cuadros++; if (t - ultimo > 45) lentos++; if (cuadros >= 50) { if (lentos > 30 && fijada === 'auto') { if (escalon < ESCALONES.length - 1) { subirA(escalon + 1); contar(); } else { enLista(true); return contar(); } } cuadros = lentos = 0; } }   // si con el uso se pone lento, baja un escalón
  ultimo = t; p = calmo.matches ? Math.round(meta) : p + (meta - p) * (1 - Math.exp(-dt / 120)); if (Math.abs(meta - p) < .0008) p = meta; giro += (giroMeta - giro) * (1 - Math.exp(-dt / 110));
  mostrar(Math.round(p)); ciudad.ir(p); ciudad.girar(giro); ciudad.dibujar(t / 1000); rotular(); const dice = abierto ? ciudad.texto : ''; if (dice !== leyenda) { leyenda = dice; const e = $('#leyenda'); e.classList.toggle('on', !!dice); if (dice) e.textContent = dice; }
  const enVista = scrollY < obra.offsetHeight && !document.hidden && !$('dialog[open]');
  if (enVista && (!calmo.matches || p !== meta || t < vivo || ciudad.moviendo || Math.abs(giroMeta - giro) > .001)) pedido = requestAnimationFrame(cuadro);
}
addEventListener('scroll', leer, { passive: true }); document.addEventListener('visibilitychange', () => despertar());
addEventListener('resize', () => { if (innerWidth !== anchoPrev || innerWidth > 820) { anchoPrev = innerWidth; medir(); } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ir],[data-abre],[data-demo],[data-cerrar],[data-volver],[data-sigue]'); if (!b) return; const d = b.dataset;
  if (d.ir) ir(+d.ir); else if (d.abre) abrir(d.abre); else if (d.demo) $('#d-' + d.demo).showModal(); else if ('cerrar' in d) b.closest('dialog').close(); else if ('volver' in d) cerrar(); else abrir(orden[(orden.indexOf(porId[abierto]) + 1) % orden.length].id);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dialog[open]')) cerrar(); });
$$('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => despertar()); });
paneles.forEach((s, i) => s.addEventListener('focusin', () => { if (i !== activo) ir(i); }));
$('.logo').addEventListener('click', e => { e.preventDefault(); lista ? scrollTo(0, 0) : ir(0); }); document.addEventListener('click', e => { const b = e.target.closest('[data-cal]'); if (!b) return; fijada = b.dataset.cal; try { localStorage.setItem('calidad', fijada); } catch {} scrollTo({ top: 0, behavior: 'instant' }); aplicarCalidad(); });
// arrastrar gira la ciudad; tocar un edificio lo abre
let desde = null; lienzo.addEventListener('pointerdown', e => { desde = [e.clientX, e.clientY, giroMeta]; });
addEventListener('pointermove', e => { if (!desde) return; giroMeta = Math.max(-1.1, Math.min(1.1, desde[2] - (e.clientX - desde[0]) * .005)); despertar(); });
addEventListener('pointerup', e => { if (!desde) return; const toque = Math.hypot(e.clientX - desde[0], e.clientY - desde[1]) < 8; desde = null; giroMeta = 0; despertar(); if (!toque || !ciudad) return; const r = lienzo.getBoundingClientRect(), id = ciudad.tocar(e.clientX - r.left, e.clientY - r.top); if (id === 'lote') ir(6); else if (id && id !== abierto) abrir(id); else if (!id) cerrar(); });
addEventListener('pointercancel', () => { desde = null; giroMeta = 0; despertar(); });
document.addEventListener('error', e => { if (e.target.closest?.('.fotos')) e.target.remove(); }, true);
addEventListener('hashchange', () => { const id = location.hash.slice(1); id ? abrir(id) : cerrar(); });

mostrar(0); const pedidoInicial = location.hash.slice(1);
await aplicarCalidad();
if (pedidoInicial === 'estudio' || porId[pedidoInicial]) abrir(pedidoInicial); else if (pedidoInicial) document.getElementById(pedidoInicial)?.scrollIntoView();

// El precio y las capturas los manda la tienda: si se cambian en su Panel, acá se actualizan solos. Sin respuesta, queda la copia de proyectos.json.
import('https://domstore.web.app/catalogo.js').then(m => m.leerCatalogo()).then(l => {
  for (const x of l) { const a = porId[x.id]; if (!a) continue; if (x.precio) a.precio = x.precio.replace(/\btu (negocio|empresa)\b/g, 'su $1'); a.fotos = (x.fotos || []).filter(Boolean); }
  // si la ficha ya estaba abierta (por un enlace directo), se completa ahí mismo
  const precio = ficha.querySelector('.precio'); if (porId[abierto] && precio) precio.textContent = porId[abierto].precio;
  if (porId[abierto] && !ficha.querySelector('.fotos')) ficha.querySelector('.acts').insertAdjacentHTML('afterend', verFotos(porId[abierto]));
}).catch(e => console.warn('La tienda no respondió, sigue la copia propia:', e));
