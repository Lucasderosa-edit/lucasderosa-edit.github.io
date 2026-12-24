/* Trabajos, servicios y la toma del visitante. */
(() => {
  const D = window.DATOS, $ = i => document.getElementById(i), reel = k => `media/reels/${k}.mp4`, tapaDe = k => `media/tapas/${k}.jpg`;
  const crea = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const alVer = (el, f, m = .25) => new IntersectionObserver(e => f(e[e.length - 1].isIntersecting), { threshold: m }).observe(el);
  const play = v => { const p = v.play(); if (p) p.catch(() => {}); };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Trabajos ----------
  const lista = [], GIRO = [-2.2, 1.4, -1, 2.4, -1.7, 1.1, -2.6], SALTO = [6, -10, 12, -4, 9, -12, 3];
  D.clientes.forEach(c => {
    const li = crea('li'), q = crea('div', 'quien'), fila = crea('div', 'tapas'); fila.style.setProperty('--n', c.r.length);
    q.append(crea('b', '', c.n), crea('span', '', c.q));
    c.r.forEach(k => {
      const b = crea('button', 'tapa-r'), im = crea('img'); b.type = 'button';
      const z = lista.length; b.style.setProperty('--g', GIRO[z % 7] + 'deg'); b.style.setProperty('--y', SALTO[(z * 3) % 7] + 'px'); im.src = tapaDe(k); im.alt = ''; im.loading = 'lazy'; im.width = 360; im.height = 640; b.append(im, crea('span', 'ver', 'Ver completo'));
      b.setAttribute('aria-label', `Ver el reel de ${c.n}: ${D.reels[k].t}`);
      let v = null, t = 0;
      const entra = () => { t = setTimeout(() => {
        if (!v) { v = crea('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto'; v.src = reel(k); v.tabIndex = -1; v.addEventListener('playing', () => b.classList.add('anda')); b.append(v); }
        if (!quieto) play(v);
      }, 90); };
      const sale = () => { clearTimeout(t); if (v) { v.pause(); b.classList.remove('anda'); } };
      if (matchMedia('(hover:hover)').matches) { b.addEventListener('pointerenter', entra); b.addEventListener('pointerleave', sale); b.addEventListener('focus', entra); b.addEventListener('blur', sale); }
      b.addEventListener('click', () => { sale(); abrir(k); });
      fila.append(b); lista.push({ k, c });
    });
    li.append(q, fila); $('gente').append(li);
  });

  // cada nombre ocupa todo el espacio que le dejan sus reels
  function nombresGrandes() {
    const ch = innerWidth <= 760;
    [...$('gente').children].forEach(li => {
      const b = li.querySelector('b'), f = li.querySelector('.tapas'); b.style.fontSize = '100px';
      const libre = ch ? li.clientWidth : li.clientWidth - f.offsetWidth - innerWidth * .025;
      b.style.fontSize = Math.min(libre / b.offsetWidth * 98, innerWidth * (ch ? .3 : .19)) + 'px';
    });
  }
  document.fonts.load('800 40px "Host Grotesk"').then(nombresGrandes, nombresGrandes); addEventListener('resize', nombresGrandes);

  // ---------- Reel a pantalla completa ----------
  const cine = $('cine'), vr = $('reel'), barra = $('cineBarra'); let n = 0, vuelve = null;
  function mostrar(i) {
    n = (i + lista.length) % lista.length; const { k, c } = lista[n];
    vr.poster = tapaDe(k); vr.src = reel(k); play(vr);
    $('cineN').textContent = `${c.n}, ${c.q[0].toLowerCase() + c.q.slice(1)}`; $('cineH').textContent = D.reels[k].t;
    $('cineR').textContent = c.n === '181keepers' ? 'La cuenta hizo 839 mil visualizaciones en 90 días, casi todas orgánicas.' : '';
  }
  function abrir(k) {
    vuelve = document.activeElement; window.CINE = true; window.pausaMultitud && window.pausaMultitud(); demo.pause();
    if (!cine.open) cine.showModal(); document.documentElement.style.overflow = 'hidden'; mostrar(lista.findIndex(x => x.k === k)); $('cineX').focus({ focusVisible: false });
  }
  window.abrirReel = abrir;
  cine.addEventListener('close', () => { vr.pause(); vr.removeAttribute('src'); vr.load(); document.documentElement.style.overflow = ''; window.CINE = false; window.pausaMultitud && window.pausaMultitud(); if (seVe && !quieto) play(demo); if (vuelve && vuelve.focus) vuelve.focus({ preventScroll: true }); });
  $('cineX').onclick = () => cine.close(); $('cineAnt').onclick = () => mostrar(n - 1); $('cineSig').onclick = () => mostrar(n + 1);
  $('cinePlay').onclick = () => vr.paused ? play(vr) : vr.pause();
  vr.addEventListener('play', () => { $('cinePlay').classList.add('anda'); $('cinePlay').setAttribute('aria-label', 'Pausar'); });
  vr.addEventListener('pause', () => { $('cinePlay').classList.remove('anda'); $('cinePlay').setAttribute('aria-label', 'Reproducir'); });
  vr.addEventListener('timeupdate', () => { if (vr.duration) barra.value = vr.currentTime / vr.duration * 1000; });
  barra.addEventListener('input', () => { if (vr.duration) vr.currentTime = barra.value / 1000 * vr.duration; });
  cine.addEventListener('keydown', e => { if (e.target === barra) return; if (e.key === 'ArrowRight') mostrar(n + 1); if (e.key === 'ArrowLeft') mostrar(n - 1); });

  // ---------- Qué hago ----------
  const demo = $('demo'), deQuien = k => lista.find(x => x.k === k).c.n; let hoy = null, seVe = false;
  const filas = Object.entries(D.hago).map(([id, h]) => {
    const li = crea('li'), b = crea('button', 'servicio'), t = crea('span', 'st'); b.type = 'button'; b.dataset.s = id;
    t.append(crea('b', '', h.t), crea('span', '', h.p)); b.append(t, crea('em')); b.onclick = () => servicio(id); li.append(b); $('servicios').append(li); return b;
  });
  function servicio(id) {
    if (id === hoy) return; hoy = id; const h = D.hago[id];
    filas.forEach(b => { const si = b.dataset.s === id; b.setAttribute('aria-pressed', si); b.lastElementChild.textContent = si ? 'Viendo ejemplo' : 'Ver ejemplo'; });
    $('demoDe').textContent = deQuien(h.v); demo.poster = tapaDe(h.v); demo.src = reel(h.v); if (h.a) demo.currentTime = h.a; if (seVe && !quieto) play(demo);
    if (innerWidth <= 760 && listo) document.querySelector('.ejemplo').scrollIntoView({ block: 'center' });
  }
  let listo = false; servicio('contenido'); listo = true;
  demo.addEventListener('timeupdate', () => { const h = D.hago[hoy]; if (demo.currentTime >= h.b) demo.currentTime = h.a; });
  $('demoVer').onclick = () => abrir(D.hago[hoy].v);
  alVer(demo, v => { seVe = v; if (v && !quieto && !window.CINE) play(demo); else demo.pause(); });

  // ---------- Ahora vos ----------
  const cam = $('camara'), yo = $('yo'), apunta = $('apunta'), cuenta = $('cuenta'), aviso = $('aviso'), acc = $('acciones'), tapon = $('tapon');
  const TOTAL = 15, GUIA = [[0, 'Quién sos'], [5, 'A quién ayudás'], [10, 'Qué les cambia']];
  let flujo = null, toma = 0, url = null, nivel = [], ac = null, an = null, parar = null, dosV = null, corriendo = 0;
  const pon = x => { apunta.replaceChildren(crea('span', '', x)); };
  const botones = l => acc.replaceChildren(...l.map(([t, f, c]) => { const b = crea('button', 'boton' + (c ? ' ' + c : ''), t); b.type = 'button'; b.onclick = f; return b; }));
  const estado = s => { cam.dataset.estado = s; };
  pon('Tu cara va acá');
  $('prender').onclick = prenderCam;
  async function prenderCam() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { aviso.textContent = 'Este navegador no deja grabar desde acá. Probá con Chrome o Safari actualizados.'; return; }
    aviso.textContent = 'El navegador te va a pedir permiso para la cámara y el micrófono.';
    try { flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { aviso.textContent = e.name === 'NotAllowedError' ? 'La cámara quedó bloqueada. Habilitala desde el ícono de la barra de direcciones y volvé a tocar el botón.' : e.name === 'NotFoundError' ? 'No encontré una cámara en este dispositivo. Probá desde el celular.' : 'No pude abrir la cámara. Fijate que no la esté usando otro programa.'; return; }
    lista2();
  }
  function lista2() {
    limpiar(); yo.srcObject = flujo; yo.muted = true; yo.className = 'espejo ve'; play(yo); estado('lista'); pon('Ojos en el lente');
    aviso.textContent = 'Poné los ojos a la altura de las marcas de arriba. Vas a ver tres pistas, una cada cinco segundos.'; $('reloj').textContent = `Toma ${toma + 1}`;
    botones([['Grabar 15 segundos', grabar], ['Apagar la cámara', soltar]]);
  }
  function soltar() { if (flujo) flujo.getTracks().forEach(t => t.stop()); flujo = null; if (cam.dataset.estado !== 'editada') { yo.className = ''; yo.srcObject = null; estado('apagada'); pon('Tu cara va acá'); botones([['Prender mi cámara', prenderCam]]); aviso.textContent = ''; } }
  function limpiar() { corriendo++; if (dosV) { dosV.forEach(v => { v.pause(); v.remove(); }); dosV = null; } }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function grabar() {
    const id = ++corriendo; botones([]); aviso.textContent = ''; toma++;
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); } ac.resume();
    an = ac.createAnalyser(); an.fftSize = 1024; const fu = ac.createMediaStreamSource(flujo); fu.connect(an);
    for (const c of [3, 2, 1]) { cuenta.textContent = c; await espera(750); if (id !== corriendo) return; } cuenta.textContent = '';
    const tipo = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(flujo, tipo ? { mimeType: tipo, videoBitsPerSecond: 3500000 } : undefined), partes = []; rec.ondataavailable = e => e.data.size && partes.push(e.data);
    const fin = new Promise(r => { rec.onstop = r; }); rec.start(); estado('grabando'); nivel = []; const t0 = performance.now(), dat = new Float32Array(1024); let vivo = true;
    parar = () => { vivo = false; }; botones([['Listo, cortar', () => parar()]]);
    await new Promise(r => { const iv = setInterval(() => {
      const t = (performance.now() - t0) / 1000; an.getFloatTimeDomainData(dat); let s = 0; for (const v of dat) s += v * v; const rms = Math.sqrt(s / dat.length); nivel.push([t, rms]);
      $('nivel').style.transform = `scaleX(${Math.min(1, rms * 9)})`; $('reloj').textContent = `Quedan ${Math.max(0, Math.ceil(TOTAL - t))}`;
      const g = GUIA.filter(x => x[0] <= t).pop()[1]; if (apunta.textContent !== g) pon(g);
      if (t >= TOTAL || !vivo) { clearInterval(iv); r(); } }, 50); });
    const dura = (performance.now() - t0) / 1000; rec.stop(); await fin; fu.disconnect(); $('nivel').style.transform = '';
    const blob = new Blob(partes, { type: rec.mimeType || tipo || 'video/webm' }); if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(blob);
    await editar(blob, dura);
  }
  // busca dónde hay voz y descarta los silencios largos
  function tramos(N, dura) {
    if (!N.length) return [[0, dura]]; const o = N.map(x => x[1]).sort((a, b) => a - b), piso = o[Math.floor(o.length * .12)], techo = o[Math.floor(o.length * .92)], u = Math.max(.006, piso + (techo - piso) * .16), S = [];
    if (techo < .008) return [];
    N.forEach(([t, v]) => { if (v < u) return; const a = Math.max(0, t - .12), b = Math.min(dura, t + .2); const l = S[S.length - 1]; if (l && a - l[1] < .16) l[1] = b; else S.push([a, b]); });
    return S.filter(s => s[1] - s[0] > .3);
  }
  window.TRAMOS = tramos;
  async function editar(blob, dura) {
    estado('editando'); pon('Editando'); botones([]); const S = tramos(nivel, dura), hubo = S.length > 0, T = hubo ? S : [[0, dura]];
    const habla = T.reduce((a, s) => a + s[1] - s[0], 0), sobra = Math.max(0, dura - habla);
    soltarSolo(); yo.className = ''; yo.srcObject = null;
    const nueva = async () => { const v = crea('video'); v.playsInline = true; v.preload = 'auto'; v.src = url; cam.insertBefore(v, cam.firstChild); await new Promise(r => { v.onloadedmetadata = r; v.onerror = r; setTimeout(r, 4000); });
      if (!isFinite(v.duration)) { await new Promise(r => { v.ondurationchange = () => { if (isFinite(v.duration)) r(); }; v.currentTime = 1e7; setTimeout(r, 2500); }); } return v; };
    dosV = [await nueva(), await nueva()];
    const mia = await nueva(); mia.muted = mia.loop = true; mia.remove(); mia.currentTime = T[0][0]; play(mia); window.MITOMA = mia;
    estado('editada'); aviso.textContent = !hubo ? 'No te escuché. Fijate que el micrófono esté habilitado y hacé otra toma.' : `Hablaste ${coma(habla)} de ${coma(dura)} segundos. Saqué ${coma(sobra)} de silencio en ${T.length} ${T.length === 1 ? 'tramo' : 'cortes'}, y acerqué la cámara en cada corte.`;
    const baja = () => { const a = crea('a'); a.href = url; a.download = `mi-toma.${/mp4/.test(blob.type) ? 'mp4' : 'webm'}`; a.click(); };
    botones([['Verla de nuevo', () => pasar(T)], ['Verme en la portada', () => { cortarToma(); $('inicio').scrollIntoView(); }], ['Grabar otra', otra], ['Descargar el original', baja]]);
    ficha(); pasar(T);
  }
  const coma = x => x.toFixed(1).replace('.', ',').replace(',0', '');
  function soltarSolo() { if (flujo) flujo.getTracks().forEach(t => t.stop()); flujo = null; }
  function cortarToma() { corriendo++; if (dosV) dosV.forEach(v => v.pause()); }
  async function otra() { limpiar(); await prenderCam(); }
  let yoN = '', yoQ = '';
  function ficha() {
    if ($('ficha')) return; const f = crea('div', 'nombre'); f.id = 'ficha';
    [['Tu nombre', v => { yoN = v; }], ['A qué te dedicás', v => { yoQ = v; }]].forEach(([t, g]) => { const l = crea('label', '', t), i = crea('input'); i.type = 'text'; i.maxLength = 28; i.autocomplete = 'off'; i.oninput = () => { g(i.value.trim()); titulo(); }; l.append(i); f.append(l); });
    aviso.after(f);
  }
  function titulo() { apunta.replaceChildren(); if (yoN) apunta.append(crea('span', '', yoN)); if (yoQ) apunta.append(crea('small', '', yoQ)); }
  // dos videos que se turnan para que el corte no tenga saltos
  async function pasar(T) {
    const id = ++corriendo; titulo(); const Z = [1, 1.22, 1.08, 1.3]; let a = 0;
    const lleva = (v, t) => new Promise(r => { if (Math.abs(v.currentTime - t) < .02) return r(); v.onseeked = r; v.currentTime = t; setTimeout(r, 1500); });
    dosV.forEach(v => { v.pause(); v.className = ''; }); await lleva(dosV[0], T[0][0]);
    for (let i = 0; i < T.length; i++) {
      if (id !== corriendo) return; const v = dosV[a], o = dosV[1 - a]; v.style.transform = `scaleX(-1) scale(${Z[i % 4]})`; v.style.transformOrigin = '50% 36%';
      const sig = T[i + 1]; const prep = sig ? (async () => { await espera(120); o.pause(); await lleva(o, sig[0]); })() : null;
      try { await v.play(); } catch (e) { return; } v.className = 've'; o.className = '';
      if (i && !quieto) { tapon.animate([{ opacity: .5 }, { opacity: 0 }], { duration: 130 }); }
      await new Promise(r => { (function m() { if (id !== corriendo || v.currentTime >= T[i][1] || v.ended) return r(); requestAnimationFrame(m); })(); });
      if (id !== corriendo) { v.pause(); return; } if (prep) await prep; v.pause(); a = 1 - a;
    }
  }
  alVer($('toma'), v => { if (!v && cam.dataset.estado === 'editada') cortarToma(); }, .02);
  addEventListener('pagehide', soltarSolo);
})();
