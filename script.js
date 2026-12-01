(() => {
  // Skrolanje vodi video (svaki kadar je ključni, pa je premotavanje trenutno).
  // Uspravan ekran dobiva okomitu verziju.
  const portraitMQ = matchMedia('(orientation: portrait)');
  const SRC = portraitMQ.matches ? 'video/mob.mp4' : 'video/desk.mp4';
  portraitMQ.addEventListener('change', () => location.reload());
  const video = document.getElementById('stage');
  const scroller = document.getElementById('scroller');
  const panels = [...document.querySelectorAll('.panel')];
  const mobile = matchMedia('(max-width:820px)'), landscape = matchMedia('(orientation:landscape)');
  const loader = document.getElementById('loader');
  const bar = document.getElementById('loaderBar'), txt = document.getElementById('loaderTxt');
  let ready = false, duration = 0, target = 0, smooth = 0, lastDrawn = -1;

  // cijeli video prvo povučemo u memoriju: tako je premotavanje glatko, a loader ima pravi postotak
  async function load() {
    try {
      const res = await fetch(SRC);
      if (!res.ok) throw new Error(res.status);
      const len = +res.headers.get('content-length') || 0;
      const reader = res.body.getReader(), chunks = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got += value.length;
        if (len) {
          const p = Math.min(100, Math.round(got / len * 100));
          bar.style.width = p + '%'; txt.textContent = `${t('loading')} ${p}%`;
        }
      }
      video.src = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
    } catch (e) { video.src = SRC; }
    await new Promise(r => video.readyState >= 2 ? r() : video.addEventListener('loadeddata', r, { once: true }));
    duration = video.duration; ready = true;
    video.currentTime = smooth * duration;
    loader.classList.add('done');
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
    if (ready && !video.seeking) {
      const tt = Math.min(duration - 0.001, smooth * duration);
      if (Math.abs(video.currentTime - tt) > 0.02) video.currentTime = tt;
    }
    if (smooth === lastDrawn) { requestAnimationFrame(tick); return; } // ništa se nije promijenilo
    lastDrawn = smooth;

    panels.forEach(p => {
      const o = win(smooth, +p.dataset.from, +p.dataset.to, .02);
      p.style.opacity = o; p.style.visibility = o > .01 ? 'visible' : 'hidden';
      // kartica ostaje na svom mjestu (ne prelazi sredinu), samo se pojavljuje i nestaje
      p.firstElementChild.style.transform = '';
      p.style.transform = `translateY(${(1 - o) * 18}px)`;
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
      target = smooth = progress(); lastDrawn = -1;
      if (ready) video.currentTime = Math.min(duration - 0.001, smooth * duration);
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
    const n = document.getElementById('formNote'); n.removeAttribute('data-i18n'); n.textContent = t('form_thanks');
  });

  addEventListener('resize', () => { lastDrawn = -1; });
  load(); requestAnimationFrame(tick);
})();
