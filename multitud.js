/* La portada: la gente de los videos cae y se apila arriba del título. Pasás el mouse y se agranda, tocás y se abre su video, la agarrás y la tirás. */
(() => {
  const D = window.DATOS, tapa = document.getElementById('inicio'), lienzo = document.getElementById('multitud'), h1 = tapa.querySelector('h1');
  const cx = lienzo.getContext('2d');
  const placa = document.getElementById('placa'), boton = document.getElementById('sonido'), teclas = document.getElementById('teclas');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MIO = 11; // este lugar queda libre para quien visita
  const gente = D.multitud.map(g => ({ ...g })); gente.splice(MIO, 0, { id: 'vos', n: 'Tu lugar', q: 'Grabate 15 segundos' });
  const TALLE = [1.24, .88, 1.02, .84, 1.12, .96, .86, 1, 1.1, 1.2, .84, 1.12, 1.08, .9, .98];
  const LUGAR = [1, 5, 9, 12, 7, 3, 14, 10, 4, 13, 0, 8, 6, 2, 11]; // de izquierda a derecha
  gente.forEach((g, i) => Object.assign(g, { i, reel: g.r, at: i < MIO ? i : i - 1, p: 0, x: 0, y: 0, vx: 0, vy: 0, r: 1, R: 1, a: 0, giro: ((i * 37) % 23 - 11) * .012, f2: i * 1.9, f3: i * 2.7, w: 0, vw: 0, dir: 0, casa: 0, dentro: false }));

  // video con todas las caras juntas
  const chica = Math.min(innerWidth, innerHeight) < 700 || (navigator.connection && navigator.connection.saveData);
  const tw = chica ? 240 : 400, th = chica ? 300 : 500;
  const video = document.createElement('video');
  video.muted = video.loop = video.playsInline = true; video.setAttribute('playsinline', ''); video.preload = 'auto';
  video.src = chica ? 'media/multitud-chica.mp4' : 'media/multitud.mp4';
  const foto = new Image(); foto.src = 'media/multitud.jpg';
  const arranca = () => { const p = video.play(); if (p) p.catch(() => {}); };
  if (!quieto) arranca();

  let W = 1, H = 1, dpr = 1, visible = true, encima = false, paseo = 0, pasoN = 0, act = 0, elegido = -1, piso = [], techo = 0;
  let raton = null, agarrada = null, desde = null, arrastro = false, resto = 0;
  const PASO = 6;

  // ---------- el suelo son las letras del título ----------
  function medir() {
    const antes = W; dpr = Math.min(devicePixelRatio || 1, chica ? 1.75 : 1.75);
    W = tapa.clientWidth; H = tapa.clientHeight; lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
    const o = tapa.getBoundingClientRect(), caja = h1.getBoundingClientRect(), y0 = Math.floor(caja.top - o.top - caja.height * .3), alto = Math.ceil(caja.height * 1.6);
    const c = document.createElement('canvas'); c.width = W; c.height = alto; const g = c.getContext('2d', { willReadFrequently: true }), est = getComputedStyle(h1);
    g.font = `${est.fontWeight} ${est.fontSize} ${est.fontFamily}`; const sube = g.measureText('D').fontBoundingBoxAscent, r = document.createRange(), w = document.createTreeWalker(h1, 4);
    while (w.nextNode()) for (let i = 0; i < w.currentNode.length; i++) {
      const l = w.currentNode.data[i]; if (!l.trim()) continue; r.setStart(w.currentNode, i); r.setEnd(w.currentNode, i + 1);
      const q = r.getBoundingClientRect(); g.fillText(l, q.left - o.left, q.top - o.top - y0 + sube);
    }
    const d = g.getImageData(0, 0, W, alto).data, fondo = caja.top - o.top + Math.min(caja.height, parseFloat(est.fontSize)) * .8; piso = [];
    for (let x = 0; x < W; x += PASO) { let y = 0; while (y < alto && d[(y * W + x) * 4 + 3] < 120) y++; piso.push(y < alto ? Math.min(y + y0, fondo) : fondo); }
    techo = document.getElementById('pista').getBoundingClientRect().bottom - o.top;
    const base = Math.sqrt(W * (Math.min(...piso) - techo) * (W < 700 ? .56 : .5) / gente.reduce((a, b, i) => a + TALLE[i] ** 2, 0) / Math.PI);
    gente.forEach((b, i) => { const k = base * TALLE[i]; b.r *= k / b.R; b.R = k; b.x *= W / antes; b.casa *= W / antes; });
  }
  // calcula dónde queda la pila y después la deja caer desde arriba
  function armar(caida) {
    const col = W < 700 ? 5 : 8;
    LUGAR.forEach((i, k) => { const b = gente[i]; b.r = b.R; b.x = ((k % col) + .5) / col * W + (Math.floor(k / col) % 2 ? .3 : -.1) * b.R; b.y = techo + b.R * .2 - Math.floor(k / col) * b.R * 2.3 + 60; b.vx = b.vy = 0; b.casa = b.x; b.dentro = false; });
    for (let i = 0; i < 720; i++) paso(1 / 120, true);
    gente.forEach(b => { b.vx = b.vy = b.w = b.vw = 0; b.a = b.giro; b.casa = b.x; b.dentro = !caida; });
    if (caida) LUGAR.forEach((i, k) => { const b = gente[i]; b.y -= H * .95 + (H - b.y) * .9 + (k * 53) % 170; });
  }

  // ---------- física: gravedad, choques y un poco de gelatina ----------
  function paso(h, seco) {
    const golpes = [];
    for (const b of gente) {
      b.ox = b.x; b.oy = b.y; b.firme = !seco && (b === agarrada && arrastro || encima && b.i === act);
      if (b === agarrada && arrastro) { b.vx = (raton.x - b.x) * 17; b.vy = (raton.y - b.y) * 17; }
      else if (b.firme) b.vx = b.vy = 0;
      else { b.vy += 2500 * h; if (seco) b.vx *= .8; else b.vx += (b.casa - b.x) * 5 * h; const v = Math.hypot(b.vx, b.vy); if (v > 2600) { b.vx *= 2600 / v; b.vy *= 2600 / v; } }
      b.x += b.vx * h; b.y += b.vy * h;
    }
    for (let it = 0; it < 8; it++) {
      for (let i = 0; i < gente.length; i++) for (let j = i + 1; j < gente.length; j++) {
        const a = gente[i], b = gente[j]; let dx = b.x - a.x, dy = b.y - a.y; const s = (a.r + b.r) * 1.015; if (Math.abs(dx) > s || Math.abs(dy) > s) continue;
        const d = Math.hypot(dx, dy) || .01; if (d >= s) continue; dx /= d; dy /= d;
        const wa = a.firme ? .0001 : 1 / (a.r * a.r), wb = b.firme ? .0001 : 1 / (b.r * b.r), fa = a.firme ? 0 : wa, fb = b.firme ? 0 : wb, t = fa + fb; if (!t) continue;
        const e = Math.min(s - d, 9); a.x -= dx * e * fa / t; a.y -= dy * e * fa / t; b.x += dx * e * fb / t; b.y += dy * e * fb / t;
        if (!it) golpes.push([a, b, dx, dy]);
      }
      for (const b of gente) {
        let hondo = 0, nx = 0, ny = -1; const i0 = Math.max(0, Math.ceil((b.x - b.r) / PASO)), i1 = Math.min(piso.length - 1, Math.floor((b.x + b.r) / PASO));
        for (let i = i0; i <= i1; i++) { const dx = b.x - i * PASO, q = Math.sqrt(Math.max(0, b.r * b.r - dx * dx)), m = b.y - (piso[i] - q); if (m > hondo) { hondo = m; nx = dx / b.r; ny = -q / b.r; } }
        if (hondo > 0) { if (ny > -.35) { ny = -.35; nx = Math.sign(nx) * .94; } const e = hondo * Math.max(.35, -ny); b.x += nx * e; b.y += ny * e; if (hondo > b.r * .6) b.y -= hondo * .5; if (!it) golpes.push([null, b, nx, ny]); }
        // techo: que nadie tape el menú ni la indicación
        const alto = techo + 6 + b.r * 1.06; if (b.dentro) { if (b.y < alto) { b.y = alto; if (!it) golpes.push([null, b, 0, 1]); } } else if (b.y > alto) b.dentro = !seco;
        const m = b.r + 4; if (b.x < m) { b.x = m; if (!it) golpes.push([null, b, 1, 0]); } if (b.x > W - m) { b.x = W - m; if (!it) golpes.push([null, b, -1, 0]); }
      }
    }
    for (const b of gente) { b.ax = b.vx; b.ay = b.vy; b.vx = (b.x - b.ox) / h; b.vy = (b.y - b.oy) / h; }
    for (const [a, b, nx, ny] of golpes) {
      const vn = (b.ax - (a ? a.ax : 0)) * nx + (b.ay - (a ? a.ay : 0)) * ny, tx = -ny, ty = nx, vt = (b.vx - (a ? a.vx : 0)) * tx + (b.vy - (a ? a.vy : 0)) * ty;
      if (!b.firme) { b.vx -= tx * vt * .05; b.vy -= ty * vt * .05; } if (a && !a.firme) { a.vx += tx * vt * .05; a.vy += ty * vt * .05; }
      if (vn < -170) {
        const e = -vn * (seco ? 0 : a ? .2 : .3); if (!b.firme) { b.vx += nx * e; b.vy += ny * e; } if (a && !a.firme) { a.vx -= nx * e; a.vy -= ny * e; }
        for (const c of a ? [a, b] : [b]) { c.vw += vn * .0021; c.dir = Math.atan2(ny, nx); }
      }
    }
    for (const b of gente) {
      b.vx *= .9985; if (Math.hypot(b.vx, b.vy) < 5) b.vx = b.vy = 0;
      b.vw += (-520 * b.w - 13 * b.vw) * h; b.w = Math.max(-.16, Math.min(.16, b.w + b.vw * h));
    }
  }

  // ---------- dibujo ----------
  function piedra(b, k) {
    cx.beginPath();
    for (let i = 0; i <= 52; i++) {
      const t = i / 52 * Math.PI * 2, r = b.r * k * (1 + .045 * Math.cos(2 * t + b.f2) + .03 * Math.cos(3 * t + b.f3) + b.w * Math.cos(2 * (t - b.dir)));
      cx.lineTo(b.x + Math.cos(t) * r, b.y + Math.sin(t) * r);
    }
    cx.closePath();
  }
  function dibujar() {
    const src = video.readyState > 1 ? video : (foto.complete && foto.naturalWidth ? foto : null), fw = src === foto ? 400 : tw, fh = src === foto ? 500 : th;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    for (const b of [...gente].sort((a, c) => (a.i === act) - (c.i === act))) {
      if (b.y + b.r * 1.3 < 0) continue;
      const mia = b.i === MIO, v = mia ? window.MITOMA : src; cx.save(); piedra(b, .985);
      if (mia && !(v && v.readyState > 1)) {
        cx.fillStyle = '#A8231A'; cx.fill(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.fillStyle = '#FBF8F2'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.font = `800 ${b.r * .74}px "Host Grotesk", Helvetica, Arial`; cx.fillText('Vos', 0, b.r * .03);
      } else if (v) {
        cx.clip(); cx.translate(b.x, b.y); cx.rotate(b.a); const l = b.r * 2.3;
        if (mia) { const m = Math.min(v.videoWidth, v.videoHeight); cx.scale(-1, 1); cx.drawImage(v, (v.videoWidth - m) / 2, (v.videoHeight - m) * .3, m, m, -l / 2, -l / 2, l, l); }
        else cx.drawImage(v, (b.at % 5) * fw + 2, Math.floor(b.at / 5) * fh + fh * .06, fw - 4, fw - 4, -l / 2, -l / 2, l, l);
      }
      cx.restore();
    }
  }
  function cartel() {
    const b = gente[act], ver = !agarrada || !arrastro; placa.style.opacity = ver && b.y > 0 && (encima || elegido >= 0) ? 1 : 0;
    placa.style.transform = `translate(${Math.max(8, Math.min(W - placa.offsetWidth - 8, b.x - placa.offsetWidth / 2))}px,${b.y + b.r * .5}px) rotate(${b.giro * .5}rad)`;
  }
  function pintar() { dibujar(); cartel(); }

  // el cartel dice quién es y qué pasa si tocás
  function rotulo() {
    const q = gente[act], mia = act === MIO, [n, r] = placa.firstElementChild.children, a = placa.lastElementChild; placa.hidden = false;
    n.textContent = mia && window.MITOMA ? 'Vos' : q.n; r.textContent = mia && window.MITOMA ? 'Tu toma' : q.q;
    a.textContent = mia ? (window.MITOMA ? 'Volver a tu video' : 'Probar mi cámara') : 'Ver su video';
  }
  function mirar(i) { if (i === act) return; act = i; rotulo(); mezclar(); }

  // ---------- sonido ----------
  let ac = null, voces = [], base = 0, prendido = false, cargando = false;
  const VUELTA = D.vuelta, texto = document.getElementById('sonidoT');
  async function prender() {
    if (cargando) return;
    if (!ac) {
      cargando = true; texto.textContent = 'Cargando las voces';
      ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
      try {
        await new Promise((ok, mal) => { const s = document.createElement('script'); s.src = 'voces.js'; s.onload = ok; s.onerror = mal; document.head.append(s); });
        const sal = ac.createDynamicsCompressor(); sal.connect(ac.destination);
        await Promise.all(gente.map(async (q, i) => {
          if (i === MIO) return;
          const b = Uint8Array.from(atob(window.VOCES[q.id]), c => c.charCodeAt(0)).buffer;
          const audio = await new Promise((ok, mal) => ac.decodeAudioData(b, ok, mal));
          const n = ac.createBufferSource(); n.buffer = audio; n.loop = true; n.loopEnd = Math.min(VUELTA, audio.duration);
          const g = ac.createGain(); g.gain.value = 0; n.connect(g); g.connect(sal); voces[i] = { n, g };
        }));
        const t = ac.currentTime + .06, o = video.currentTime % VUELTA; base = t - o;
        voces.forEach(v => v && v.n.start(t, o));
        delete window.VOCES;
      } catch (e) { ac = null; voces = []; cargando = false; texto.textContent = 'No cargó el sonido, probá de nuevo'; return; }
      cargando = false;
    }
    ac.resume(); prendido = true; arranca(); pintarBoton(); mezclar();
  }
  function apagar() { prendido = false; if (ac) ac.suspend(); pintarBoton(); }
  function pintarBoton() { boton.setAttribute('aria-pressed', prendido); texto.textContent = prendido ? 'Apagar el sonido' : 'Prender el sonido'; document.getElementById('ayuda').textContent = prendido ? 'Pasá el mouse por una cara para escucharla.' : ''; }
  // se escucha solo a la persona que tenés bajo el mouse
  function mezclar() { if (!ac || !voces.length) return; voces.forEach((v, i) => { if (v) v.g.gain.setTargetAtTime(encima && i === act ? 1 : 0, ac.currentTime, .06); }); }
  function sincronizar() {
    if (!prendido || !ac || ac.state !== 'running' || video.seeking || video.readyState < 3) return;
    const a = (ac.currentTime - (ac.outputLatency || 0) - base) % VUELTA; let d = a - video.currentTime;
    if (d > VUELTA / 2) d -= VUELTA; if (d < -VUELTA / 2) d += VUELTA;
    if (Math.abs(d) > .45) { video.currentTime = Math.max(0, a); video.playbackRate = 1; }
    else video.playbackRate = Math.abs(d) > .035 ? 1 + Math.max(-.12, Math.min(.12, d * .6)) : 1;
  }
  setInterval(sincronizar, 400);
  boton.addEventListener('click', () => prendido ? apagar() : prender());

  // ---------- mouse, dedo y teclado ----------
  const punto = e => { const r = lienzo.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const adentro = (b, p, k = 1) => Math.hypot(b.x - p.x, b.y - p.y) < b.r * k;
  const bajo = p => adentro(gente[act], p, 1.02) ? act : gente.findIndex(b => adentro(b, p));
  // el cartel puede pisar la cara de al lado: ahí adentro manda la persona del cartel
  const enCartel = e => { const r = placa.getBoundingClientRect(); return !placa.hidden && placa.style.opacity === '1' && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  function suelta() { if (encima) { encima = false; elegido = -1; paseo = performance.now(); mezclar(); } }
  function apunta(e) {
    const i = enCartel(e) ? act : bajo(raton); lienzo.style.cursor = i < 0 ? '' : 'pointer';
    if (i < 0) return suelta(); const nueva = !encima; encima = true; if (i !== act) mirar(i); else if (nueva) { rotulo(); mezclar(); }
  }
  lienzo.addEventListener('pointerdown', e => { if (e.button) return; raton = punto(e); arrastro = false; const i = enCartel(e) ? act : bajo(raton); if (i < 0) return; desde = raton; agarrada = gente[i]; });
  addEventListener('pointermove', e => {
    if (agarrada) {
      raton = punto(e);
      if (!arrastro && Math.hypot(raton.x - desde.x, raton.y - desde.y) > 8) { arrastro = true; act = agarrada.i; rotulo(); lienzo.style.cursor = 'grabbing'; try { lienzo.setPointerCapture(e.pointerId); } catch (x) {} }
      return;
    }
    if (e.pointerType === 'mouse' && e.target === lienzo) { raton = punto(e); apunta(e); }
  });
  const solto = () => { if (agarrada && arrastro) { suelta(); lienzo.style.cursor = ''; } agarrada = null; };
  addEventListener('pointerup', solto); addEventListener('pointercancel', solto);
  lienzo.addEventListener('pointerleave', () => { if (!agarrada) { raton = null; suelta(); } });
  lienzo.addEventListener('click', e => { if (arrastro) { arrastro = false; return; } const i = enCartel(e) ? act : bajo(punto(e)); if (i >= 0) abrir(i); });
  function abrir(i) {
    if (i === MIO) return document.getElementById('toma').scrollIntoView();
    if (gente[i] && window.abrirReel) window.abrirReel(gente[i].reel);
  }
  LUGAR.forEach(i => {
    const q = gente[i], b = document.createElement('button'); b.type = 'button'; b.textContent = i === MIO ? 'Tu lugar: probar mi cámara' : `${q.n}, ${q.q}. Ver su video`;
    b.addEventListener('focus', () => { if (!b.matches(':focus-visible')) return; encima = true; act = i; rotulo(); mezclar(); });
    b.addEventListener('blur', suelta);
    b.addEventListener('click', () => abrir(i)); teclas.append(b); q.b = b;
  });

  const ORDEN = [0, 6, 9, 3, 13, 1, 11, 7, 4, 10, 2, 14, 5, 8, 12];
  let previo = 0, cuadros = 0;
  function cuadro(ahora) {
    requestAnimationFrame(cuadro); cuadros++; if (!visible || document.hidden || window.CINE) { previo = ahora; return; }
    const dt = Math.min(.034, (ahora - previo) / 1000 || .016); previo = ahora;
    // sin mouse, cada tanto alguien se adelanta y muestra su cartel
    if (!encima && !agarrada && !quieto && ahora - paseo > (elegido < 0 ? 1500 : 3400)) { paseo = ahora; elegido = ORDEN[pasoN++ % ORDEN.length]; act = elegido; rotulo(); }
    const crece = W < 700 ? 1.3 : 1.42;
    for (const b of gente) {
      const meta = b.R * (!quieto && b.i === act && (encima || elegido >= 0) && !(b === agarrada && arrastro) ? crece : 1); b.r += (meta - b.r) * (1 - Math.exp(-7 * dt));
      const va = b.giro + Math.max(-.5, Math.min(.5, b.vx * .0006)); b.a += (va - b.a) * (1 - Math.exp(-9 * dt));
    }
    if (!quieto || agarrada) { resto += dt; while (resto >= 1 / 120) { paso(1 / 120); resto -= 1 / 120; } }
    pintar(); const b = gente[act];
    if (b.b.matches(':focus-visible')) Object.assign(b.b.style, { left: b.x - b.r + 'px', top: b.y - b.r + 'px', width: b.r * 2 + 'px', height: b.r * 2 + 'px' });
  }

  function pausa() {
    if (visible && !document.hidden && !window.CINE) { if (!quieto || prendido) arranca(); if (prendido && ac) ac.resume(); }
    else { video.pause(); if (ac) ac.suspend(); }
  }
  new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; pausa(); }, { threshold: .04 }).observe(tapa);
  document.addEventListener('visibilitychange', pausa);
  window.pausaMultitud = () => { pausa(); agarrada = null; arrastro = false; rotulo(); };
  window.MULTITUD = { gente, paso, pintar, estado: () => ({ act: gente[act].id, encima, prendido, vt: video.currentTime, at: ac ? (ac.currentTime - base) % VUELTA : null, suena: voces.map((v, i) => v && v.g.gain.value > .5 ? gente[i].id : 0).filter(Boolean), mueve: Math.round(Math.max(...gente.map(b => Math.hypot(b.vx, b.vy)))) }) };

  pintarBoton(); let listo = false;
  function empezar() {
    if (listo) return; listo = true; medir(); armar(!quieto && !document.hidden); rotulo(); pintar(); paseo = performance.now() + 900; requestAnimationFrame(cuadro);
    // si el navegador tiene frenada la animación, que igual estén todos en su lugar
    setTimeout(() => { if (cuadros < 12) { armar(false); pintar(); } }, 1300);
    let ancho = W; new ResizeObserver(() => { if (tapa.clientWidth === W && tapa.clientHeight === H) return; medir(); if (Math.abs(W - ancho) > 60) { armar(false); ancho = W; } pintar(); }).observe(tapa);
  }
  foto.onload = () => listo && pintar(); video.addEventListener('loadeddata', () => listo && pintar());
  document.fonts.load('800 40px "Host Grotesk"').then(empezar, empezar); setTimeout(empezar, 2500);
})();
