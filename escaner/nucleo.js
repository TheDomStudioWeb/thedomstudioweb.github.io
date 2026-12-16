/* =====================================================================
   DOMino Escáner — utilidades
   
   ===================================================================== */
(function () {
  'use strict';

  const DS = {};

  /** Escapa texto para insertarlo en HTML (evita que un nombre con < o ' rompa la página). */
  DS.esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** $ 1.234.567 */
  DS.money = (n) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Number(n) || 0);
  /** $12,3M / $850K — para ejes y etiquetas cortas */
  DS.moneyShort = (n) => {
    n = Number(n) || 0;
    const a = Math.abs(n);
    if (a >= 1e6) return '$' + (n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + 'M';
    if (a >= 1e3) return '$' + Math.round(n / 1e3).toLocaleString('es-AR') + 'K';
    return '$' + Math.round(n);
  };

  /** Fecha local YYYY-MM-DD (no UTC: evita que después de las 21 hs "hoy" sea mañana). */
  DS.hoyISO = (d = new Date()) => {
    const z = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  };
  DS.fechaCorta = (iso) => {
    if (!iso) return '';
    const s = String(iso).split('T')[0].split('-');
    return s.length === 3 ? `${s[2]}/${s[1]}` : String(iso);
  };
  DS.fechaLarga = (iso) => {
    if (!iso) return '';
    const s = String(iso).split('T')[0].split('-');
    return s.length === 3 ? `${s[2]}/${s[1]}/${s[0]}` : String(iso);
  };

  /* ── Toast ─────────────────────────────────────────────────────── */
  let host;
  DS.toast = (msg, tipo = '', ms = 2600) => {
    if (!host) { host = document.createElement('div'); host.className = 'ds-toast-host'; document.body.appendChild(host); }
    const t = document.createElement('div');
    t.className = 'ds-toast ' + tipo;
    t.textContent = msg;
    host.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 320); }, ms);
    return t; // para poder sacarlo antes (por ejemplo, un «Guardando…»)
  };

  /* ── Guardar / compartir archivos ──────────────────────────────────
     Funciona en: navegador (descarga), iPhone (hoja de compartir) y la
     APK de Android Studio, que debe exponer:
        window.DSAndroid.saveFile(base64, nombre, mime)   → guarda en Descargas
        window.DSAndroid.shareFile(base64, nombre, mime)  → abre "Compartir"
     (opcional; si no existe, se usa el método web) */
  const blobToBase64 = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });

  DS.esApp = () => !!(window.DSAndroid && window.DSAndroid.saveFile);
  // Versión de la app Android instalada (desde la 2.2 la da el puente; antes, solo el user agent)
  DS.appVersion = () => {
    try { if (window.DSAndroid && window.DSAndroid.appVersion) return String(window.DSAndroid.appVersion()); } catch (e) {}
    const m = navigator.userAgent.match(/X5CuyoApp\/([\d.]+)/); return m ? m[1] : null;
  };
  // ¿La app instalada es anterior a la 2.2? (no puede pedir la ubicación ni actualizarse sola)
  DS.appVieja = () => { const v = DS.appVersion(); if (!v) return false; const p = v.split(/[ .(]/).map(Number); return p[0] < 2 || (p[0] === 2 && (p[1] || 0) < 2); };

  DS.guardarArchivo = async (blob, nombre) => {
    const mime = blob.type || 'application/octet-stream';
    if (DS.esApp()) {
      window.DSAndroid.saveFile(await blobToBase64(blob), nombre, mime);
      return 'app';
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nombre; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'descarga';
  };

  DS.puedeCompartir = (blob, nombre) => {
    if (window.DSAndroid && window.DSAndroid.shareFile) return true;
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File([blob], nombre, { type: blob.type })] })); }
    catch (e) { return false; }
  };

  DS.compartirArchivo = async (blob, nombre, texto = '') => {
    if (window.DSAndroid && window.DSAndroid.shareFile) {
      window.DSAndroid.shareFile(await blobToBase64(blob), nombre, blob.type);
      return true;
    }
    const file = new File([blob], nombre, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: nombre, text: texto }); return true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
    await DS.guardarArchivo(blob, nombre);
    return true;
  };

  /* ── Imágenes ──────────────────────────────────────────────────── */
  /** Carga un File/Blob como <img>, respetando la orientación EXIF. */
  DS.cargarImagen = (file) => new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { res(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = (e) => { URL.revokeObjectURL(url); rej(e); };
    img.src = url;
  });

  /** Reduce una foto a un lado máximo y la devuelve como JPEG (Blob). */
  DS.comprimir = async (fileOrImg, maxLado = 1800, calidad = 0.82) => {
    const img = fileOrImg instanceof HTMLImageElement || fileOrImg instanceof HTMLCanvasElement ? fileOrImg : await DS.cargarImagen(fileOrImg);
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const k = Math.min(1, maxLado / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', calidad));
    return { blob, width: c.width, height: c.height };
  };

  /** Nombre de archivo seguro: "Juan Pérez" → "Juan_Perez" */
  DS.slug = (s) => String(s || 'archivo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '_').replace(/^_+|_+$/g, '') || 'archivo';

  /* ── Service worker (registro único para todas las páginas) ─────── */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').then(reg => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          nw && nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              DS.toast('Hay una versión nueva. Se aplicará al volver a abrir.', '', 4000);
            }
          });
        });
      }).catch(() => {});
    });
  }

  window.DS = DS;
})();

/* Hubbie: asistente de voz flotante (solo celular). Se carga una vez por página. */
(function () {
  try {
    if (document.querySelector('script[data-hubbie]')) return;
    var src = (document.currentScript && document.currentScript.src) || '';
    var dir = src.slice(0, src.lastIndexOf('/') + 1);
    var s = document.createElement('script'); s.src = dir + 'hubbie/flotante.js?v=7'; s.defer = true; s.setAttribute('data-hubbie', '1');
    (document.body || document.documentElement).appendChild(s);
  } catch (e) {}
})();
