/* Kauezera · interações da página. Sem dependências. */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = (n, dec) => n.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });

  /* ---------- contadores (sobem até o valor real) ---------- */
  const countUp = (el, dur = 1400) => {
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), suf = el.dataset.suffix || '';
    if (reduce || isNaN(to)) return;
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(to * e, dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---------- entrada: intro na 1ª visita, depois a sequência do hero ---------- */
  let readyDone = false;
  const ready = () => {
    if (readyDone) return; readyDone = true;
    root.classList.add('is-ready');
    $$('.hero [data-count]').forEach((el) => setTimeout(() => countUp(el), 500));
  };
  if (root.classList.contains('intro')) {
    const loader = document.createElement('div');
    loader.className = 'loader'; loader.setAttribute('aria-hidden', 'true');
    loader.innerHTML = '<svg viewBox="0 0 64 72"><path class="ld-shield" d="M10 3h44l7 7v26c0 15-12 26-29 33C15 62 3 51 3 36V10z"/><use class="ld-fill" href="#kz-crest"/></svg>' +
      '<div class="loader__word">' + [...'KAUEZERA'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('') + '</div><div class="loader__bar"></div>';
    document.body.appendChild(loader);
    setTimeout(() => { loader.classList.add('is-out'); root.classList.add('intro-done'); }, 1550);
    setTimeout(ready, 1850);
    setTimeout(() => { loader.remove(); root.classList.remove('intro', 'intro-done'); }, 2600);
  } else if (root.classList.contains('arrive')) {
    setTimeout(ready, 280);
    setTimeout(() => root.classList.remove('arrive'), 1000);
  } else {
    (document.fonts?.ready || Promise.resolve()).then(ready);
    setTimeout(ready, 600);
  }

  /* ---------- cortina azul ao trocar de página ---------- */
  if (!reduce) {
    const curtain = document.createElement('div');
    curtain.className = 'curtain'; curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = '<svg viewBox="0 0 64 72"><use href="#kz-crest"/></svg>';
    document.body.appendChild(curtain);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // âncora na mesma página
      e.preventDefault();
      curtain.classList.add('is-on');
      try { sessionStorage.setItem('kzNav', '1'); } catch (_) {}
      setTimeout(() => { location.href = url.href; }, 560);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) curtain.classList.remove('is-on'); });
  }

  /* ---------- navegação, barra de progresso e botão de voltar ao topo ---------- */
  const nav = $('[data-nav]');
  const toTop = $('[data-totop]');
  {
    const bar = nav && $('[data-progress]', nav);
    let lastY = scrollY;
    const onScroll = () => {
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? clamp(y / max, 0, 1) : 0;
      if (nav) {
        nav.classList.toggle('is-solid', y > 30);
        nav.classList.toggle('is-hidden', y > 600 && y > lastY + 2 && !$('#menu')?.classList.contains('is-open'));
        if (y < lastY - 2) nav.classList.remove('is-hidden');
      }
      lastY = y;
      if (bar) bar.style.setProperty('--p', p.toFixed(4));
      if (toTop) { toTop.classList.toggle('is-on', y > 500); toTop.style.setProperty('--p', p.toFixed(4)); }
    };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    // sobe a página sem trocar o endereço (nas páginas de erro, com <base>, "#top" levaria para a home)
    toTop?.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
    // páginas com <base> (erros): âncoras "#..." continuam na própria página em vez de ir para a home
    if (document.querySelector('base')) {
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (!a || a === toTop) return;
        e.preventDefault();
        const alvo = document.getElementById(a.getAttribute('href').slice(1)) || document.querySelector('main');
        alvo?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
        alvo?.focus?.({ preventScroll: true });
      });
    }
  }
  if (nav) {
    const toggle = $('.site-nav__toggle', nav), menu = $('#menu');
    const setMenu = (open) => {
      if (!toggle || !menu) return;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      menu.classList.toggle('is-open', open);
      root.classList.toggle('menu-open', open);       // trava a rolagem da página por trás do menu
    };
    const isOpen = () => toggle?.getAttribute('aria-expanded') === 'true';
    toggle?.addEventListener('click', () => setMenu(!isOpen()));
    menu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    // fecha ao tocar fora, com Esc (devolvendo o foco ao botão) e ao virar desktop
    // (na fase de captura: o toque fora só fecha o menu, sem acionar o link que estiver por baixo)
    document.addEventListener('click', (e) => { if (isOpen() && !e.target.closest('.site-nav')) { e.preventDefault(); e.stopPropagation(); setMenu(false); } }, true);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { setMenu(false); toggle.focus(); } });
    matchMedia('(min-width: 761px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
  }

  /* ---------- HERO: campo tático em perspectiva ----------
     Um 4-3-3 sobre o gramado. A bola segue o mouse (ou o dedo) e os três jogadores mais perto
     abrem linhas de passe até ela. Parado, o time troca passes sozinho. As linhas do campo são
     desenhadas uma vez numa camada guardada; a cada quadro só entram jogadores, linhas e bola. */
  const pitch = $('[data-pitch]');
  const hero = $('[data-hero]');
  if (pitch && hero) {
    const ctx = pitch.getContext('2d');
    const layer = document.createElement('canvas'), lctx = layer.getContext('2d');
    const PW = 68, PL = 105;                         // medidas oficiais do campo, em metros
    let W = 0, H = 0, dpr = 1, f = 1, hy = 0, S = 1, cx = 0;
    let zf = 3.1; const zn = 1;
    const proj = (x, y) => {                          // x na largura, y no comprimento (0 = gol do fundo)
      const z = zf + (zn - zf) * (y / PL), k = f / z;
      return [cx + (x / PW - .5) * 2 * S * k, hy + k, k / f];
    };
    // 4-3-3 atacando o gol do fundo
    const HOME = [[34, 99], [9, 80], [25, 84], [43, 84], [59, 80], [17, 63], [34, 67], [51, 63], [12, 42], [34, 37], [56, 42]];
    const AWAY = [[22, 24], [34, 18], [46, 24], [30, 8], [38, 8], [34, 50]];
    const LINKS = [[0, 2], [0, 3], [1, 2], [2, 3], [3, 4], [1, 5], [2, 6], [3, 6], [4, 7], [5, 6], [6, 7], [5, 8], [6, 9], [7, 10], [8, 9], [9, 10]];
    const NEXT = [[2, 3], [5, 2], [1, 3, 6], [2, 4, 6], [3, 7], [8, 6, 9], [5, 7, 9], [6, 10, 9], [9, 5], [8, 10, 6], [9, 7]];

    const line = (pts) => { lctx.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = proj(x, y); i ? lctx.lineTo(a, b) : lctx.moveTo(a, b); }); lctx.stroke(); };
    const arc = (x0, y0, r, a0 = 0, a1 = Math.PI * 2) => { const p = []; for (let i = 0; i <= 48; i++) { const a = a0 + (a1 - a0) * i / 48; p.push([x0 + Math.cos(a) * r, y0 + Math.sin(a) * r]); } line(p); };
    const drawLayer = () => {
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lctx.clearRect(0, 0, W, H);
      // faixas do gramado cortado
      for (let i = 0; i < 10; i++) {
        const y0 = i * PL / 10, y1 = (i + 1) * PL / 10;
        const [a, b] = proj(0, y0), [c] = proj(PW, y0), [d, e] = proj(PW, y1), [g] = proj(0, y1);
        lctx.fillStyle = i % 2 ? 'rgba(31,94,255,.07)' : 'rgba(31,94,255,.025)';
        lctx.beginPath(); lctx.moveTo(a, b); lctx.lineTo(c, b); lctx.lineTo(d, e); lctx.lineTo(g, e); lctx.closePath(); lctx.fill();
      }
      lctx.strokeStyle = 'rgba(130,180,255,.32)'; lctx.lineWidth = 1.3; lctx.lineJoin = 'round';
      line([[0, 0], [PW, 0], [PW, PL], [0, PL], [0, 0]]);
      line([[0, PL / 2], [PW, PL / 2]]);
      arc(34, PL / 2, 9.15);
      for (const [y, s] of [[0, 1], [PL, -1]]) {
        line([[13.84, y], [13.84, y + s * 16.5], [54.16, y + s * 16.5], [54.16, y]]);
        line([[24.84, y], [24.84, y + s * 5.5], [43.16, y + s * 5.5], [43.16, y]]);
        const py = y + s * 11, cut = Math.acos(5.5 / 9.15);
        if (s > 0) arc(34, py, 9.15, Math.PI / 2 - cut, Math.PI / 2 + cut); else arc(34, py, 9.15, -Math.PI / 2 - cut, -Math.PI / 2 + cut);
        line([[30.34, y], [30.34, y - s * 2.2], [37.66, y - s * 2.2], [37.66, y]]);
      }
      lctx.fillStyle = 'rgba(130,180,255,.5)';
      for (const [x, y] of [[34, PL / 2], [34, 11], [34, PL - 11]]) { const [a, b, k] = proj(x, y); lctx.beginPath(); lctx.arc(a, b, 3.5 * k, 0, 7); lctx.fill(); }
    };
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = pitch.clientWidth; H = pitch.clientHeight;
      if (!W || !H) return;
      pitch.width = layer.width = Math.round(W * dpr); pitch.height = layer.height = Math.round(H * dpr);
      if (W > 1023) {
        // desktop: campo atrás da carta, à direita
        zf = 3.1;
        const yNear = H * 1.12, yFar = H * .2;
        f = (yNear - yFar) / (1 / zn - 1 / zf); hy = yNear - f / zn;
        cx = W * .64; S = W * .52 / f;
      } else {
        // celular e tablet: a altura acompanha a largura, na mesma proporção do desktop (profundidade ≈ 0,58 × boca do campo),
        // para o campo não esticar no hero alto e estreito. Fica no primeiro ecrã, com as laterais de perto saindo da tela.
        zf = 2.5;
        const nearW = W * (W < 600 ? 2.2 : 1.5), span = nearW * .58;
        const vh = Math.min(H, innerHeight), yFar = vh * .17, yNear = yFar + span;
        f = (yNear - yFar) / (1 / zn - 1 / zf); hy = yNear - f / zn;
        cx = W * .5; S = nearW / (2 * f);
      }
      drawLayer();
    };

    // estado da bola
    const ball = { x: 0, y: 0, lift: 0 };
    const trail = [];
    const ptr = { x: 0, y: 0, active: false, last: -1e9 };
    let holder = 9, pass = null, holdUntil = 0, t = 0, visible = true, praf = 0, lastNow = performance.now();
    const playerPos = (i, list, time) => {
      const [x, y] = list[i];
      return proj(x + Math.sin(time * .55 + i * 1.7) * 1.4, y + Math.cos(time * .45 + i * 1.3) * 1.2);
    };
    const ease = (p) => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

    const frame = (now) => {
      const dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now;
      if (!visible || !W) { praf = 0; return; }          // fora da tela o loop para; o observer religa
      t += dt;
      const home = HOME.map((_, i) => playerPos(i, HOME, t));
      const following = ptr.active && now - ptr.last < 2200;

      if (following) {
        pass = null;
        const k = 1 - Math.pow(.0009, dt);             // suavização igual em qualquer taxa de quadros
        ball.x += (ptr.x - ball.x) * k; ball.y += (ptr.y - ball.y) * k; ball.lift *= .85;
      } else {
        if (!pass && t > holdUntil) {
          // volta ao jogo: passa para o jogador mais perto ou segue a jogada
          let to;
          if (ptr.active) { ptr.active = false; let best = 1e9; home.forEach((p, i) => { const d = (p[0] - ball.x) ** 2 + (p[1] - ball.y) ** 2; if (d < best) { best = d; to = i; } }); }
          else { const opts = NEXT[holder]; to = opts[Math.floor(Math.random() * opts.length)]; }
          pass = { from: [ball.x, ball.y], to, t0: t, dur: .95 + Math.random() * .3 };
        }
        if (pass) {
          const p = clamp((t - pass.t0) / pass.dur, 0, 1), e = ease(p), dst = home[pass.to];
          ball.x = pass.from[0] + (dst[0] - pass.from[0]) * e;
          ball.y = pass.from[1] + (dst[1] - pass.from[1]) * e;
          ball.lift = Math.sin(Math.PI * p) * 26 * (dst[2] || .5);
          if (p >= 1) { holder = pass.to; pass = null; holdUntil = t + .35 + Math.random() * .4; }
        } else {
          const p = home[holder]; ball.x += (p[0] + 10 * p[2] - ball.x) * .2; ball.y += (p[1] - ball.y) * .2; ball.lift *= .8;
        }
      }
      trail.push([ball.x, ball.y - ball.lift]); if (trail.length > 16) trail.shift();

      // desenho
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pitch.width, pitch.height);
      ctx.drawImage(layer, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bscale = clamp((ball.y - hy) / f * 1.4, .35, 1.4);

      // luz no gramado embaixo da bola
      const R = 240 * bscale + 60;
      const g = ctx.createRadialGradient(ball.x, ball.y, 0, ball.x, ball.y, R);
      g.addColorStop(0, 'rgba(56,201,255,.20)'); g.addColorStop(1, 'rgba(56,201,255,0)');
      ctx.fillStyle = g; ctx.fillRect(ball.x - R, ball.y - R, R * 2, R * 2);

      // estrutura do time (linhas fracas)
      ctx.strokeStyle = 'rgba(120,170,255,.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); LINKS.forEach(([a, b]) => { ctx.moveTo(home[a][0], home[a][1]); ctx.lineTo(home[b][0], home[b][1]); }); ctx.stroke();

      // as três opções de passe mais perto da bola
      const near = home.map((p, i) => [i, Math.hypot(p[0] - ball.x, p[1] - ball.y)]).sort((a, b) => a[1] - b[1]).slice(0, 3);
      const reach = Math.max(W, H) * .42;
      ctx.setLineDash([6, 7]); ctx.lineDashOffset = -t * 40; ctx.lineWidth = 1.6;
      near.forEach(([i, d]) => {
        const a = clamp(1 - d / reach, 0, 1); if (a <= 0) return;
        ctx.strokeStyle = `rgba(56,201,255,${(.85 * a).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(home[i][0], home[i][1]); ctx.lineTo(ball.x, ball.y); ctx.stroke();
      });
      ctx.setLineDash([]);

      // adversários: anéis vazados
      ctx.strokeStyle = 'rgba(160,190,240,.35)'; ctx.lineWidth = 1.4;
      AWAY.forEach((_, i) => { const [x, y, k] = playerPos(i, AWAY, t + 3); ctx.beginPath(); ctx.arc(x, y, 3 + 8.5 * k, 0, 7); ctx.stroke(); });

      // nosso time
      const lit = new Set(near.filter(([, d]) => d < reach).map(([i]) => i));
      home.forEach(([x, y, k], i) => {
        const r = 3 + 9 * k, on = lit.has(i);
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y + r * .9, r * 1.1, r * .35, 0, 0, 7); ctx.fill();
        if (on) { ctx.fillStyle = 'rgba(56,201,255,.18)'; ctx.beginPath(); ctx.arc(x, y, r * (2.1 + Math.sin(t * 5 + i) * .25), 0, 7); ctx.fill(); }
        ctx.fillStyle = on ? '#38c9ff' : '#1f5eff'; ctx.strokeStyle = on ? '#e9f6ff' : 'rgba(140,200,255,.8)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
      });

      // rastro e bola
      for (let i = 1; i < trail.length; i++) {
        ctx.strokeStyle = `rgba(56,201,255,${(i / trail.length * .55).toFixed(3)})`; ctx.lineWidth = (i / trail.length) * 5 * bscale + .5;
        ctx.beginPath(); ctx.moveTo(trail[i - 1][0], trail[i - 1][1]); ctx.lineTo(trail[i][0], trail[i][1]); ctx.stroke();
      }
      const br = 5.5 * bscale + 2;
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(ball.x, ball.y + br * .8, br * 1.1, br * .35, 0, 0, 7); ctx.fill();
      const by = ball.y - ball.lift;
      ctx.shadowColor = '#38c9ff'; ctx.shadowBlur = 16;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ball.x, by, br, 0, 7); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0a1f73'; ctx.beginPath(); ctx.arc(ball.x + br * .15, by - br * .1, br * .38, 0, 7); ctx.fill();

      praf = reduce ? 0 : requestAnimationFrame(frame);
    };

    resize();
    { const p = proj(...HOME[holder]); ball.x = p[0]; ball.y = p[1]; }
    let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { resize(); if (reduce) requestAnimationFrame(frame); }, 120); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !praf && !reduce) { lastNow = performance.now(); praf = requestAnimationFrame(frame); } }).observe(hero);
    const setPtr = (e) => { const r = pitch.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.active = true; ptr.last = performance.now(); };
    if (!reduce) {
      hero.addEventListener('pointermove', setPtr, { passive: true });
      hero.addEventListener('pointerdown', setPtr, { passive: true });
      hero.addEventListener('pointerleave', () => { ptr.last = -1e9; });
    }
    praf = requestAnimationFrame(frame);
  }

  /* ---------- hero: camadas em profundidade seguindo o ponteiro ---------- */
  if (hero && !reduce && finePointer) {
    const layers = $$('[data-depth]', hero);
    let raf = 0, nx = 0, ny = 0;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      nx = (e.clientX - r.left) / r.width - .5; ny = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; layers.forEach((l) => { const d = +l.dataset.depth; l.style.transform = `translate3d(${nx * d * 28}px, ${ny * d * 20}px, 0)`; }); });
    }, { passive: true });
    hero.addEventListener('pointerleave', () => layers.forEach((l) => { l.style.transform = ''; }));
  }

  /* ---------- letras gigantes que andam com a rolagem ---------- */
  const scrollers = $$('[data-scroll-x]');
  if (scrollers.length && !reduce) {
    let ticking = false;
    const upd = () => {
      ticking = false;
      scrollers.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) return;
        el.style.transform = `translate3d(${(r.top + r.height / 2 - innerHeight / 2) * +el.dataset.scrollX}px, 0, 0)`;
      });
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* ---------- carta do hero: inclina seguindo o ponteiro ---------- */
  const card = $('[data-tilt]');
  if (card && !reduce && finePointer) {
    const stage = card.closest('.hero__stage') || card.parentElement;
    stage.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.classList.add('is-tilting');
      card.style.setProperty('--ry', `${clamp((px - .5) * 22, -16, 16)}deg`);
      card.style.setProperty('--rx', `${clamp((.5 - py) * 16, -12, 12)}deg`);
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
    });
    stage.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      ['--rx', '--ry'].forEach((p) => card.style.setProperty(p, '0deg'));
    });
  }

  /* ---------- botões magnéticos ---------- */
  if (!reduce && finePointer) {
    $$('[data-magnet]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .35}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = '0 0'; });
    });
  }

  /* ---------- títulos: cada palavra sobe de dentro de uma máscara ---------- */
  $$('[data-split]').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  });

  /* ---------- revelar ao rolar ---------- */
  $$('[data-stagger]').forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
  const revealEls = $$('[data-split], [data-reveal], [data-stagger]');
  const done = (el) => {
    el.classList.add('is-in');
    $$('[data-count]', el).forEach((c) => countUp(c));
    // depois da entrada, solta o elemento para os efeitos de hover voltarem a valer
    if (el.hasAttribute('data-stagger')) setTimeout(() => el.removeAttribute('data-stagger'), 1600);
    if (el.hasAttribute('data-reveal')) setTimeout(() => el.removeAttribute('data-reveal'), 1600);
  };
  if (reduce || !('IntersectionObserver' in window)) revealEls.forEach((el) => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { done(e.target); io.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------- fitas cruzadas: andam sozinhas e aceleram com a rolagem ---------- */
  const tapes = $('[data-tapes]');
  if (tapes && !reduce) {
    const tracks = $$('[data-tape]', tapes).map((el) => ({ el, dir: +el.dataset.tape, x: 0, half: el.scrollWidth / 2 }));
    let vel = 0, lastY = scrollY, on = true, last = performance.now();
    addEventListener('resize', () => tracks.forEach((t) => { t.half = t.el.scrollWidth / 2; }));
    // o loop só roda com as fitas na tela; fora dela, para de vez (nada de quadro vazio)
    let raf = 0;
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) { last = performance.now(); vel = 0; raf = requestAnimationFrame(loop); }
    }).observe(tapes);
    addEventListener('scroll', () => { if (on) vel = clamp(vel + (scrollY - lastY) * .06, -14, 14); lastY = scrollY; }, { passive: true });
    function loop(now) {
      if (!on) { raf = 0; return; }
      const dt = Math.min(50, now - last) / 16.67; last = now;
      vel *= Math.pow(.92, dt);
      const boost = 1 + Math.abs(vel) * .6;
      tracks.forEach((t) => {
        t.x -= .6 * boost * t.dir * (vel < 0 ? -1 : 1) * dt;
        if (t.x <= -t.half) t.x += t.half; if (t.x > 0) t.x -= t.half;
        t.el.style.transform = `translate3d(${t.x.toFixed(2)}px,0,0)`;
      });
      tapes.style.setProperty('--skew', `${clamp(vel * 1.2, -10, 10).toFixed(2)}deg`);
      raf = requestAnimationFrame(loop);
    }
  }

  /* ---------- módulos: cada um acende uma parte do quadro tático ---------- */
  const board = $('[data-board]');
  const mods = $$('[data-mods] .mod');
  if (board && mods.length) {
    const tags = { todos: '4-3-1-2', tatica: 'Formação', ataque: 'Ataque', defesa: 'Defesa', elenco: 'Elenco', competitivo: 'Divisão 1' };
    const ballAt = { todos: [163, 263], tatica: [163, 163], ataque: [152, 36], defesa: [164, 392], elenco: [83, 238], competitivo: [150, 220] };
    const ballEl = $('.board__ball', board);
    const show = (zone) => {
      board.dataset.zone = zone;
      $('[data-board-tag]', board).textContent = tags[zone] || '';
      $$('[data-z]', board).forEach((el) => el.classList.toggle('is-lit', el.dataset.z.split(' ').includes(zone)));
      if (ballEl && ballAt[zone]) { ballEl.style.cx = ballAt[zone][0] + 'px'; ballEl.style.cy = ballAt[zone][1] + 'px'; }
    };
    mods.forEach((m) => m.addEventListener('click', () => {
      mods.forEach((o) => { o.classList.toggle('is-on', o === m); o.setAttribute('aria-pressed', String(o === m)); });
      show(m.dataset.zone);
    }));
    show('todos');
  }

  /* ---------- cartas com brilho holográfico que segue o ponteiro ---------- */
  if (finePointer && !reduce) {
    $$('[data-holo]').forEach((c) => c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      c.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    }));
  }

  /* ---------- cursor de anel (só mouse) ---------- */
  if (finePointer && !reduce) {
    const ring = document.createElement('div'), dot = document.createElement('div');
    ring.className = 'cursor is-hidden'; dot.className = 'cursor-dot'; dot.style.opacity = '0';
    ring.setAttribute('aria-hidden', 'true'); dot.setAttribute('aria-hidden', 'true');
    document.body.append(ring, dot);
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, last = performance.now(), raf = 0;
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      ring.classList.remove('is-hidden'); dot.style.opacity = '1';
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      ring.classList.toggle('is-link', !!e.target.closest('a, button, select, label, [data-holo]'));
    });
    document.addEventListener('pointerleave', () => { ring.classList.add('is-hidden'); dot.style.opacity = '0'; });
    // o anel alcança o ponteiro e o loop dorme até o mouse mexer de novo
    function loop(now) {
      const k = 1 - Math.pow(.00002, Math.min(50, now - last) / 1000); last = now;
      rx += (x - rx) * k; ry += (y - ry) * k;
      if (Math.abs(x - rx) < .1 && Math.abs(y - ry) < .1) { rx = x; ry = y; raf = 0; }
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      if (raf) raf = requestAnimationFrame(loop);
    }
  }

  /* ---------- formulários: erros embaixo de cada campo ---------- */
  // troca de página com a cortina azul (mesma transição dos links)
  const goTo = (url) => {
    try { sessionStorage.setItem('kzNav', '1'); } catch (_) {}
    $('.curtain')?.classList.add('is-on');
    setTimeout(() => { location.href = url; }, reduce ? 0 : 560);
  };

  $$('form[data-validate]').forEach((form) => {
    const status = $('[data-form-status]', form);
    const submit = $('button[type="submit"]', form);
    const check = (f) => {
      if (f.type === 'checkbox') return !f.required || f.checked;
      if (f.type === 'radio') return !f.required || !!form.querySelector(`input[name="${f.name}"]:checked`);
      const v = f.value.trim();
      if (f.required && !v) return false;
      if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return false;
      if (f.type === 'tel' && v && (v.replace(/\D/g, '').length < 10 || v.replace(/\D/g, '').length > 13)) return false;
      return true;
    };
    const mark = (f, ok) => {
      const err = document.getElementById(f.getAttribute('aria-describedby'));
      if (ok) f.removeAttribute('aria-invalid'); else f.setAttribute('aria-invalid', 'true');
      if (err) err.hidden = ok;
    };
    $$('input, select', form).forEach((f) => ['input', 'change'].forEach((ev) => f.addEventListener(ev, () => {
      // rádios: marcar um limpa o erro do grupo inteiro
      const grupo = f.type === 'radio' ? $$(`input[name="${f.name}"]`, form) : [f];
      grupo.forEach((g) => { if (g.hasAttribute('aria-invalid')) mark(g, check(g)); });
    })));
    const busy = (on) => { if (!submit) return; submit.disabled = on; submit.textContent = on ? 'Enviando…' : submit.dataset.label; };
    if (submit) submit.dataset.label = submit.textContent;

    form.addEventListener('submit', async (e) => {
      const vistos = new Set();   // um grupo de rádios conta como um campo só
      const bad = $$('input[required], select[required]', form).filter((f) => { const ok = check(f); mark(f, ok); if (ok || (f.type === 'radio' && vistos.has(f.name))) return false; vistos.add(f.name); return true; });
      if (bad.length) {
        e.preventDefault();
        if (status) status.textContent = bad.length === 1 ? 'Corrija o campo marcado.' : `Corrija os ${bad.length} campos marcados.`;
        bad[0].focus();
        return;
      }
      if (status) status.textContent = '';
      if (!form.hasAttribute('data-static')) { busy(true); return; }   // versão PHP: o servidor grava e redireciona

      // versão HTML: sem servidor. Envia para o serviço de formulário (se configurado), guarda o resumo
      // na sessão do navegador e segue para o checkout do plano ou para a página de confirmação.
      e.preventDefault();
      const cfg = window.KZ_CONFIG || {};
      const plano = form.plano.value;
      if (form.site?.value) { goTo('obrigado.html'); return; }       // campo-armadilha: robô
      const dados = {
        plano, planoTexto: form.querySelector('input[name="plano"]:checked')?.dataset.label || plano,
        nome: form.nome.value.trim(), email: form.email.value.trim(), whatsapp: form.whatsapp.value.replace(/\D/g, ''),
        data: new Date().toISOString(),
      };
      busy(true);
      if (cfg.endpoint) {
        try {
          const r = await fetch(cfg.endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
          if (!r.ok) throw new Error(r.status);
        } catch (_) {
          busy(false);
          if (status) status.textContent = 'Não foi possível enviar agora. Confira sua internet e tente de novo.';
          return;
        }
      }
      try { sessionStorage.setItem('kzInscricao', JSON.stringify(dados)); } catch (_) {}
      goTo(cfg.pagamento?.[plano] || 'obrigado.html');
    });
  });
  // voltar com o botão do navegador depois de enviar: o botão não pode ficar travado em "Enviando…"
  addEventListener('pageshow', (e) => { if (e.persisted) $$('form[data-validate] button[type="submit"]').forEach((b) => { b.disabled = false; if (b.dataset.label) b.textContent = b.dataset.label; }); });

  /* ---------- confirmação (versão HTML): monta o resumo guardado na sessão ---------- */
  const doneView = $('[data-done]');
  if (doneView) {
    let d = null;
    try { d = JSON.parse(sessionStorage.getItem('kzInscricao') || 'null'); } catch (_) {}
    if (d && d.nome) {
      const fone = (w) => w.length >= 12 ? `+${w.slice(0, 2)} (${w.slice(2, 4)}) ${w.slice(4, -4)}-${w.slice(-4)}` : w.length >= 10 ? `(${w.slice(0, 2)}) ${w.slice(2, -4)}-${w.slice(-4)}` : w;
      const val = { primeiro: d.nome.split(/\s+/)[0], nome: d.nome, plano: d.planoTexto, email: d.email, whatsapp: fone(d.whatsapp) };
      $$('[data-fill]', doneView).forEach((el) => { el.textContent = val[el.dataset.fill] ?? ''; });
      const wa = $('[data-wa-done]', doneView);
      if (wa) {
        const u = new URL(wa.href);
        u.searchParams.set('text', `Oi, Kauê! Acabei de me inscrever no plano ${d.planoTexto.split(',')[0]} do curso. Meu nome é ${d.nome}.`);
        wa.href = u.href;
      }
      doneView.hidden = false;
      $('[data-done-empty]')?.setAttribute('hidden', '');
    }
  }

  // pré-seleciona o plano vindo dos botões (?plano=essencial | completo)
  const plano = new URLSearchParams(location.search).get('plano');
  const opcao = plano && $$('input[name="plano"]').find((r) => r.value === plano);
  if (opcao) opcao.checked = true;
})();

(() => {
  const replay = document.querySelector('[data-match-replay]');
  if (!replay) return;
  const events = Array.from(replay.querySelectorAll('[data-lance]'));
  const time = replay.querySelector('[data-match-time]');
  const score = replay.querySelector('[data-match-score]');
  const status = replay.querySelector('[data-match-status]');
  const positions = [[72,45],[22,29],[45,65],[19,50],[12,70],[48,47]];
  let active = 0;
  let pending = false;
  const select = (index) => {
    if (index === active) return;
    events[active].removeAttribute('aria-current');
    const event = events[index];
    event.setAttribute('aria-current', 'step');
    [time.textContent, score.textContent, status.textContent] = event.dataset.lance.split('|');
    replay.style.setProperty('--ball-x', positions[index][0] + '%');
    replay.style.setProperty('--ball-y', positions[index][1] + '%');
    replay.style.setProperty('--team-shift', [0,-6,8,-9,-12,0][index] + 'px');
    replay.style.setProperty('--away-shift', [0,-10,5,-12,-15,0][index] + 'px');
    active = index;
  };
  events.forEach((event, index) => {
    event.addEventListener('click', () => select(index));
  });
  window.addEventListener('scroll', () => {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(() => {
      pending = false;
      const point = window.innerHeight * .56;
      const timeline = events[0].parentElement.parentElement.getBoundingClientRect();
      if (point < timeline.top || point > timeline.bottom) return;
      const index = events.findIndex((event) => event.getBoundingClientRect().bottom >= point);
      if (index !== -1) select(index);
    });
  }, { passive: true });
})();
