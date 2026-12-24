// Draws each commodity as a tray of its own seeds, ore or stones.
// Usage: Grains.draw(canvas, 'sesame', 7)
const Grains = (() => {
  // size: length of one piece in px. ratio: width / length. cols: piece colours. bed: colour seen in the gaps.
  const KINDS = {
    sesame:     { size: 17, ratio: .58, bed: '#8d6a3c', cols: ['#f3e3bf', '#ead5a6', '#f8edd2', '#dfc58f'], shape: 'drop' },
    soybean:    { size: 27, ratio: .86, bed: '#8a6428', cols: ['#e9cd8b', '#dfbd73', '#f0daa4'], shape: 'oval', mark: 'hilum' },
    cowpea:     { size: 28, ratio: .68, bed: '#4a2a17', cols: ['#b9794a', '#a8673a', '#c98d5d', '#98582f'], shape: 'bean', mark: 'eye' },
    egusi:      { size: 36, ratio: .62, bed: '#8b7444', cols: ['#f6ebcb', '#efe0b6', '#faf3dd'], shape: 'drop', mark: 'rim' },
    groundnut:  { size: 31, ratio: .66, bed: '#4d1a14', cols: ['#b5523f', '#a44433', '#c4664f', '#93382b'], shape: 'oval', mark: 'tip' },
    sorghum:    { size: 19, ratio: .92, bed: '#4b1c10', cols: ['#b8583a', '#cf7750', '#a3472d', '#d98d63'], shape: 'oval', mark: 'dot' },
    maize:      { size: 33, ratio: .82, bed: '#8a5205', cols: ['#f3b52d', '#eaa31a', '#f8c650'], shape: 'kernel', mark: 'pale' },
    cashew:     { size: 54, ratio: .64, bed: '#38302a', cols: ['#8d8073', '#a09284', '#7c6f63', '#988a76'], shape: 'bean', mark: 'scar' },
    lepidolite: { size: 66, ratio: .82, bed: '#4c3f5e', cols: ['#b9a2cf', '#a78dc2', '#cdbbdc', '#9a86b0'], shape: 'rock' },
    galena:     { size: 60, ratio: .92, bed: '#23262b', cols: ['#7f8791', '#969ea8', '#686f79', '#aab1ba'], shape: 'cube' },
    cassiterite:{ size: 40, ratio: .84, bed: '#120d0b', cols: ['#43332a', '#574236', '#33261f', '#6c5343'], shape: 'rock' },
    barite:     { size: 64, ratio: .8,  bed: '#7c675c', cols: ['#e8dcd2', '#dbc9bd', '#f2e9e2', '#cdb6a8'], shape: 'rock' },
    sapphire:   { size: 50, ratio: .8,  bed: '#e6e2dd', cols: ['#2347a8', '#1b3890', '#2f5cc4', '#17307c'], shape: 'gem', sides: 10 },
    tourmaline: { size: 62, ratio: .56, bed: '#e6e2dd', cols: ['#d2427f', '#2f8f6a', '#b92f6d', '#3ba67d'], shape: 'gem', sides: 8 },
    aquamarine: { size: 54, ratio: .7,  bed: '#d9d5d0', cols: ['#7fc6d6', '#68b5c9', '#98d3df'], shape: 'gem', sides: 8 },
  };

  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = (hex, to, a) => {
    const n = parseInt(hex.slice(1), 16), m = parseInt(to.slice(1), 16);
    const c = [16, 8, 0].map(s => Math.round((n >> s & 255) * (1 - a) + (m >> s & 255) * a));
    return `rgb(${c})`;
  };
  const tone = (hex, v) => v >= 0 ? mix(hex, '#ffffff', v) : mix(hex, '#0c0508', -v);

  function outline(k, L, W, r) {
    const p = new Path2D();
    if (k.shape === 'drop') {
      p.moveTo(-L, 0); p.bezierCurveTo(-L * .5, -W * .75, L * .1, -W * 1.15, L * .62, -W * .85);
      p.bezierCurveTo(L * 1.12, -W * .45, L * 1.12, W * .45, L * .62, W * .85);
      p.bezierCurveTo(L * .1, W * 1.15, -L * .5, W * .75, -L, 0);
    } else if (k.shape === 'bean') {
      p.moveTo(-L, W * .15); p.bezierCurveTo(-L, -W * 1.1, -L * .3, -W * 1.1, 0, -W);
      p.bezierCurveTo(L * .5, -W * 1.1, L * 1.05, -W * .8, L, W * .2);
      p.bezierCurveTo(L * .95, W * 1.1, L * .4, W * .95, L * .1, W * .5);
      p.bezierCurveTo(-L * .15, W * .4, -L * .3, W * .95, -L * .6, W * .95);
      p.bezierCurveTo(-L * .9, W * .95, -L, W * .6, -L, W * .15);
    } else if (k.shape === 'kernel') {
      p.moveTo(-L, 0); p.quadraticCurveTo(-L * .9, -W * .5, -L * .3, -W * .75);
      p.lineTo(L * .6, -W); p.quadraticCurveTo(L * 1.05, -W * .9, L * .95, -W * .2);
      p.quadraticCurveTo(L * .85, 0, L * .95, W * .3); p.quadraticCurveTo(L * 1.02, W * .95, L * .55, W);
      p.lineTo(-L * .3, W * .7); p.quadraticCurveTo(-L * .9, W * .5, -L, 0);
    } else p.ellipse(0, 0, L, W, 0, 0, 7);
    return p;
  }

  // One finished piece on its own small canvas, lit from the top left whatever way it is turned.
  function piece(k, r, dpr) {
    const len = k.size * (.86 + r() * .3), pad = len * .35 + 4, box = len + pad * 2;
    const c = document.createElement('canvas'); c.width = c.height = Math.ceil(box * dpr);
    const g = c.getContext('2d'); g.scale(dpr, dpr); g.translate(box / 2, box / 2);
    const L = len / 2, W = L * k.ratio, ang = r() * Math.PI * 2, col = k.cols[r() * k.cols.length | 0];
    const shade = () => { g.shadowColor = 'rgba(16,6,8,.5)'; g.shadowBlur = len * .13 * dpr; g.shadowOffsetX = len * .05 * dpr; g.shadowOffsetY = len * .09 * dpr; };
    const clear = () => { g.shadowColor = 'transparent'; };

    if (k.shape === 'rock' || k.shape === 'cube' || k.shape === 'gem') {
      const gem = k.shape === 'gem', cube = k.shape === 'cube';
      const n = gem ? k.sides : cube ? 4 + (r() * 3 | 0) : 7 + (r() * 4 | 0), pts = [];
      for (let i = 0; i < n; i++) {
        const a = (i + (gem ? .5 : (r() - .5) * .55)) / n * Math.PI * 2, rad = gem ? 1 : .8 + r() * .28;
        const x = Math.cos(a) * L * rad, y = Math.sin(a) * W * rad;
        pts.push([x * Math.cos(ang) - y * Math.sin(ang), x * Math.sin(ang) + y * Math.cos(ang)]);
      }
      const poly = ps => { const p = new Path2D(); ps.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); return p; };
      shade(); g.fillStyle = col; g.fill(poly(pts)); clear();
      const ox = gem ? 0 : (r() - .5) * L * .5, oy = gem ? 0 : (r() - .5) * W * .5, t = gem ? .56 : cube ? .12 : .16 + r() * .3;
      const inner = pts.map(([x, y]) => [ox + (x - ox) * t, oy + (y - oy) * t]);
      pts.forEach((p, i) => {
        const j = (i + 1) % n, q = pts[j], mx = (p[0] + q[0]) / 2 - ox, my = (p[1] + q[1]) / 2 - oy, d = Math.hypot(mx, my) || 1;
        const light = (-mx * .6 - my * .8) / d;
        g.fillStyle = tone(col, gem ? light * .38 + (i % 2 ? .16 : -.12) : light * .36 + (r() - .5) * .18);
        const f = poly([p, q, inner[j], inner[i]]); g.fill(f); g.strokeStyle = g.fillStyle; g.lineWidth = .6; g.stroke(f);
      });
      g.fillStyle = tone(col, gem ? .12 : .1); g.fill(poly(inner));
      if (gem) {
        const table = poly(inner), gr = g.createLinearGradient(-L * .4, -L * .4, L * .4, L * .4);
        gr.addColorStop(0, 'rgba(255,255,255,.62)'); gr.addColorStop(.42, 'rgba(255,255,255,.08)'); gr.addColorStop(.6, 'rgba(0,0,20,.22)'); gr.addColorStop(1, 'rgba(255,255,255,.28)');
        g.fillStyle = gr; g.fill(table); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .8; g.stroke(table);
      } else {
        g.save(); g.clip(poly(pts));
        for (let i = 0; i < 16; i++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.28)' : 'rgba(20,8,14,.2)'; g.fillRect((r() - .5) * len, (r() - .5) * len, 1 + r() * 1.8, .8 + r()); }
        g.restore();
      }
      return { c, box };
    }

    const body = outline(k, L, W, r);
    g.save(); g.rotate(ang); shade(); g.fillStyle = col; g.fill(body); clear(); g.clip(body);
    if (k.mark === 'rim') { g.strokeStyle = 'rgba(166,128,62,.5)'; g.lineWidth = len * .1; g.stroke(body); }
    if (k.mark === 'pale') { g.fillStyle = 'rgba(255,240,205,.85)'; g.beginPath(); g.ellipse(-L * .95, 0, L * .5, W * .5, 0, 0, 7); g.fill(); }
    if (k.mark === 'tip') { g.fillStyle = 'rgba(255,226,205,.6)'; g.beginPath(); g.ellipse(-L, 0, L * .22, W * .3, 0, 0, 7); g.fill(); }
    g.rotate(-ang);
    const gr = g.createLinearGradient(-L * .8, -L * .8, L * .8, L * .8);
    gr.addColorStop(0, 'rgba(255,255,255,.42)'); gr.addColorStop(.42, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(48,14,10,.46)');
    g.fillStyle = gr; g.fillRect(-len, -len, len * 2, len * 2);
    g.rotate(ang);
    if (r() < .55) {
      if (k.mark === 'hilum') { g.fillStyle = 'rgba(70,40,18,.7)'; g.beginPath(); g.ellipse(0, W * .5, L * .24, W * .1, 0, 0, 7); g.fill(); }
      if (k.mark === 'eye') { g.fillStyle = '#f2e6d2'; g.beginPath(); g.ellipse(0, W * .42, L * .34, W * .26, 0, 0, 7); g.fill(); g.fillStyle = '#2b1610'; g.beginPath(); g.ellipse(0, W * .42, L * .17, W * .12, 0, 0, 7); g.fill(); }
      if (k.mark === 'dot') { g.fillStyle = 'rgba(48,18,12,.75)'; g.beginPath(); g.ellipse(L * .55, 0, L * .2, L * .2, 0, 0, 7); g.fill(); }
      if (k.mark === 'scar') { g.fillStyle = 'rgba(40,30,24,.5)'; g.beginPath(); g.ellipse(-L * .82, W * .1, L * .13, W * .3, 0, 0, 7); g.fill(); }
    }
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.ellipse(-L * .24, -L * .3 * k.ratio, L * .17, L * .08, -.7, 0, 7); g.fill();
    return { c, box };
  }

  const cache = {};
  function pieces(kind, dpr) {
    const key = kind + dpr;
    if (!cache[key]) { const r = rng(kind.length * 977 + kind.charCodeAt(0)); cache[key] = Array.from({ length: 34 }, () => piece(KINDS[kind], r, dpr)); }
    return cache[key];
  }

  function draw(canvas, kind, seed = 1) {
    const k = KINDS[kind], w = canvas.clientWidth, h = canvas.clientHeight;
    if (!k || !w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr; canvas.height = h * dpr;
    const g = canvas.getContext('2d'), r = rng(seed * 7919), set = pieces(kind, dpr), gem = k.shape === 'gem';
    g.scale(dpr, dpr); g.fillStyle = k.bed; g.fillRect(0, 0, w, h);
    const small = Math.min(1, Math.max(.5, Math.min(w, h) / 150));
    for (let layer = 0; layer < (gem ? 1 : 3); layer++) {
      const step = k.size * small * (gem ? 1.22 : .66), spots = [];
      for (let y = -step; y < h + step; y += step) for (let x = -step; x < w + step; x += step)
        spots.push([x + (r() - .5) * step * (gem ? .3 : 1), y + (r() - .5) * step * (gem ? .3 : 1)]);
      spots.sort(() => r() - .5);
      spots.forEach(([x, y]) => { const s = set[r() * set.length | 0], b = s.box * small; g.drawImage(s.c, x - b / 2, y - b / 2, b, b); });
      if (!gem && layer < 2) { g.fillStyle = 'rgba(26,8,10,.24)'; g.fillRect(0, 0, w, h); }
    }
  }

  const seen = new WeakMap();
  const ro = new ResizeObserver(es => es.forEach(({ target: c }) => {
    const size = c.clientWidth + 'x' + c.clientHeight;
    if (seen.get(c) !== size) { seen.set(c, size); draw(c, c.dataset.grain, +c.dataset.seed || 1); }
  }));
  return { draw, watch: root => root.querySelectorAll('canvas[data-grain]').forEach(c => { if (!seen.has(c)) ro.observe(c); }), kinds: Object.keys(KINDS) };
})();
