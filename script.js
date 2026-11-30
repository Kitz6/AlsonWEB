(() => {
  const FRAMES = 681, PATH = i => `images/slide/AlsonAnim${String(i).padStart(4, '0')}.webp`;
  const canvas = document.getElementById('stage'), ctx = canvas.getContext('2d');
  const scroller = document.getElementById('scroller');
  const panels = [...document.querySelectorAll('.panel')];
  const nav = document.getElementById('nav');
  const mobile = matchMedia('(max-width:820px)'), landscape = matchMedia('(orientation:landscape)');
  const imgs = new Array(FRAMES);
  let loaded = 0, current = -1, target = 0, smooth = 0, dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    current = -1; draw(Math.round(smooth * (FRAMES - 1)));
  }

  // "cover" crop, na mobitelu fokus malo desno od središta
  function draw(i) {
    let img = imgs[i];
    if (!img || !img.complete) { // najbliži učitani kadar
      for (let d = 1; d < FRAMES; d++) {
        const a = imgs[i - d], b = imgs[i + d];
        if (a && a.complete) { img = a; break; }
        if (b && b.complete) { img = b; break; }
      }
    }
    if (!img || !img.naturalWidth) return;
    const cw = canvas.width, ch = canvas.height;
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    const fx = cw / ch < 1 ? .6 : .5;
    ctx.drawImage(img, (cw - w) * fx, (ch - h) / 2, w, h);
    current = i;
  }

  // učitavanje: prvo svaki 10. kadar (brz pregled), zatim ostali
  const order = [];
  for (let i = 0; i < FRAMES; i += 10) order.push(i);
  for (let i = 0; i < FRAMES; i++) if (i % 10) order.push(i);
  const loader = document.getElementById('loader');
  const bar = document.getElementById('loaderBar'), txt = document.getElementById('loaderTxt');
  const NEED = Math.ceil(FRAMES / 10); // loader se skida kad je gotov grubi pregled
  let q = 0, running = 0;
  function pump() {
    while (running < 8 && q < order.length) {
      const i = order[q++]; running++;
      const im = new Image(); im.decoding = 'async';
      im.onload = im.onerror = () => {
        running--; loaded++;
        if (loaded <= NEED) {
          const p = Math.round(loaded / NEED * 100);
          bar.style.width = p + '%'; txt.textContent = `Učitavanje ${p}%`;
          if (loaded === NEED) { loader.classList.add('done'); draw(0); }
        }
        pump();
      };
      im.src = PATH(i); imgs[i] = im;
    }
  }

  function progress() {
    const r = scroller.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  }
  const win = (p, a, b, f = .018) => Math.max(0, Math.min(1, Math.min(a <= 0 ? 1 : (p - a) / f, b >= 1 ? 1 : (b - p) / f)));

  function tick() {
    target = progress();
    smooth += (target - smooth) * .14;
    if (Math.abs(target - smooth) < .00005) smooth = target;
    const i = Math.round(smooth * (FRAMES - 1));
    if (i !== current) draw(i);

    panels.forEach(p => {
      const o = win(smooth, +p.dataset.from, +p.dataset.to, .02);
      p.style.opacity = o; p.style.visibility = o > .01 ? 'visible' : 'hidden';
      const a = +p.dataset.from, b = +p.dataset.to, t = (smooth - a) / (b - a);
      const card = p.firstElementChild;
      if (mobile.matches && !landscape.matches) { // kartica "plovi" prema gore kao u videu
        p.style.transform = '';
        let y = a <= 0 ? 0 : (1 - Math.min(1, Math.max(0, t) * 3.5)) * 22;
        if (b <= 1 && t > .55) y -= (Math.min(1, t) - .55) / .45 * 34;
        card.style.transform = `translateY(${y}vh)`;
      } else { card.style.transform = ''; p.style.transform = `translateY(${(1 - o) * 18}px)`; }
      p.classList.toggle('on', o > .5);
    });
    requestAnimationFrame(tick);
  }

  // trenutni prijelaz na scenu: kratko zatamnjenje, skok, otkrivanje
  const fade = document.createElement('div'); fade.className = 'fade'; document.body.appendChild(fade);
  let jumping = false;
  function jumpTo(y) {
    if (jumping) return; jumping = true;
    fade.classList.add('on');
    setTimeout(() => {
      scrollTo({ top: y, behavior: 'instant' });
      target = smooth = progress();
      draw(Math.round(smooth * (FRAMES - 1)));
      requestAnimationFrame(() => { fade.classList.remove('on'); setTimeout(() => jumping = false, 300); });
    }, 280);
  }

  // sidrenje na sekcije iz navigacije
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href').slice(1);
    const sec = document.getElementById(id);
    if (!sec || !sec.classList.contains('panel')) { if (id === 'top') { e.preventDefault(); jumpTo(0); } return; }
    e.preventDefault();
    const mid = (+sec.dataset.from + Math.min(1, +sec.dataset.to)) / 2 + (id === 'upit' ? .02 : 0);
    const total = scroller.offsetHeight - innerHeight;
    jumpTo(scroller.offsetTop + Math.min(1, mid) * total);
  }));

  const burger = document.getElementById('burger'), menu = document.getElementById('menu');
  const setMenu = o => { burger.setAttribute('aria-expanded', o); menu.classList.toggle('open', o); };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', () => setMenu(false));
  addEventListener('scroll', () => menu.classList.contains('open') && setMenu(false), { passive: true });

  const dlg = document.getElementById('doc');
  document.querySelectorAll('[data-doc]').forEach(b => b.addEventListener('click', () => {
    dlg.querySelectorAll('article').forEach(a => a.hidden = a.id !== b.dataset.doc);
    dlg.showModal(); dlg.scrollTop = 0;
  }));
  document.getElementById('docClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  document.getElementById('form').addEventListener('submit', e => {
    e.preventDefault();
    document.getElementById('formNote').textContent = 'Hvala! (Obrazac je u ovom prijedlogu samo demonstracija.)';
  });

  addEventListener('resize', resize);
  resize(); pump(); requestAnimationFrame(tick);
})();
