/* ==========================================================
   MUPADS · script.js
   JS puro, un solo IIFE, un solo bucle rAF. Sin librerías.
   El contenido es visible por defecto: cada efecto solo lo mejora.
   ========================================================== */
(function () {
  'use strict';
  window.__mup = true;

  /* Número de WhatsApp: ÚNICA fuente (formato 52 + 10 dígitos). Vacío = se ocultan botón y envío. */
  const WHATSAPP_NUMBER = '525548546451';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const root = document.documentElement;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  const clamp = (v, a, b) => Math.min(b == null ? 1 : b, Math.max(a == null ? 0 : a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  let vw = root.clientWidth, vh = window.innerHeight;
  let sy = window.scrollY, lastSy = sy;
  let dirty = true, resizeDirty = true;
  let pnx = 0, pny = 0; // puntero normalizado -1..1

  /* ---------- WhatsApp ---------- */
  function waUrl(msg) {
    return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg || 'Hola, quiero información sobre los paquetes MUPADS.');
  }
  function initWA() {
    if (!WHATSAPP_NUMBER) { root.classList.add('no-wa'); return; }
    $$('[data-wa]').forEach((a) => {
      a.href = waUrl(a.getAttribute('data-wa-msg'));
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const tip = $('#waFloat');
    if (tip && !RM) {
      setTimeout(() => tip.classList.add('tip'), 4000);
      setTimeout(() => tip.classList.remove('tip'), 9000);
    }
  }

  /* ---------- Cargador ---------- */
  function initLoader() {
    const L = $('#loader');
    const pe = $('#ldp');
    let finished = false;
    const t0 = performance.now();
    function tick() {
      if (finished) return;
      const p = clamp((performance.now() - t0) / 1700);
      if (pe) pe.textContent = Math.round(p * 100);
      requestAnimationFrame(tick);
    }
    tick();
    function finish() {
      if (finished) return;
      finished = true;
      if (pe) pe.textContent = '100';
      if (L) L.classList.add('done');
      setTimeout(() => root.classList.add('ready'), RM ? 0 : 450);
    }
    const minWait = 900;
    function whenLoaded() {
      const wait = Math.max(0, minWait - (performance.now() - t0));
      setTimeout(finish, wait);
    }
    if (document.readyState === 'complete') whenLoaded();
    else window.addEventListener('load', whenLoaded, { once: true });
    setTimeout(finish, 1800); // tope: nunca más de 1.8 s
  }

  /* ---------- Revelado (IO + respaldo por geometría) ---------- */
  const revEls = $$('.rv, .rv-l, .rv-r, .rv-s');
  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = parseFloat(el.dataset.count) || 0;
    if (RM) { el.textContent = target; return; }
    const t0 = performance.now(), dur = 1400;
    (function step(now) {
      const t = clamp(((now || performance.now()) - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }
  function reveal(el) {
    if (el.classList.contains('in')) return;
    const d = parseInt(el.getAttribute('data-delay') || '0', 10);
    if (d) { el.style.transitionDelay = d + 'ms'; setTimeout(() => { el.style.transitionDelay = ''; }, d + 1200); }
    el.classList.add('in');
    if (el.hasAttribute('data-count')) countUp(el);
    $$('[data-count]', el).forEach(countUp);
  }
  function initReveal() {
    if (RM) { revEls.forEach(reveal); return; }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.15 });
      revEls.forEach((el) => io.observe(el));
    }
  }
  function geoReveal() {
    for (let i = 0; i < revEls.length; i++) {
      const el = revEls[i];
      if (el.classList.contains('in')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) reveal(el);
    }
  }

  /* ---------- Red de partículas (hero y contacto) ---------- */
  const nets = [];
  function makeNet(canvas, o) {
    if (!canvas || !canvas.getContext) return null;
    const ctx = canvas.getContext('2d');
    const cols = ['#5FA92E', '#F2B01E', '#EE7B1D', '#D7352B', '#17346B'];
    const net = { vis: true, step: step, resize: resize };
    let W = 0, H = 0, pts = [], mx = -9999, my = -9999, dpr = 1;
    const rnd = (a, b) => a + Math.random() * (b - a);
    function make() {
      return { x: rnd(0, W), y: rnd(0, H), vx: rnd(-0.25, 0.25), vy: rnd(-0.25, 0.25), r: rnd(2, 4), c: cols[(Math.random() * cols.length) | 0] };
    }
    function resize() {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 768 ? o.nm : o.n;
      while (pts.length < n) pts.push(make());
      pts.length = Math.min(pts.length, n);
      if (RM) step(true);
    }
    function step(still) {
      ctx.clearRect(0, 0, W, H);
      const link = o.link;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (!still) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
          if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
          const dx = p.x - mx, dy = p.y - my, d = Math.sqrt(dx * dx + dy * dy);
          if (d < 120 && d > 0.1) { const f = (120 - d) / 120 * 1.6; p.x += dx / d * f; p.y += dy / d * f; }
        }
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < link) {
            ctx.strokeStyle = 'rgba(' + (o.line || '23,52,107') + ',' + ((1 - d / link) * (o.alpha || 0.3)).toFixed(3) + ')';
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        ctx.fillStyle = p.c; ctx.globalAlpha = o.dot || 0.9;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    window.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
    }, { passive: true });
    window.addEventListener('pointerleave', () => { mx = my = -9999; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => { net.vis = en[0].isIntersecting; }).observe(canvas);
    }
    resize();
    if (!RM) nets.push(net);
    return net;
  }
  const netList = [];
  function initNets() {
    const n1 = makeNet($('#net'), { n: 60, nm: 28, link: 130, alpha: 0.32 });
    const n2 = makeNet($('#net2'), { n: 30, nm: 30, link: 130, line: '255,255,255', alpha: 0.22, dot: 0.8 });
    if (n1) netList.push(n1); if (n2) netList.push(n2);
  }

  /* ---------- Hero: muro, rotador, estado ---------- */
  function initHero() {
    $$('.track').forEach((t) => {
      const clone = t.cloneNode(true);
      Array.from(clone.children).forEach((c) => {
        c.setAttribute('aria-hidden', '0'); c.removeAttribute('aria-hidden');
        $$('img', c).forEach((im) => { im.setAttribute('alt', ''); im.setAttribute('loading', 'lazy'); });
      });
      Array.from(t.children).forEach((c) => c.setAttribute('aria-hidden', 'false'));
      Array.from(clone.children).forEach((c) => { c.setAttribute('aria-hidden', 'true'); t.appendChild(c); });
    });
    const rot = $('#rot');
    if (rot && !RM) {
      const words = [['Sandía', '#5FA92E'], ['Piña', '#F2B01E'], ['Aguacate', '#EE7B1D'], ['Jitomate', '#D7352B'], ['Tomate verde', '#5FA92E'], ['Manzana', '#F2B01E'], ['Pepino', '#17346B'], ['Chícharo', '#EE7B1D'], ['Cebolla', '#D7352B']];
      const spans = [rot.firstElementChild];
      words.slice(1).forEach((w) => {
        const s = document.createElement('span');
        s.className = 'rw'; s.style.setProperty('--c', w[1]); s.textContent = w[0];
        rot.appendChild(s); spans.push(s);
      });
      let i = 0;
      setInterval(() => {
        if (document.hidden) return;
        const cur = spans[i];
        i = (i + 1) % spans.length;
        const nx = spans[i];
        cur.classList.remove('on'); cur.classList.add('off');
        nx.classList.remove('off'); nx.classList.add('on');
        setTimeout(() => { cur.classList.remove('off'); }, 700);
      }, 1800);
    }
  }
  function parUpdate() {
    const par = $('#wallPar');
    if (!par || RM) return;
    const hero = $('#inicio');
    const off = hero ? clamp(sy / (hero.offsetHeight || 1), 0, 1.4) : 0;
    par.style.transform = 'translate3d(' + (pnx * 14).toFixed(1) + 'px,' + (pny * 14 - off * 40).toFixed(1) + 'px,0)';
  }

  /* ---------- Abierto / cerrado (hora de CDMX) ---------- */
  function mxNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const get = (t) => (parts.find((p) => p.type === t) || {}).value;
    const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const d = days[get('weekday')];
    const h = parseInt(get('hour'), 10) % 24, m = parseInt(get('minute'), 10);
    return { d: d, h: h, m: m, min: h * 60 + m };
  }
  function updateStatus() {
    let n;
    try { n = mxNow(); } catch (e) { return; }
    const open = n.d >= 1 && n.d <= 6 && n.min >= 360 && n.min < 1080;
    $$('[data-open-dot]').forEach((el) => el.classList.toggle('is-open', open));
    $$('[data-open-text]').forEach((el) => { el.textContent = open ? 'Abierto ahora' : 'Cerrado'; });
    const sub = $('#clSub');
    if (sub) {
      if (open) sub.textContent = 'Cerramos a las 18:00';
      else if (n.d >= 1 && n.d <= 6 && n.min < 360) sub.textContent = 'Abrimos hoy a las 6:00';
      else if (n.d >= 1 && n.d <= 5) sub.textContent = 'Abrimos mañana a las 6:00';
      else sub.textContent = 'Abrimos el lunes a las 6:00';
    }
    const hand = $('#clHand');
    if (hand) hand.style.transform = 'rotate(' + (((n.h + n.m / 60) / 24) * 360 + 180).toFixed(1) + 'deg)';
  }
  function initClock() {
    const g = $('#clTicks');
    const NS = 'http://www.w3.org/2000/svg';
    if (g) {
      for (let h = 0; h < 24; h++) {
        const a = (h * 15 + 180) * Math.PI / 180, big = h % 6 === 0;
        const r1 = 138, r2 = big ? 150 : 144;
        const l = document.createElementNS(NS, 'line');
        l.setAttribute('x1', (160 + r1 * Math.sin(a)).toFixed(1)); l.setAttribute('y1', (160 - r1 * Math.cos(a)).toFixed(1));
        l.setAttribute('x2', (160 + r2 * Math.sin(a)).toFixed(1)); l.setAttribute('y2', (160 - r2 * Math.cos(a)).toFixed(1));
        l.setAttribute('class', 'cl-tk' + (big ? ' big' : ''));
        g.appendChild(l);
      }
      [0, 6, 12, 18].forEach((h) => {
        const a = (h * 15 + 180) * Math.PI / 180, r = 100;
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('x', (160 + r * Math.sin(a)).toFixed(1)); t.setAttribute('y', (160 - r * Math.cos(a)).toFixed(1));
        t.setAttribute('class', 'cl-lb'); t.textContent = h;
        g.appendChild(t);
      });
    }
    const hand = $('#clHand');
    if (hand) hand.style.transform = 'rotate(180deg)';
    setTimeout(updateStatus, 50);
    updateStatus();
    setInterval(updateStatus, 30000);
  }

  /* ---------- Header, barra, menú ---------- */
  function initMenu() {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    function set(open) {
      document.body.classList.toggle('menu-open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.setAttribute('aria-hidden', open ? 'false' : 'true');
    }
    b.addEventListener('click', () => set(!document.body.classList.contains('menu-open')));
    $$('a', m).forEach((a) => a.addEventListener('click', () => set(false)));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }

  /* ---------- Manifiesto: palabras ---------- */
  const mani = { words: [], el: null, sec: null };
  function initMani() {
    const el = $('#maniText');
    if (!el) return;
    mani.el = el; mani.sec = $('#manifiesto');
    function wrap(node) {
      Array.from(node.childNodes).forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/\s+/).filter(Boolean).forEach((w) => {
            const s = document.createElement('span'); s.className = 'w'; s.textContent = w;
            frag.appendChild(s); mani.words.push(s);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) wrap(c);
      });
    }
    wrap(el);
    if (RM) { mani.words.forEach((w) => { w.style.opacity = 1; w.style.color = '#0E1F3F'; }); if (mani.sec) mani.sec.classList.add('done'); }
  }
  function maniUpdate() {
    if (!mani.el || RM) return;
    const r = mani.el.getBoundingClientRect();
    const p = clamp((vh * 0.85 - r.top) / (vh * 0.5 + r.height * 0.45));
    const n = mani.words.length;
    for (let k = 0; k < n; k++) {
      const wp = clamp((p * (n + 6) - k) / 6);
      const w = mani.words[k];
      w.style.opacity = (0.16 + 0.84 * wp).toFixed(3);
      w.style.color = 'rgb(' + Math.round(lerp(138, 14, wp)) + ',' + Math.round(lerp(151, 31, wp)) + ',' + Math.round(lerp(179, 63, wp)) + ')';
    }
    if (mani.sec) mani.sec.classList.toggle('done', p > 0.92);
  }

  /* ---------- La ruta ---------- */
  function routeUpdate() {
    const rt = $('#route');
    if (!rt) return;
    const r = rt.getBoundingClientRect();
    const line = vh * 0.55;
    rt.style.setProperty('--p', clamp((line - r.top) / r.height).toFixed(4));
    $$('.rs', rt).forEach((s) => {
      const nd = $('.nd', s).getBoundingClientRect();
      s.classList.toggle('lit', nd.top + nd.height / 2 < line);
    });
  }

  /* ---------- Anillo 3D ---------- */
  const ringS = { el: null, stage: null, cards: [], ang: 0, extra: 0, drag: false, lastX: 0, vis: true };
  function sizeRing() {
    if (!ringS.el || !ringS.cards.length) return;
    const w = ringS.cards[0].offsetWidth || 132;
    ringS.el.style.setProperty('--R', (w / (2 * Math.tan(Math.PI / 9)) + 24).toFixed(1) + 'px');
  }
  function initRing() {
    ringS.el = $('#ring'); ringS.stage = $('#ringStage');
    if (!ringS.el || !ringS.stage) return;
    ringS.cards = $$('.rc', ringS.el);
    sizeRing();
    const st = ringS.stage;
    st.addEventListener('pointerdown', (e) => {
      ringS.drag = true; ringS.lastX = e.clientX;
      try { st.setPointerCapture(e.pointerId); } catch (x) { /* noop */ }
    });
    st.addEventListener('pointermove', (e) => {
      if (!ringS.drag) return;
      const dx = e.clientX - ringS.lastX; ringS.lastX = e.clientX;
      ringS.ang += dx * 0.35; ringS.extra = dx * 0.35;
    });
    const end = () => { ringS.drag = false; };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end); st.addEventListener('lostpointercapture', end);
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { ringS.vis = en[0].isIntersecting; }).observe(st);
    ringStep(0);
  }
  function ringStep(dSy) {
    if (!ringS.el || !ringS.vis) return;
    if (!ringS.drag) {
      ringS.extra += Math.max(-1.2, Math.min(1.2, dSy * 0.04));
      ringS.extra = clamp(ringS.extra, -9, 9) * 0.95;
      ringS.ang += (RM ? 0 : 0.18) + ringS.extra;
    }
    ringS.el.style.transform = 'rotateY(' + ringS.ang.toFixed(2) + 'deg)';
    for (let i = 0; i < ringS.cards.length; i++) {
      const a = (((i * 40 + ringS.ang) % 360) + 360) % 360;
      const f = Math.cos(a * Math.PI / 180);
      const b = 0.55 + 0.45 * (f + 1) / 2;
      const c = ringS.cards[i];
      c.style.filter = 'brightness(' + b.toFixed(2) + ')';
      c.classList.toggle('front', f > 0.94);
    }
  }

  /* ---------- Tríptico que se abre ---------- */
  function triUpdate() {
    const sec = $('#frescura');
    if (!sec) return;
    const tri = $('#tri'), txt = $('#triText');
    const r = sec.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) return;
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    const e = smooth(clamp(p / 0.8));
    const desk = vw >= 1100, tab = vw >= 768;
    const w0 = (tab ? (desk ? 18 : 26) : 26) / 100 * vw;
    const h0 = (desk ? 0.38 : 0.34) * vh;
    const gap0 = tab ? vw * 0.03 : vw * 0.025;
    const w = lerp(w0, vw * 0.3334, e), h = lerp(h0, vh, e), gap = lerp(gap0, 0, e);
    tri.style.setProperty('--w', w.toFixed(1) + 'px');
    tri.style.setProperty('--h', h.toFixed(1) + 'px');
    tri.style.setProperty('--gap', gap.toFixed(1) + 'px');
    tri.style.setProperty('--rad', lerp(22, 0, e).toFixed(1) + 'px');
    tri.style.setProperty('--is', lerp(1.25, 1, e).toFixed(3));
    const rots = [-4, 0, 4];
    $$('.fr', tri).forEach((f, i) => { f.style.transform = 'rotate(' + (rots[i] * (1 - e)).toFixed(2) + 'deg)'; });
    if (txt) txt.classList.toggle('on', p > 0.7);
  }
  function initTri() {
    $$('[data-split]').forEach((h) => {
      const text = h.textContent.trim();
      h.setAttribute('aria-label', text);
      h.textContent = '';
      let k = 0;
      text.split(' ').forEach((word, wi, arr) => {
        const ws = document.createElement('span');
        ws.style.cssText = 'display:inline-block;white-space:nowrap';
        ws.setAttribute('aria-hidden', 'true');
        Array.from(word).forEach((ch) => {
          const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--k', k++); s.textContent = ch; ws.appendChild(s);
        });
        h.appendChild(ws);
        if (wi < arr.length - 1) h.appendChild(document.createTextNode(' '));
      });
    });
    const stick = $('#triStick');
    if (stick && FINE) {
      stick.addEventListener('pointermove', (e) => {
        if (vw < 1100) return;
        $('#tri').style.setProperty('--px', ((e.clientX / vw - 0.5) * 2).toFixed(3));
        $('#tri').style.setProperty('--py', ((e.clientY / vh - 0.5) * 2).toFixed(3));
      });
    }
  }

  /* ---------- Caja 3D ---------- */
  function crateUpdate() {
    const t = $('#crateTilt'), sec = $('#paquete');
    if (!t || !sec || RM) return;
    const r = sec.getBoundingClientRect();
    const p = clamp((vh - r.top) / (vh + r.height));
    const sx = lerp(-12, 12, p);
    t.style.transform = 'rotateX(' + (-18 + sx - pny * 8).toFixed(2) + 'deg) rotateY(' + (pnx * 14).toFixed(2) + 'deg)';
  }

  /* ---------- Pila de tarjetas ---------- */
  function stackUpdate() {
    const cards = $$('.sc');
    if (!cards.length) return;
    cards.forEach((c, i) => {
      const inner = $('.sc-in', c);
      const nx = cards[i + 1];
      let p = 0;
      if (nx) {
        const a = c.getBoundingClientRect(), b = nx.getBoundingClientRect();
        const dist = b.top - a.top;
        p = clamp(1 - (dist - 24) / Math.max(1, a.height));
      }
      inner.style.transform = 'scale(' + (1 - 0.06 * p).toFixed(4) + ')';
      inner.style.filter = p > 0.01 ? 'brightness(' + (1 - 0.1 * p).toFixed(3) + ')' : '';
    });
  }

  /* ---------- Principios ---------- */
  let prActive = null;
  function setActiveRow(row) {
    if (prActive === row) return;
    if (prActive) prActive.classList.remove('on');
    prActive = row;
    if (row) row.classList.add('on');
  }
  function prinUpdate() {
    const rows = $$('.pr-row');
    if (!rows.length) return;
    let best = null, bd = 1e9;
    rows.forEach((r) => {
      const b = r.getBoundingClientRect();
      if (b.bottom < 0 || b.top > vh) return;
      const d = Math.abs(b.top + b.height / 2 - vh / 2);
      if (d < bd) { bd = d; best = r; }
    });
    if (best && bd < vh * 0.4) setActiveRow(best); else setActiveRow(null);
  }
  function initPrin() {
    if (!FINE) return;
    $$('.pr-row').forEach((r) => r.addEventListener('mouseenter', () => setActiveRow(r)));
  }

  /* ---------- Tarjetas inclinables ---------- */
  function initTilt() {
    if (!FINE) return;
    $$('.pq-card').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((x - 0.5) * 16).toFixed(2) + 'deg');
        c.style.setProperty('--rx', (-(y - 0.5) * 16).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- FAQ ---------- */
  function initFaq() {
    $$('.faq details').forEach((d) => {
      const s = $('summary', d);
      s.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.classList.contains('is-open') || (!root.classList.contains('js') && d.open)) {
          d.classList.remove('is-open');
          setTimeout(() => d.removeAttribute('open'), RM ? 0 : 420);
        } else {
          d.setAttribute('open', '');
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
        }
      });
    });
  }

  /* ---------- Formulario → WhatsApp ---------- */
  function initForm() {
    const f = $('#form');
    if (!f) return;
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      const nom = $('#f-nombre'), err = $('#f-err');
      const nombre = nom.value.trim();
      if (!nombre) {
        err.textContent = 'Escribe tu nombre para armar tu mensaje.';
        nom.focus(); nom.setAttribute('aria-invalid', 'true');
        return;
      }
      err.textContent = ''; nom.removeAttribute('aria-invalid');
      const perfil = $('#f-perfil').value, cant = $('#f-cant').value, frec = $('#f-frec').value;
      const zona = $('#f-zona').value.trim(), msg = $('#f-msg').value.trim();
      const plural = cant === '1' ? 'paquete' : 'paquete(s)';
      let t = 'Hola, soy ' + nombre + '. Soy ' + perfil + '. Me interesa recibir ' + cant + ' ' + plural + ' MUPADS' + (frec ? ' de forma ' + frec : '') + '.';
      if (!frec) t += ' Aún no sé cada cuánto.';
      if (zona) t += ' Zona o punto de entrega: ' + zona + '.';
      if (msg) t += ' ' + msg;
      window.open(waUrl(t), '_blank', 'noopener');
    });
    const nom = $('#f-nombre');
    if (nom) nom.addEventListener('input', () => { $('#f-err').textContent = ''; });
  }

  /* ---------- Cursor y botones magnéticos ---------- */
  const halo = { el: null, x: 0, y: 0, tx: 0, ty: 0, on: false };
  function initCursor() {
    if (!FINE || RM) return;
    const h = document.createElement('div');
    h.className = 'halo'; h.setAttribute('aria-hidden', 'true');
    document.body.appendChild(h); halo.el = h;
    window.addEventListener('pointermove', (e) => {
      halo.tx = e.clientX; halo.ty = e.clientY;
      if (!halo.on) { halo.on = true; halo.x = halo.tx; halo.y = halo.ty; h.classList.add('vis'); }
      h.classList.toggle('hv', !!e.target.closest && !!e.target.closest('a,button,summary,.rc,input,select,textarea'));
    }, { passive: true });
    document.addEventListener('pointerleave', () => h.classList.remove('vis'));
    $$('.btn-mag').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) * 0.2, -8, 8);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) * 0.2, -8, 8);
        b.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }
  function haloStep() {
    if (!halo.el || !halo.on) return;
    halo.x += (halo.tx - halo.x) * 0.2; halo.y += (halo.ty - halo.y) * 0.2;
    halo.el.style.transform = 'translate3d(' + halo.x.toFixed(1) + 'px,' + halo.y.toFixed(1) + 'px,0)';
  }

  /* ---------- Scroll coalescido ---------- */
  function onScroll() {
    const bar = $('#bar');
    const max = root.scrollHeight - vh;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? clamp(sy / max) : 0).toFixed(4) + ')';
    const hdr = $('#hdr');
    if (hdr) hdr.classList.toggle('solid', sy > 40);
    maniUpdate(); routeUpdate(); triUpdate(); crateUpdate(); stackUpdate(); prinUpdate(); parUpdate();
    const fw = $('#ftWord');
    if (fw) {
      const ft = fw.closest('footer').getBoundingClientRect();
      fw.style.setProperty('--fh', (clamp((vh - ft.top) / (ft.height * 0.85)) * 100).toFixed(1) + '%');
    }
  }
  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    sy = window.scrollY;
    const dSy = sy - lastSy;
    if (resizeDirty) {
      vw = root.clientWidth; vh = window.innerHeight;
      sizeRing(); netList.forEach((n) => n.resize());
      resizeDirty = false; dirty = true;
    }
    if (dSy !== 0 || dirty) { lastSy = sy; dirty = false; onScroll(); geoReveal(); }
    if (!RM) {
      for (let i = 0; i < nets.length; i++) if (nets[i].vis) nets[i].step();
      haloStep();
    }
    ringStep(dSy);
  }

  /* ---------- Arranque ---------- */
  function boot() {
    initWA(); initLoader(); initReveal(); initHero(); initNets(); initMani(); initRing(); initTri();
    initClock(); initMenu(); initPrin(); initTilt(); initFaq(); initForm(); initCursor();
    const top = $('#toTop');
    if (top) top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }));
    window.addEventListener('scroll', () => { dirty = true; }, { passive: true });
    window.addEventListener('resize', () => { resizeDirty = true; });
    window.addEventListener('pointermove', (e) => {
      pnx = (e.clientX / vw - 0.5) * 2; pny = (e.clientY / vh - 0.5) * 2;
      parUpdate(); crateUpdate();
    }, { passive: true });
    window.addEventListener('load', () => { sizeRing(); resizeDirty = true; setTimeout(geoReveal, 300); });
    setTimeout(geoReveal, 2000);
    setTimeout(geoReveal, 4000);
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
