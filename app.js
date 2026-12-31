// ---------- State ----------
const KEY = 'earthy-lifeboat-v2', $ = s => document.querySelector(s), main = $('#main');
const STEPS = ['Won', 'Paid', 'Inspected', 'Delivered', 'Seller paid'];
const STAGE = { payment: 1, paid: 2, inspected: 3, delivered: 4, settled: 5 };
let S = load();
const F = { agro: { kind: '', state: '', sort: 'soon' }, minerals: { kind: '', state: '', sort: 'soon' } };
let pending = null;

function load() {
  let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!s || !Array.isArray(s.lots)) s = { lots: sampleLots(), rate: 3, next: 1060, draft: {} };
  s.custom ||= {}; Object.assign(GOODS, s.custom); for (const k in s.custom) FIND[k] = s.custom[k].name.toLowerCase();
  s.lots = s.lots.filter(l => GOODS[l.kind]);
  // Bring sample auctions nobody here has bid on back to life if they ended while the page was closed.
  const now = Date.now();
  s.lots.forEach(l => { if (l.status === 'live' && l.sample && l.ends < now && !l.bids.some(b => (b.me || b.by))) while (l.ends < now) l.ends += 24 * H; });
  // Sample auctions that ran out in an old tab, with nobody here involved, start again so the demo is never empty.
  const fresh = sampleLots();
  s.lots = s.lots.map(l => l.sample && ['payment', 'unsold'].includes(l.status) && !l.byAdmin && !l.bids.some(b => (b.me || b.by)) && now - l.ends > 6 * H ? fresh.find(f => f.id === l.id && f.status === 'live') || l : l);
  return upgrade(s);
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

// ---------- Helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const short = n => n >= 1e9 ? '₦' + +(n / 1e9).toFixed(2) + 'bn' : n >= 1e6 ? '₦' + +(n / 1e6).toFixed(1) + 'm' : naira(n);
const good = l => l.unit ? { ...GOODS[l.kind], unit: l.unit } : GOODS[l.kind];
const tonnes = l => l.qty * UNITS[good(l).unit], small = l => good(l).gem || good(l).fine;
const top_ = l => l.bids[l.bids.length - 1];
const price = l => top_(l) ? top_(l).amt : l.start;
const total = l => price(l) * l.qty;
const fee = l => total(l) * (l.rate ?? S.rate) / 100;
const qty = l => `${l.qty.toLocaleString('en-NG')} ${unitName(good(l).unit, l.qty)}`;
const step = l => { const p = price(l) * .01, m = 10 ** Math.floor(Math.log10(p)); return Math.ceil(p / m) * m; };
const least = l => top_(l) ? price(l) + step(l) : l.start;
const byId = id => S.lots.find(l => l.id === +id);
const live = () => S.lots.filter(l => l.status === 'live');
// Photos come in three sizes, so a page downloads no more than it shows: sm for rows, md for cards, lg for the big photo on a lot.
const pic = (kind, photo, size = 'md') => photo ? `<img src="${photo}" alt="">` : GOODS[kind].nophoto ? `<span class="nopic ${GOODS[kind].market}"><b>${GOODS[kind].name}</b></span>` : `<img src="img/${size}/${kind}.webp" alt="" loading="lazy" decoding="async" style="object-position:${GOODS[kind].pos || '50% 50%'}">`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
function left(ms) {
  if (ms <= 0) return 'Ended';
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`;
}
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
const clock = l => `<time data-ends="${l.ends}" class="${l.ends - Date.now() < 3 * H ? 'soon' : ''}">${left(l.ends - Date.now())}</time>`;
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); }

// ---------- Home ----------
const shownIn = m => Object.keys(GOODS).filter(k => GOODS[k].market === m && !GOODS[k].nophoto), AGRO = shownIn('agro'), ROCKS = shownIn('minerals');
const HOW_MANY = m => CATALOGUE[m].reduce((n, g) => n + g[2].filter(k => !S.off.goods[k]).length, 0);
const RIMS = ['#0b7a41', '#d3202a', '#ffc91f', '#121512'];
let spin = 0, spinT, paused = calm;
const lotOf = k => live().filter(l => l.kind === k).sort((a, b) => a.ends - b.ends)[0];
function home() {
  const soon = live().filter(l => good(l).market === 'agro').sort((a, b) => a.ends - b.ends).slice(0, 5);
  return `
  <section class="hero win">
    <div class="wrap hero-in">
      <div class="say">
        <h1 class="stretch">Nigeria's harvest, sold to the highest bidder</h1>
        <p>Cocoa, cashew, sesame, ginger and more, straight from farmers and traders. Verified buyers bid until the clock runs out.</p>
        <div class="acts"><a class="btn" href="#agro">See live auctions</a><a class="btn quiet" href="#sell">Sell your produce</a></div>
        ${signedIn('buyer') || signedIn('seller') ? '' : '<p class="free">Look around freely. You only need an account to bid or sell. <a href="#login">Log in or register</a></p>'}
      </div>
      <div class="wheel" role="group" aria-label="Ten products we trade">
        <div class="ring">${AGRO.map((k, i) => `<button class="bowl" data-bowl="${i}" style="--rim:${RIMS[i % 4]}" aria-label="Show ${GOODS[k].name}"><span>${pic(k, '', 'sm').replace('loading="lazy" ', '')}</span></button>`).join('')}</div>
        <div class="tag" id="tag"></div>
        <div class="turn"><button data-act="turn" data-by="-1" aria-label="Previous product">Back</button><button data-act="pause" id="pause">${paused ? 'Play' : 'Pause'}</button><button data-act="turn" data-by="1" aria-label="Next product">Next</button></div>
      </div>
    </div>
  </section>
  <div class="ticker" aria-label="Current prices"><div class="run">${[0, 1].map(n => `<ul ${n ? 'aria-hidden="true"' : ''}>${live().map(l => `<li><a href="#lot-${l.id}" ${n ? 'tabindex="-1"' : ''}>${good(l).name} <b data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</b></a></li>`).join('')}</ul>`).join('')}</div></div>
  <section class="sec wrap sheet">
    <div class="head"><h2>Closing soonest</h2><a class="go" href="#agro">See all ${live().filter(l => good(l).market === 'agro').length} agro lots</a></div>
    <ul class="rows rise">${soon.map(l => `<li data-row="${l.id}">
      <div class="pic">${pic(l.kind, l.photo, 'sm')}</div>
      <div><h3><a href="#lot-${l.id}">${good(l).name}</a></h3><p class="soft">${qty(l)}, ${l.state}. Lot ${l.id}</p></div>
      <div><p class="price big" data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</p><p class="soft" data-count="${l.id}">${count(l)}</p></div>
      <p class="when">${clock(l)} left</p>
      <a class="btn dark small" href="#lot-${l.id}" aria-label="Bid on ${good(l).name}, lot ${l.id}">Place a bid</a></li>`).join('')}</ul>
  </section>
  <section class="rocks">
    <div class="wrap head"><div><h2>Raw minerals and rough gemstones</h2><p>Uncut and unprocessed, the way they leave the ground.</p></div><a class="go" href="#minerals">See all raw minerals</a></div>
    <div class="strips">${ROCKS.map(k => { const l = lotOf(k); return `<a href="${l ? '#lot-' + l.id : '#minerals'}">${pic(k)}<span class="cap"><b>${GOODS[k].name}</b>${l ? `<span class="more"><span data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</span><span>${qty(l)} from ${l.state}</span></span>` : ''}</span></a>`; }).join('')}</div>
  </section>
  <section class="haul win"><div class="wrap">
    <div class="haul-head"><h2>Choose how your goods travel</h2><p>Pick a route and compare the ways to move a lot, from collecting it yourself to a truck all the way to the port.</p></div>
    ${haulBox()}
  </div></section>
  <section class="sec wrap sheet split">
    <div><h2>How a sale works</h2>${stepList()}</div>
    ${calcBox()}
  </section>
  <section class="band"><div class="wrap"><div><h2>Have a harvest ready to sell?</h2><p>Pick from ${HOW_MANY('agro')} farm products and ${HOW_MANY('minerals')} minerals, or add your own. Our team checks your papers before a lot goes live.</p></div><a class="btn black" href="#sell">Sell a lot</a></div></section>`;
}
// Bowls start with small photos. The front one, and the one coming next, swap to a sharper copy once it has arrived.
function sharpen(bowl) {
  const img = bowl.querySelector('img'); if (!img || !img.src.includes('/sm/')) return;
  const big = new Image(), go = () => { big.onload = () => { img.src = big.src; }; big.src = img.src.replace('/sm/', '/md/'); };
  document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
}
function turn(by, to) {
  const n = AGRO.length, bowls = [...document.querySelectorAll('.bowl')]; if (!bowls.length) return;
  spin = to ?? spin + by;
  const w = $('.ring').clientWidth, big = bowls[0].offsetWidth, rx = Math.max(60, (w - big * .5) / 2), ry = big * .42;
  bowls.forEach((b, i) => {
    let d = ((i - spin) % n + n) % n; if (d > n / 2) d -= n;
    const t = d / n * Math.PI * 2, near = (1 + Math.cos(t)) / 2, s = .27 + .73 * near ** 2.4;
    b.style.transform = `translate(-50%,-50%) translate(${(Math.sin(t) * rx).toFixed(1)}px,${(ry * (near - .55) * 1.5).toFixed(1)}px) scale(${s.toFixed(3)}) rotate(${d * 24}deg)`;
    b.style.zIndex = Math.round(near * 50); b.classList.toggle('on', !d); b.tabIndex = d ? 0 : -1;
    if (!d || d === 1) sharpen(b);
  });
  const k = AGRO[((spin % n) + n) % n], l = lotOf(k), tag = $('#tag');
  tag.innerHTML = `<div><b>${GOODS[k].name}</b>${l ? `<p><span class="price" data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</span></p><p class="soft">${qty(l)}, ${l.state}. ${clock(l)} left</p>` : '<p class="soft">No open lot today</p>'}</div>${l ? `<a class="btn small" href="#lot-${l.id}">Bid now</a>` : `<a class="btn small" href="#sell">Sell yours</a>`}`;
  if (!calm && !document.hidden) tag.firstElementChild.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function roll() { clearInterval(spinT); if (!paused && $('.wheel')) spinT = setInterval(() => { if (!document.hidden && !$('.wheel')?.matches(':hover,:focus-within')) turn(1); }, 3200); }

// Five-colour opening, shown once per visit. Any click or key skips it.
function opening() {
  let seen; try { seen = sessionStorage.getItem('el-open'); sessionStorage.setItem('el-open', '1'); } catch {}
  if (calm || seen || route() !== 'home') return;
  const o = document.createElement('div'); o.className = 'opening'; o.setAttribute('aria-hidden', 'true');
  o.innerHTML = `<i></i><i></i><i></i><i></i><i></i><div class="mark">${$('.logo svg').outerHTML}<b>Earthy Lifeboat</b></div>`;
  document.body.append(o); const end = () => o.remove();
  setTimeout(end, 1500); ['pointerdown', 'keydown', 'wheel'].forEach(e => addEventListener(e, end, { once: true, passive: true }));
}
// A burst of seeds in the five colours when a bid lands.
function burst(from) {
  if (calm || !from) return;
  const b = from.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  for (let i = 0; i < 34; i++) {
    const s = document.createElement('i'); s.className = 'seed'; s.style.cssText = `left:${x}px;top:${y}px;background:${['#0b7a41', '#ffc91f', '#d3202a', '#121512', '#ffffff'][i % 5]}`;
    document.body.append(s); const t = Math.random() * Math.PI * 2, r = 90 + Math.random() * 190;
    s.animate([{ transform: 'translate(-50%,-50%) scale(.4)' }, { transform: `translate(${Math.cos(t) * r}px,${Math.sin(t) * r - 90}px) rotate(${r * 2}deg)`, offset: .55, easing: 'cubic-bezier(.4,0,1,1)' }, { transform: `translate(${Math.cos(t) * r * 1.25}px,${Math.sin(t) * r + 260}px) rotate(${r * 4}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => s.remove();
  }
}
const watcher = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); watcher.unobserve(e.target); } }), { threshold: .15 });

// ---------- Logistics ----------
// Sample rates. Replace these with real quotes from transport partners.
const SHIP = {
  collect: { name: 'Collect it yourself', text: 'Send your own truck to the seller. We weigh the goods and hand them over.', gem: true, cost: () => 0, days: () => 1 },
  shared: { name: 'Shared truck', text: 'Your bags ride with other loads. Best for small lots of up to 15 tonnes.', max: 15, cost: (km, t) => Math.max(60000, km * t * S.set.sharedKm), days: km => Math.ceil(km / 350) + 3 },
  full: { name: 'Full truck', text: 'A 30-tonne trailer that carries only your goods, door to door.', cost: (km, t) => Math.ceil(t / 30) * (S.set.truckBase + km * S.set.truckKm), days: km => Math.ceil(km / 400) + 1 },
  port: { name: 'Truck to the port', text: 'Full truck to Apapa in Lagos or Onne in Rivers, with port handling for export.', port: true, cost: (km, t) => Math.ceil(t / 30) * (S.set.truckBase + km * S.set.truckKm) + t * S.set.port, days: km => Math.ceil(km / 400) + 4 },
  courier: { name: 'Insured courier', text: 'Sealed, tracked and insured. For rough gemstones only.', gem: true, only: true, cost: () => S.set.courier, days: () => 2 },
};
const R = { from: 'Kano', to: 'Lagos', t: 30, mode: 'full' };
const at = s => { const [la, lo] = PLACES[s]; return [(lo - 2.5) * 50, (14.1 - la) * 51]; };
function km(a, b) { const r = Math.PI / 180, [p, q] = PLACES[a], [s, u] = PLACES[b], h = Math.sin((s - p) * r / 2) ** 2 + Math.cos(p * r) * Math.cos(s * r) * Math.sin((u - q) * r / 2) ** 2; return Math.max(25, Math.round(12742 * Math.asin(Math.sqrt(h)) * 1.3 / 5) * 5); }
const portFor = from => km(from, 'Lagos') <= km(from, 'Rivers') ? 'Lagos' : 'Rivers';
const quote = (mode, from, to, t) => { const m = SHIP[mode], end = m.port ? portFor(from) : to, d = km(from, end); return { end, km: d, cost: Math.round(m.cost(d, t) / 1000) * 1000, days: m.days(d) }; };
const stateList = v => STATES.map(s => `<option ${s === v ? 'selected' : ''}>${s}</option>`).join('');
const haulBox = () => `<div class="haul-box"><div class="map"><svg viewBox="-8 -4 632 520" role="img" aria-label="Map of Nigeria showing the route"><path class="land" d="${NIGERIA}"/><g id="dots">${STATES.map(s => { const [x, y] = at(s); return `<circle cx="${x}" cy="${y}" r="3"/>`; }).join('')}</g><path id="way0"/><path id="way" pathLength="1"/><g id="ends"></g><g id="truck"><circle r="21"/><path d="M-13-8H4V6h-17zM5-4h6l4 5v5H5z"/><circle class="w" cx="-7" cy="7" r="3"/><circle class="w" cx="9" cy="7" r="3"/></g></svg></div>
  <div class="haul-form"><div class="g3"><div><label for="hf">From</label><select id="hf" data-h="from">${stateList(R.from)}</select></div><div><label for="ht">To</label><select id="ht" data-h="to">${stateList(R.to)}</select></div><div><label for="hq">Tonnes</label><input id="hq" data-h="t" inputmode="decimal" value="${R.t}" autocomplete="off"></div></div>
  <div class="modes" role="radiogroup" aria-label="Delivery options" id="modes"></div><p class="hint">Estimates use sample rates and approximate road distances. Real quotes will come from our transport partners. Rough gemstones go by insured courier.</p></div></div>`;
let truckAnim;
function haul(redraw = true) {
  if (!$('#modes')) return;
  const on = Object.keys(SHIP).filter(k => !SHIP[k].only && !S.off.ship[k]);
  if (!on.length) return void ($('#modes').innerHTML = '<p>No delivery service is open right now. Please contact us.</p>');
  if (!on.includes(R.mode) || SHIP[R.mode].max < R.t) R.mode = on.find(k => !(SHIP[k].max < R.t)) || on[0];
  $('#modes').innerHTML = Object.entries(SHIP).filter(([k]) => on.includes(k)).map(([k, m]) => { const q = quote(k, R.from, R.to, R.t), off = m.max < R.t; return `<label class="${off ? 'off' : ''}"><input type="radio" name="mode" value="${k}" ${R.mode === k ? 'checked' : ''} ${off ? 'disabled' : ''}><span class="m1"><b>${m.name}</b><span>${m.text}</span></span><span class="m2"><b>${off ? 'Too heavy' : q.cost ? short(q.cost) : 'Free'}</b><span>${off ? `${m.max} tonnes at most` : m.port ? `To ${q.end === 'Lagos' ? 'Apapa' : 'Onne'}, ${q.days} days` : k === 'collect' ? 'You arrange it' : `${q.km} km, ${q.days} days`}</span></span></label>`; }).join('');
  if (!redraw) return;
  const q = quote(R.mode, R.from, R.to, R.t), [x1, y1] = at(R.from), [x2, y2] = at(q.end), mx = (x1 + x2) / 2 - (y2 - y1) * .18, my = (y1 + y2) / 2 + (x2 - x1) * .18, same = R.from === q.end;
  const d = `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`, way = $('#way'); way.setAttribute('d', d); $('#way0').setAttribute('d', d);
  const name = (s, x, y, up) => `<circle cx="${x}" cy="${y}" r="7"/><text x="${Math.min(540, Math.max(40, x))}" y="${y + (up ? -18 : 46)}">${s}</text>`;
  $('#ends').innerHTML = name(R.from, x1, y1, y1 <= y2) + (same ? '' : name(R.mode === 'port' ? (q.end === 'Lagos' ? 'Apapa port' : 'Onne port') : q.end, x2, y2, y1 > y2));
  cancelAnimationFrame(truckAnim); const truck = $('#truck'), t0 = performance.now(), dur = 2600, len = way.getTotalLength();
  const put = p => { const a = way.getPointAtLength(len * p); truck.setAttribute('transform', `translate(${a.x} ${a.y})${x2 < x1 ? ' scale(-1 1)' : ''}`); way.style.strokeDashoffset = 1 - p; };
  if (calm || same) return put(1);
  (function go(now) { if (!truck.isConnected) return; const p = Math.min(1, Math.max(0, (now - t0) / dur)); put(p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2); if (p < 1) truckAnim = requestAnimationFrame(go); })(t0);
}
const logistics = () => `<div class="haul win page-top"><div class="wrap"><div class="haul-head"><h1>Logistics choices</h1><p>Every lot can be collected, delivered or sent to the port. Compare the options here, then pick one when you pay.</p></div>${haulBox()}</div></div>
  <div class="wrap page sheet"><h2 style="margin-top:0">What happens on the way</h2><div class="prose"><div><h3>Before loading</h3><p>Our inspector weighs and tests the goods, then seals the truck. The seller cannot swap or remove anything after that.</p></div><div><h3>On the road</h3><p>You see when the truck leaves and when it should arrive. Your money stays in escrow the whole time.</p></div><div><h3>When it arrives</h3><p>Check the seal and the weight. If something is short, report it before you confirm delivery.</p></div><div><h3>For export</h3><p>Trucks go to Apapa or Onne, whichever is closer. The exporter handles export permits and customs papers.</p></div></div></div>`;
const count = l => l.bids.length ? `${l.bids.length} bid${l.bids.length > 1 ? 's' : ''}` : 'No bids yet';
const stepList = () => `<ol class="steps">${[
  ['The seller lists a lot', 'Photos, test results, a starting price and a private minimum price.'],
  ['We check it', 'Our team confirms the seller, the papers and the goods before bidding opens. Then anyone can view the lot.'],
  ['Buyers bid', 'Registered buyers log in and bid. A refundable deposit keeps bids serious. A late bid adds extra time to the clock.'],
  ['The winner pays into escrow', 'The money is held safely while the goods are inspected and moved.'],
  ['The seller is paid', 'Once delivery is confirmed we take our commission and send the rest.'],
].map(([a, b]) => `<li><h3>${a}</h3><p>${b}</p></li>`).join('')}</ol>`;
const calcBox = () => `<div class="calc"><h3>What the seller takes home</h3>
  <label for="calc">Winning price for the whole lot (₦)</label><input id="calc" inputmode="numeric" value="10,000,000" autocomplete="off">
  <div id="calcOut">${split(1e7)}</div></div>`;
function split(t, rate = S.rate) {
  const c = t * rate / 100;
  return `<div class="bar" aria-hidden="true"><i style="width:${rate}%"></i></div><dl class="sum">
    <div><dt>Winning price</dt><dd>${naira(t)}</dd></div>
    <div><dt><i class="o"></i>Our commission, ${rate}%</dt><dd>${naira(c)}</dd></div>
    <div class="total"><dt><i></i>Seller receives</dt><dd>${naira(t - c)}</dd></div></dl>`;
}

// ---------- Markets ----------
function market(m) {
  const f = F[m], agro = m === 'agro', kinds = [...new Set(live().filter(l => good(l).market === m).map(l => l.kind))].sort((x, y) => GOODS[x].name.localeCompare(GOODS[y].name));
  return `<div class="mhead win ${m}"><div class="wrap"><h1>${agro ? 'Agro market' : 'Raw minerals market'}</h1>
    <p>${agro ? 'Nigerian crops and farm produce, straight from the farms and markets that grow them. Each lot comes with a quality test report.' : 'Ore by the tonne and rough gemstones by the gram. Everything here is raw: uncut stones and unprocessed ore. Buyers need a mineral trading licence on file before they bid.'}</p></div></div>
  <div class="wrap sheet"><div class="filters">
    <div class="f wide"><label for="fk">Commodity</label><select id="fk" data-f="kind"><option value="">All ${agro ? 'agro' : 'raw minerals'}</option>${kinds.map(k => `<option value="${k}" ${f.kind === k ? 'selected' : ''}>${GOODS[k].name}</option>`).join('')}</select></div>
    <div class="f"><label for="fs">State</label><select id="fs" data-f="state"><option value="">All states</option>${[...new Set(live().filter(l => good(l).market === m).map(l => l.state))].sort().map(s => `<option ${f.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="f"><label for="fo">Sort by</label><select id="fo" data-f="sort">${[['soon', 'Closing soonest'], ['low', 'Lowest lot total'], ['high', 'Highest lot total'], ['bids', 'Most bids']].map(([v, t]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <p class="count" id="count" aria-live="polite"></p></div><div id="list"></div></div>`;
}
function list(m) {
  const f = F[m], sort = { soon: (a, b) => a.ends - b.ends, low: (a, b) => total(a) - total(b), high: (a, b) => total(b) - total(a), bids: (a, b) => b.bids.length - a.bids.length }[f.sort];
  const ls = live().filter(l => good(l).market === m && (!f.kind || l.kind === f.kind) && (!f.state || l.state === f.state)).sort(sort);
  $('#count').textContent = `${ls.length} lot${ls.length === 1 ? '' : 's'}`;
  $('#list').innerHTML = ls.length ? `<div class="lots">${ls.map(l => `<a href="#lot-${l.id}"><div class="pic">${pic(l.kind, l.photo)}</div><h3>${good(l).name}</h3><p class="soft">${qty(l)}, ${l.state}</p>
    <div class="l2"><p class="price big" data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</p><p>${clock(l)}</p></div><p class="soft"><span data-tot="${l.id}">${short(total(l))}</span> for the lot, <span data-count="${l.id}">${count(l).toLowerCase()}</span></p></a>`).join('')}</div>`
    : `<div class="empty"><h2>No lots match those filters</h2><p>Try another state or commodity.</p><button class="btn dark" data-act="clear" data-m="${m}">Clear filters</button></div>`;
}

// ---------- Lot ----------
function lot(l) {
  const g = good(l), have = l.papers || papersFor(l.kind);
  return `<div class="wrap sheet"><a class="crumb" href="#${g.market}">Back to ${g.market === 'agro' ? 'agro market' : 'raw minerals'}</a>
  <h1 class="lot-h">${qty(l)} of ${g.name.charAt(0).toLowerCase() + g.name.slice(1)}</h1><p class="soft lot-s">Lot ${l.id}. Sold by ${esc(l.seller)}, ${l.state}</p>
  <div class="lot"><div class="hero-pic">${pic(l.kind, l.photo, innerWidth < 700 ? 'md' : 'lg').replace('loading="lazy" ', '')}</div>
    <div class="side" id="panel"></div>
    <div><h2 style="margin-top:0">Quality</h2><dl class="specs">${Object.entries(l.specs).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('') || '<div><dt>Details</dt><dd>To be confirmed at inspection</dd></div>'}</dl>
    <h2>Papers</h2><ul class="papers">${papersFor(l.kind).map(p => `<li><span>${p}</span>${have.includes(p) ? `<span class="ok">${l.status === 'review' ? 'Uploaded' : 'Checked'}</span>` : '<span class="no">Missing</span>'}</li>`).join('')}</ul>
    ${g.home ? '<p class="note tight">For sale within Nigeria. Raw export of this product is restricted.</p>' : ''}<h2>Collection and delivery</h2><p>Goods are in ${l.state} State. After payment our inspector weighs and tests the lot before it leaves. The buyer picks a delivery option when paying. <a href="#logistics" data-from="${l.state}" data-qty="${Math.max(1, Math.round(tonnes(l)))}">See delivery options from ${l.state}</a></p></div>
  </div></div>`;
}
function panel(l, bump) {
  const el = $('#panel'); if (!el) return;
  const g = good(l), t = top_(l), mine = isMe(t), met = price(l) >= l.reserve && !!t;
  const typed = $('#amt')?.value, focus = document.activeElement?.id === 'amt';
  let body;
  if (l.status === 'live' && isMine(l)) body = `<p class="state">This is your lot</p><p class="hint">Sellers cannot bid on their own goods.</p>`;
  else if (l.status === 'live' && !signedIn('buyer')) body = `<div class="bid"><p class="state">You need a buyer account to bid</p><p class="hint" style="margin:0 0 4px">Anyone can view this lot. Log in, or register if you are new.</p><a class="btn" href="#buyer-login" data-after="lot-${l.id}">Log in</a><a class="btn quiet" href="#buyer-register" data-after="lot-${l.id}">Register as a buyer</a></div>`;
  else if (l.status === 'live' && blocked(signedIn('buyer'))) body = signedIn('buyer').status === 'pending' ? `<p class="state no">Your account is waiting to be verified</p><p class="hint">You can bid as soon as admin has checked it.</p>` : `<p class="state no">Your buyer account is suspended</p><p class="hint">You cannot place bids. Contact admin to restore it.</p>`;
  else if (l.status === 'live' && pending === l.id) {
    const amt = S.asking;
    body = `<div class="confirm"><h3>Confirm your bid</h3><dl class="sum" style="margin-top:12px"><div><dt>Your bid per ${g.unit}</dt><dd>${naira(amt)}</dd></div><div><dt>${qty(l)}</dt><dd>${naira(amt * l.qty)}</dd></div><div class="total"><dt>Deposit held now, ${S.set.deposit}%</dt><dd>${naira(amt * l.qty * S.set.deposit / 100)}</dd></div></dl>
      <p class="hint">You get the deposit back if you are outbid. If you win, you must pay for the whole lot.</p><div class="bid"><button class="btn" data-act="confirm" data-id="${l.id}">Place bid of ${naira(amt)}</button><button class="link" data-act="cancel" data-id="${l.id}">Change amount</button></div></div>`;
  } else if (l.status === 'live') body = `<form class="bid" id="bidForm" data-id="${l.id}" novalidate><label for="amt">Your bid per ${g.unit} (₦)</label><input id="amt" inputmode="numeric" autocomplete="off" aria-describedby="amtErr amtHint" value="${least(l).toLocaleString('en-NG')}">
      <div class="quick">${[1, 3, 5].map(n => `<button type="button" data-act="add" data-v="${(top_(l) ? price(l) : l.start) + step(l) * n}">+${short(step(l) * n)}</button>`).join('')}</div><p class="err" id="amtErr" role="alert"></p><p class="hint" id="amtHint">Lowest bid you can place is ${naira(least(l))}.</p><button class="btn">Review bid</button></form>`;
  else if (l.status === 'review') body = `<p class="state">Waiting for admin to check it</p><p class="hint">Bidding opens once the papers are approved.</p>`;
  else body = `<p class="state">${l.status === 'unsold' ? 'Not sold. The minimum price was not met.' : l.status === 'paused' ? 'Bidding is paused by admin' : l.status === 'removed' ? 'Removed by admin' : l.status === 'refunded' ? 'Sale cancelled and refunded' : mine ? 'You won this lot' : l.status === 'returned' ? 'Sent back to the seller' : 'Sold'}</p>${mine && l.status === 'payment' ? `<div class="bid"><a class="btn" href="#buying">Pay for this lot</a></div>` : ''}`;
  el.innerHTML = `<div class="panel"><div class="clock"><span>${l.status === 'live' ? 'Closes in' : l.status === 'review' ? 'Not open yet' : l.status === 'paused' ? 'Paused' : 'Auction closed'}</span>${l.status === 'live' ? `<time data-ends="${l.ends}">${left(l.ends - Date.now())}</time>` : ''}</div>
    <div class="in"><p>${t ? 'Highest bid' : 'Starting price'} per ${g.unit}</p><p class="now num ${bump ? 'bump' : ''}">${naira(price(l))}</p><p class="soft">${naira(total(l))} for the whole lot</p>
    <div aria-live="polite">${l.status === 'live' && !isMine(l) ? `<p class="state ${mine ? 'ok' : l.bids.some(isMe) ? 'no' : ''}">${mine ? 'You are the highest bidder' : l.bids.some(isMe) ? 'You have been outbid' : met ? 'Minimum price met' : 'Minimum price not met yet'}</p>` : ''}${mine && l.status === 'live' && !met ? '<p class="hint">The seller\'s minimum price has not been met yet.</p>' : ''}</div>
    ${body}
    <div class="hist"><h3>${count(l)}</h3><ul>${[...l.bids].reverse().slice(0, 6).map(b => `<li class="${isMe(b) ? 'me' : ''}"><span>${isMe(b) ? 'You' : b.who}<span class="soft">, ${ago(b.at).toLowerCase()}</span></span><span class="num">${naira(b.amt)}</span></li>`).join('')}</ul></div></div>
    ${l.status === 'live' && l.bids.length && signedIn('buyer') ? `<div class="demo-act">For the demo: <button class="link" data-act="end" data-id="${l.id}">close this auction now</button></div>` : ''}</div>`;
  if (typed && num(typed) >= least(l) && $('#amt')) $('#amt').value = typed;
  if (focus) $('#amt')?.focus();
}
const num = s => +String(s).replace(/[^\d.]/g, '') || 0;

// ---------- Auction rules ----------
function bid(l, amt, who, by) {
  l.bids.push({ who, amt, by, at: Date.now() });
  if (l.ends - Date.now() < S.set.lateMin * 60e3) l.ends = Date.now() + S.set.lateMin * 60e3;   // late bids add time
  note(`${bidName(top_(l))} bid ${naira(amt)} per ${good(l).unit} on ${nameOf(l)}`);
  save(); refresh(l, true);
}
function close(l) {
  const t = top_(l);
  l.ends = Math.min(l.ends, Date.now()); l.rate = S.rate; pending = null;
  l.closedAt = Date.now(); l.status = t && t.amt >= l.reserve ? 'payment' : 'unsold';
  note(l.status === 'payment' ? `${bidName(t)} won ${nameOf(l)} for ${naira(total(l))}` : `${nameOf(l).replace('lot', 'Lot')} closed without a sale`);
  save();
  if (isMe(t)) toast(l.status === 'payment' ? `You won lot ${l.id}. Pay to secure it.` : `Lot ${l.id} closed below the seller's minimum price.`);
}
function rival(l) {   // sample bidders, so the page behaves like a real auction
  const mine = isMe(top_(l)), others = ['Bidder 08', 'Bidder 19', 'Bidder 33', 'Bidder 60', 'Bidder 72'].filter(w => w !== top_(l)?.who && !blocked(S.users.find(u => u.alias === w)));
  if (!others.length) return;
  l.rivals = (l.rivals || 0) + 1;
  bid(l, least(l), others[Math.random() * others.length | 0]);
  if (mine) toast(`You were outbid on lot ${l.id}.`);
}
function refresh(l, bump) {
  document.querySelectorAll(`[data-now="${l.id}"]`).forEach(e => { e.textContent = `${naira(price(l))} per ${good(l).unit}`; if (!calm && bump) e.animate([{ background: '#ffc91f', color: '#121512' }, { background: '#ffc91f', color: '#121512', offset: .35 }, { background: 'transparent' }], 1500); });
  document.querySelectorAll(`[data-count="${l.id}"]`).forEach(e => { e.textContent = count(l); });
  document.querySelectorAll(`[data-tot="${l.id}"]`).forEach(e => { e.textContent = short(total(l)); });
  if (route() === 'lot-' + l.id && pending !== l.id) panel(l, bump);
  if ($('#authForm')) return;   // never redraw a login form someone is typing in
  if (route() === 'buying') show(true);
  if (['admin', 'admin-bids'].includes(route()) && !$('#dlg') && !document.activeElement?.matches('input,select')) show(true);
}

// ---------- Orders ----------
const track = l => `<ol class="track">${STEPS.map((s, i) => { const n = STAGE[l.status]; return `<li class="${i < n ? 'done' : i === n ? 'next' : ''}">${s}</li>`; }).join('')}</ol>`;
const order = (l, line, act) => `<div class="order"><div class="pic">${pic(l.kind, l.photo, 'sm')}</div><div><h3><a href="#lot-${l.id}">${good(l).name}, ${qty(l)}</a></h3><p class="soft">Lot ${l.id}, ${l.state}</p><p>${line}</p></div><div class="act">${act || ''}</div>${track(l)}</div>`;
const go = (l, to, text, cls = '') => `<button class="btn small ${cls}" data-act="move" data-id="${l.id}" data-to="${to}">${text}</button>`;

const shipModes = l => Object.entries(SHIP).filter(([, m]) => small(l) ? m.gem : !m.only && !(m.max < tonnes(l)) && !(m.port && good(l).home)).filter(([k]) => !S.off.ship[k] || k === l.ship?.mode);
const shipOf = l => l.ship || { mode: S.off.ship.collect ? shipModes(l)[0]?.[0] || 'collect' : 'collect', to: 'Lagos' };
const shipCost = l => small(l) ? SHIP[shipOf(l).mode].cost() : quote(shipOf(l).mode, l.state, shipOf(l).to, tonnes(l)).cost;
function shipPick(l) {
  const s = shipOf(l), c = shipCost(l);
  return `Pay into escrow within ${S.set.payHours} hours. Choose delivery first:</p><div class="g2 ship"><div><label for="sm${l.id}">Delivery</label><select id="sm${l.id}" data-ship="mode" data-id="${l.id}">${shipModes(l).map(([k, m]) => `<option value="${k}" ${s.mode === k ? 'selected' : ''}>${m.name}</option>`).join('')}</select></div>${['shared', 'full', 'courier'].includes(s.mode) ? `<div><label for="st${l.id}">Deliver to</label><select id="st${l.id}" data-ship="to" data-id="${l.id}">${stateList(s.to)}</select></div>` : ''}</div><p>Goods ${naira(total(l))}, delivery ${c ? naira(c) : 'free'}.`;
}
function buying() {
  const mine = S.lots.filter(l => l.bids.some(isMe)), open = mine.filter(l => l.status === 'live'), won = mine.filter(l => isMe(top_(l)) && STAGE[l.status]), lost = mine.filter(l => l.status !== 'live' && !won.includes(l));
  const line = { payment: l => shipPick(l), paid: () => 'Payment held. Our inspector is checking the goods.', inspected: l => l.ship?.mode === 'collect' ? 'Goods passed inspection. They are ready for you to collect.' : `Goods passed inspection and are on the way${l.ship ? ` by ${SHIP[l.ship.mode].name.toLowerCase()}` : ''}.`, delivered: () => 'You confirmed delivery. We are paying the seller.', settled: () => 'Complete.' };
  return `<div class="wrap page sheet"><h1>My bids</h1>${mine.length ? '' : `<p>You have not placed a bid yet. Pick a lot, enter a price and it will show up here.</p><div class="acts"><a class="btn" href="#agro">Browse agro lots</a><a class="btn quiet" href="#minerals">Browse raw minerals</a></div>`}
  ${won.length ? `<h2>Won</h2>${won.map(l => order(l, line[l.status](l), l.status === 'payment' ? go(l, 'paid', `Pay ${short(total(l) + shipCost(l))}`) : l.status === 'inspected' ? l.issue ? '<p class="no">Admin is looking into it</p>' : `<div class="acts2">${go(l, 'delivered', 'Confirm delivery')}${act('report', l.id, 'Report a problem')}</div>` : l.status === 'paid' || l.status === 'delivered' ? '<a class="link" href="#admin-sales">See it as admin</a>' : '')).join('')}` : ''}
  ${open.length ? `<h2>Open</h2><ul class="rows">${open.map(l => `<li><div class="pic">${pic(l.kind, l.photo, 'sm')}</div><div><h3><a href="#lot-${l.id}">${good(l).name}</a></h3><p class="soft">${qty(l)}, ${l.state}</p></div><div><p class="price big">${naira(price(l))} per ${good(l).unit}</p><p class="${isMe(top_(l)) ? 'ok' : 'no'}">${isMe(top_(l)) ? 'You are the highest bidder' : 'You have been outbid'}</p></div><p class="when">${clock(l)} left</p><a class="btn dark small" href="#lot-${l.id}">${isMe(top_(l)) ? 'View lot' : 'Bid again'}</a></li>`).join('')}</ul>` : ''}
  ${lost.length ? `<h2>Closed</h2><ul class="rows">${lost.map(l => `<li><div class="pic">${pic(l.kind, l.photo, 'sm')}</div><div><h3>${good(l).name}</h3><p class="soft">Lot ${l.id}</p></div><div><p>${{ unsold: 'Minimum price not met', paused: 'Paused by admin', removed: 'Removed by admin', refunded: 'Cancelled and refunded' + (l.reason ? ': ' + esc(l.reason) : '') }[l.status] || 'Sold to another bidder'}</p><p class="soft">${l.status === 'paused' ? 'Your bid still stands' : l.status === 'refunded' ? 'Your money was returned' : 'Your deposit was returned'}</p></div></li>`).join('')}</ul>` : ''}</div>`;
}

function selling() {
  const mine = S.lots.filter(isMine).sort((a, b) => b.id - a.id), wait = mine.filter(l => ['review', 'returned', 'paused'].includes(l.status)), over = mine.filter(l => ['unsold', 'refunded', 'removed'].includes(l.status)), open = mine.filter(l => l.status === 'live'), sold = mine.filter(l => STAGE[l.status]);
  const say = { payment: 'Waiting for the buyer to pay.', paid: 'Buyer has paid into escrow. Keep the goods ready for inspection.', inspected: 'Passed inspection. On the way to the buyer.', delivered: 'Delivered. Your payout is being sent.', settled: 'Paid out.' };
  const row = (l, a, b) => `<li><div class="pic">${pic(l.kind, l.photo, 'sm')}</div><div><h3><a href="#lot-${l.id}">${good(l).name}</a></h3><p class="soft">${qty(l)}. Lot ${l.id}</p></div>${a}<p class="when">${b}</p></li>`;
  return `<div class="wrap page sheet"><div class="head" style="margin:0"><h1 style="font-size:clamp(31px,4vw,46px)">My lots</h1><a class="btn" href="#sell">Sell a lot</a></div>${mine.length ? '' : '<p>You have not listed anything yet. Pick your products, add a price, and they will show up here.</p>'}
  ${wait.length ? `<h2>Waiting on admin</h2><ul class="rows">${wait.map(l => row(l, `<div><p class="price">${naira(l.start)} starting price</p><p class="soft">${naira(l.reserve)} minimum</p></div>`, l.status === 'returned' ? `<span class="no">Sent back: ${esc(l.reason || 'papers needed')}</span>` : l.status === 'paused' ? '<span class="no">Paused by admin</span>' : 'With admin')).join('')}</ul>` : ''}
  ${open.length ? `<h2>Open for bids</h2><ul class="rows">${open.map(l => row(l, `<div><p class="price big" data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</p><p class="soft">${count(l)}</p></div>`, `${clock(l)} left`)).join('')}</ul>` : ''}
  ${sold.length ? `<h2>Sold</h2>${sold.map(l => order(l, `${say[l.status]} You receive <b>${naira(total(l) - fee(l))}</b> after ${l.rate}% commission.`)).join('')}` : ''}
  ${over.length ? `<h2>Closed without a sale</h2><ul class="rows">${over.map(l => row(l, `<div><p>${STATUS[l.status]}</p><p class="soft">${esc(l.reason || 'The minimum price was not met')}</p></div>`, '')).join('')}</ul>` : ''}</div>`;
}

// ---------- Sell ----------
const sellerName = () => signedIn('seller')?.name;
const blank = () => ({ items: [], state: 'Kaduna', days: '3', papers: [], market: 'agro', group: 0 });
const draft = () => { const id = S.auth.seller; return S.drafts[id] ||= blank(); };   // each seller keeps their own unsent list
let find = '';
function sell() {
  const d = draft();
  return `<div class="mhead win"><div class="wrap"><h1>Sell your products</h1><p>Pick everything you have to sell. Each product becomes its own auction lot.</p></div></div>
  <div class="wrap page sheet"><form class="sell" id="sellForm" novalidate style="margin-top:0"><div>
    <fieldset><legend>Pick your products</legend>
      <label for="find">Search ${HOW_MANY('agro') + HOW_MANY('minerals')} products by English or local name</label><input id="find" type="search" autocomplete="off" value="${esc(find)}">
      <div id="cat"></div>
      <details class="own" id="own"><summary>Not on the list? Add your own product</summary><div class="g2">
        <div><label for="on">Product name</label><input id="on" maxlength="40" autocomplete="off"></div>
        <div><label for="ok">Kind</label><select id="ok"><option value="agro">Agro product</option><option value="ore">Mineral or ore</option><option value="gem">Rough gemstone</option></select></div>
        <div class="full"><p class="err" id="onErr" role="alert"></p><button type="button" class="btn dark small" data-act="own">Add product</button></div></div></details></fieldset>
    <fieldset><legend id="yours" tabindex="-1">Your products</legend><div id="items"></div></fieldset>
    <fieldset><legend>Place and time</legend><div class="g2"><div><label for="state">Where are the goods?</label><select id="state" data-d="state">${stateList(d.state)}</select></div>
      <div><label for="days">Bidding stays open for</label><select id="days" data-d="days">${[1, 3, 5, 7].map(n => `<option value="${n}" ${+d.days === n ? 'selected' : ''}>${n} day${n > 1 ? 's' : ''}</option>`).join('')}</select></div></div></fieldset>
    <fieldset><legend>Papers you can provide</legend><div id="papers"></div><p class="hint">In this prototype, tick a paper to mark it as uploaded. Lots with missing papers cannot be approved.</p></fieldset>
    <button class="btn" id="send">Send for checking</button><p class="err" id="sendErr" role="alert"></p></div>
    <aside class="payout" id="payout" aria-live="polite"></aside></form></div>`;
}
function catalogue() {
  const d = draft(), q = find.trim().toLowerCase(), has = k => d.items.some(i => i.kind === k), mine = Object.keys(S.custom).filter(k => !S.off.goods[k]);
  const chip = k => `<label class="chip"><input type="checkbox" data-kind="${k}" ${has(k) ? 'checked' : ''}><span>${GOODS[k].name}</span></label>`;
  let body;
  if (q) {
    const hits = Object.keys(FIND).filter(k => !S.off.goods[k] && q.split(/\s+/).every(w => FIND[k].includes(w)));
    body = `<div class="chips found">${hits.map(chip).join('')}</div>${hits.length ? '' : `<p>We have no product called “${esc(find.trim())}”.</p><button type="button" class="btn dark small" data-act="ownFrom" style="margin-top:10px">Add it as your own product</button>`}`;
  } else {
    const gs = CATALOGUE[d.market], g = gs[d.group] || gs[0], n = ks => ks.filter(has).length, own = mine.filter(k => GOODS[k].market === d.market);
    body = `<div class="which" role="group" aria-label="Type of product">${[['agro', 'Agro products'], ['minerals', 'Earth minerals']].map(([m, t]) => `<button type="button" data-act="mk" data-m="${m}" aria-pressed="${d.market === m}">${t} <span>${HOW_MANY(m)}</span></button>`).join('')}</div>
    <div class="cat"><div class="groups" role="group" aria-label="Category">${gs.map((x, i) => `<button type="button" data-act="grp" data-i="${i}" aria-pressed="${d.group === i}">${x[0]}${n(x[2]) ? `<b>${n(x[2])}</b>` : ''}</button>`).join('')}${own.length ? `<button type="button" data-act="grp" data-i="-1" aria-pressed="${d.group === -1}">Added by you${n(own) ? `<b>${n(own)}</b>` : ''}</button>` : ''}</div>
    <div class="chips">${(d.group === -1 ? own : g[2]).filter(k => !S.off.goods[k]).map(chip).join('')}</div></div>`;
  }
  $('#cat').innerHTML = body;
}
function items() {
  const d = draft();
  $('#items').innerHTML = d.items.length ? d.items.map((it, i) => { const g = GOODS[it.kind], u = it.unit, f = (k, t, x = '') => `<div><label for="${k}${i}">${t}</label><input id="${k}${i}" data-it="${i}" data-k="${k}" inputmode="decimal" autocomplete="off" value="${esc(it[k])}" ${x}><p class="err" data-e="${k}${i}"></p></div>`;
    return `<div class="item"><div class="item-top"><div class="pic">${pic(it.kind, it.photo, 'sm')}</div><div><h3>${g.name}</h3><label class="up"><input type="file" accept="image/*" data-photo="${i}" id="ph${i}"><span>${it.photo ? 'Change photo' : 'Add your photo'}</span></label></div><button type="button" class="link" data-act="drop" data-i="${i}" aria-label="Remove ${g.name}">Remove</button></div>
      ${g.home ? '<p class="hint">For sale within Nigeria only. Raw export of this product is restricted.</p>' : ''}
      <div class="g4">${f('qty', 'Quantity')}<div><label for="unit${i}">Sold by</label><select id="unit${i}" data-it="${i}" data-k="unit">${Object.keys(UNITS).map(x => `<option ${x === u ? 'selected' : ''}>${x}</option>`).join('')}</select></div>${f('start', `Starting price per ${u} (₦)`)}${f('reserve', `Minimum price per ${u} (₦)`)}<div class="full"><label for="grade${i}">Type or grade, if any</label><input id="grade${i}" data-it="${i}" data-k="grade" maxlength="60" autocomplete="off" value="${esc(it.grade)}"></div></div></div>`; }).join('') + '<p class="hint">Bidding opens at the starting price. If no bid reaches your minimum, you keep the goods. Buyers only see whether it has been met.</p>'
    : '<p class="soft">Nothing picked yet. Tick a product above and it will appear here for you to add the quantity and price.</p>';
  const need = [...new Set(d.items.flatMap(i => papersFor(i.kind)))];
  $('#papers').innerHTML = need.length ? need.map((p, i) => `<label class="chk"><input type="checkbox" id="p${i}" data-paper="${p}" ${d.papers.includes(p) ? 'checked' : ''}>${p}</label>`).join('') : '<p class="soft">Pick a product to see the papers it needs.</p>';
  sums();
}
function sums() {
  const d = draft(), worth = i => num(i.qty) * (num(i.reserve) || num(i.start)), t = d.items.reduce((n, i) => n + worth(i), 0), n = d.items.length;
  $('#payout').innerHTML = `<div class="in"><h2>${n ? `${n} product${n > 1 ? 's' : ''}` : 'Your lots'}</h2>${n ? `<ul class="mini">${d.items.map(i => `<li><span>${GOODS[i.kind].name}${num(i.qty) ? `<span class="soft">, ${num(i.qty).toLocaleString('en-NG')} ${unitName(i.unit, num(i.qty))}</span>` : ''}</span><b>${worth(i) ? short(worth(i)) : ''}</b></li>`).join('')}</ul>${t ? `<p>If everything sells at your lowest price:</p>${split(t)}` : '<p class="soft">Add quantities and prices to see what you would be paid.</p>'}` : '<p class="soft" style="margin-top:8px">The products you pick are totalled here, with our commission taken off.</p>'}</div>`;
  $('#send').textContent = n > 1 ? `Send ${n} lots for checking` : 'Send for checking'; save();
}
function pick(k, on) {
  const d = draft();
  if (on && !d.items.some(i => i.kind === k)) d.items.push({ kind: k, unit: GOODS[k].unit, qty: '', start: '', reserve: '', grade: '' });
  if (!on) d.items = d.items.filter(i => i.kind !== k);
  items();
}
function makeGood(name, type) {
  const k = 'own-' + S.next++; GOODS[k] = S.custom[k] = { market: type === 'agro' ? 'agro' : 'minerals', name, unit: type === 'gem' ? 'gram' : 'tonne', gem: type === 'gem' || undefined, nophoto: true, group: 'Added by you' }; FIND[k] = name.toLowerCase(); return k;
}
function addOwn(name, type) {
  name = name.replace(/[<>&"`]/g, '').replace(/\s+/g, ' ').trim(); if (name.length < 2) return 'Enter the name of the product.';
  name = name[0].toUpperCase() + name.slice(1);
  let k = Object.keys(GOODS).find(x => GOODS[x].name.toLowerCase() === name.toLowerCase());
  if (S.off.goods[k]) return 'Admin has switched that product off.';
  if (!k) {
    k = makeGood(name, type); note(`${sellerName()} added the product ${name}`);
    Object.assign(draft(), { market: GOODS[k].market, group: -1 });
  }
  find = ''; $('#find').value = ''; pick(k, true); catalogue(); toast(`${name} added to your products.`);
}
// Shrinks a photo so it can be kept in this browser.
async function shrink(file) {
  const b = await createImageBitmap(file), s = Math.min(1, 1000 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = b.width * s; c.height = b.height * s; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .78);
}
function sellSubmit() {
  const d = draft(), errs = {}; $('#sendErr').textContent = '';
  if (blocked(signedIn('seller'))) return $('#sendErr').textContent = signedIn('seller').status === 'pending' ? 'Admin has not verified your account yet. Your list is saved, so you can send it as soon as you are verified.' : 'Your seller account is suspended. Contact admin to restore it.';
  if (!d.items.length) { $('#sendErr').textContent = 'Pick at least one product first.'; return $('#find').focus(); }
  d.items.forEach((it, i) => {
    if (!num(it.qty)) errs['qty' + i] = 'Enter the quantity.';
    if (!num(it.start)) errs['start' + i] = 'Enter a starting price.';
    if (!num(it.reserve) || num(it.reserve) < num(it.start)) errs['reserve' + i] = 'Enter a price at or above the starting price.';
  });
  document.querySelectorAll('[data-e]').forEach(e => { e.textContent = errs[e.dataset.e] || ''; $('#' + e.dataset.e).setAttribute('aria-invalid', !!errs[e.dataset.e]); });
  const first = Object.keys(errs)[0]; if (first) return $('#' + first).focus();
  const n = d.items.length;
  d.items.forEach(it => S.lots.push({ id: S.next++, kind: it.kind, unit: it.unit, photo: it.photo, qty: num(it.qty), state: d.state, seller: sellerName(), start: num(it.start), reserve: num(it.reserve), ends: 0, hours: d.days * 24, specs: it.grade.trim() ? { 'Type or grade': it.grade.trim() } : {}, bids: [], status: 'review', papers: d.papers.filter(p => papersFor(it.kind).includes(p)) }));
  S.drafts[S.auth.seller] = blank(); save(); toast(`${n > 1 ? n + ' lots' : 'Lot'} sent for checking. Admin checks it next.`); note(`${sellerName()} listed ${n} new lot${n > 1 ? 's' : ''}`); save(); location.hash = 'selling';
}

// ---------- How it works ----------
const how = () => `<div class="wrap page sheet"><h1>How it works</h1><p>One set of rules for every lot, so buyers know what they are getting and sellers know when they will be paid.</p>
  <div class="split" style="margin-top:20px"><div>${stepList()}</div>${calcBox()}</div>
  <div class="prose" style="margin-top:64px"><div><h3>If you are buying</h3><ul><li>You bid per tonne or per gram, and the whole lot is sold together.</li><li>We hold a refundable ${S.set.deposit}% deposit when you bid.</li><li>If you win, pay into escrow within ${S.set.payHours} hours.</li><li>For minerals, your trading licence must be on file.</li></ul></div>
  <div><h3>If you are selling</h3><ul><li>Listing is free. We take commission only when a lot sells.</li><li>Your minimum price stays private.</li><li>Our inspector weighs and tests the goods before they leave.</li><li>You are paid once the buyer confirms delivery.</li></ul></div>
  <div><h3>Papers for agro lots</h3><ul>${PAPERS.agro.map(p => `<li>${p}</li>`).join('')}</ul></div><div><h3>Papers for raw minerals</h3><ul>${PAPERS.ore.map(p => `<li>${p}</li>`).join('')}<li>${PAPERS.gem[0]}, for gemstones</li></ul></div></div>
  <p class="hint" style="margin-top:36px">The ${S.rate}% commission, ${S.set.deposit}% deposit and ${S.set.payHours}-hour limit are placeholders for this prototype until the company sets its terms.</p></div>`;

// ---------- About, contact, policy, credits ----------
const about = () => `<div class="mhead win tall"><div class="wrap"><h1>We bring Nigerian sellers and buyers to one fair auction</h1><p>Earthy Lifeboat LTD is an interchange for agro commodities and raw minerals. Sellers show what they have, buyers bid for it, and we make sure both sides keep their word.</p></div></div>
  <div class="wrap page sheet"><div class="split"><figure class="photo"><img src="img/md/farmers.webp" alt="Farmers in Tula, Gombe State, carrying harvested stalks past a maize field"></figure><div><h2 style="margin-top:0">Why we exist</h2><p>A good harvest is often sold to the first buyer who turns up, at the price that buyer names. A buyer in another state may pay more, but has no safe way to trust goods he has not seen.</p><p style="margin-top:14px">We put them in the same place. The lot is checked, the bidding is open, and the money waits in escrow until the goods arrive.</p></div></div>
  <h2>What we stand by</h2><div class="prose three"><div><h3>The price is open</h3><p>Every bid is shown on the lot page. The highest bid that meets the seller's minimum wins.</p></div><div><h3>The goods are checked</h3><p>Our team checks papers before a lot opens, and inspects the goods before they move.</p></div><div><h3>The fee is clear</h3><p>We earn a commission only when a lot sells. Sellers see the exact amount before they list.</p></div></div>
  <figure class="photo wide"><img src="img/lg/market.webp" alt="Bowls of beans, grains and seeds on sale at a Nigerian market"></figure>
  <h2>What we trade</h2><p class="names">${HOW_MANY('agro')} farm products, led by ${AGRO.map(k => GOODS[k].name.toLowerCase()).join(', ')}. ${HOW_MANY('minerals')} raw minerals, from gold and lithium to limestone and rough gemstones. Sellers can also add products that are not on our list.</p><div class="acts"><a class="btn dark" href="#agro">Browse agro lots</a><a class="btn quiet" href="#contact">Contact us</a></div></div>`;
const contact = () => `<div class="mhead win"><div class="wrap"><h1>Contact us</h1><p>Ask about a lot, a payment, a delivery or becoming a verified buyer.</p></div></div>
  <div class="wrap page sheet"><div class="split"><form id="contactForm" novalidate><div class="g2">
    <div><label for="cn">Your name</label><input id="cn" autocomplete="name"><p class="err" data-c="cn"></p></div><div><label for="cp">Phone or email</label><input id="cp" autocomplete="email"><p class="err" data-c="cp"></p></div>
    <div class="full"><label for="ct">What is it about?</label><select id="ct"><option>Buying a lot</option><option>Selling a lot</option><option>Payment or escrow</option><option>Delivery</option><option>Becoming a transport partner</option><option>Something else</option></select></div>
    <div class="full"><label for="cm">Message</label><textarea id="cm" rows="6"></textarea><p class="err" data-c="cm"></p></div></div><button class="btn" style="margin-top:18px">Send message</button><p class="hint" id="cDone" role="status"></p></form>
    <div><h2 style="margin-top:0">Reach us directly</h2><dl class="reach">${[['Phone and WhatsApp', S.set.phone || 'Number to be added'], ['Email', S.set.email || 'Address to be added'], ['Office', S.set.office || 'Address to be added'], ['Opening hours', S.set.hours || 'Hours to be added']].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></div></div>`;
const RULES = [
  ['Selling', ['You must own the goods or have the right to sell them.', 'Descriptions, photos and test results must match the lot. We remove listings that do not.', 'Once a lot has a bid, you cannot withdraw it or raise the minimum price.', 'Minerals and gemstones need proof of source and a valid licence.']],
  ['Bidding', ['Every bid is binding. If you win, you must buy the whole lot.', () => `We hold a refundable ${S.set.deposit}% deposit while you are bidding.`, () => `A bid in the last ${S.set.lateMin} minutes adds more time to the clock.`, 'Sellers may not bid on their own lots, or ask others to.']],
  ['Payment and commission', [() => `The winner pays into escrow within ${S.set.payHours} hours of the auction closing.`, () => `We take ${S.rate}% commission from the winning price. Buyers pay no commission.`, 'The seller is paid after the buyer confirms delivery.', 'A winner who does not pay loses the deposit and may be barred.']],
  ['Inspection and delivery', ['We weigh and test goods before they leave the seller.', 'The buyer chooses the delivery option and pays its cost.', 'Report short weight, damage or wrong goods before you confirm delivery.', 'Risk passes to the buyer when delivery is confirmed.']],
  ['Refunds and disputes', ['If goods fail inspection, the buyer gets a full refund.', 'If there is a dispute, the money stays in escrow until it is settled.', 'We review photos, weights and test results from both sides, then decide.', 'Either side may still take the matter to mediation or court.']],
  ['Privacy', ['We collect your name, contact details, ID, company number and licences to verify you.', 'Buyers and sellers see each other\'s details only after a sale is paid.', 'We do not sell your information.', 'You may ask to see, correct or delete your information, as the Nigeria Data Protection Act 2023 allows.']],
  ['What we do not accept', ['Stolen goods, or minerals from unlicensed or illegal mining.', 'Crops treated with banned chemicals.', 'Goods that are under a court order or used as security for a loan.']],
];
const policy = () => `<div class="mhead win"><div class="wrap"><h1>Policy</h1><p>The rules for selling, bidding, payment, delivery and privacy on Earthy Lifeboat.</p></div></div>
  <div class="wrap page sheet"><p class="note">Draft for the prototype. A lawyer should review it before the site opens to the public.</p><div class="rules">${RULES.map(([h, ls], i) => `<details ${i < 2 ? 'open' : ''}><summary>${h}</summary><ul>${ls.map(t => `<li>${typeof t === 'function' ? t() : t}</li>`).join('')}</ul></details>`).join('')}</div></div>`;
const credits = () => `<div class="wrap page sheet"><h1>Photo credits</h1><p>All photos come from Wikimedia Commons and have been cropped. Those under a Share Alike licence stay under that licence.</p><div class="scroll" style="margin-top:24px"><table><thead><tr><th>Photo</th><th>By</th><th>Licence</th><th>Where it is from</th></tr></thead><tbody>${CREDITS.map(([n, f, by, li, where]) => `<tr><td><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, '_'))}">${n}</a></td><td>${esc(by)}</td><td><a href="https://creativecommons.org/${li === 'CC0' ? 'publicdomain/zero/1.0' : 'licenses/by-sa/' + li.slice(-3)}/">${li}</a></td><td>${where}</td></tr>`).join('')}</tbody></table></div><p class="hint">Map outline: Natural Earth, public domain.</p></div>`;

// ---------- Router ----------
const route = () => location.hash.slice(1) || 'home';
function show(keep) {
  let r = route() === 'desk' ? 'admin' : route();
  const lock = needsLogin(r), asked = r.match(/^(buyer|seller)-(login|register)$/)?.[1];
  if (lock) after = r === 'admin-login' ? '' : r;
  if (asked && signedIn(asked)) return void (location.hash = after || ROLES[asked].home);
  const isAdmin = !lock && /^admin(-|$)/.test(r), id = r.match(/^lot-(\d+)$/)?.[1], l = id && byId(id);
  if (r === 'main') return;
  if (!keep) pending = null;
  const views = { home, agro: () => market('agro'), minerals: () => market('minerals'), sell, buying, selling, login: chooser, join: chooser, account, 'buyer-login': () => gate('buyer', 'login'), 'buyer-register': () => gate('buyer', 'register'), 'seller-login': () => gate('seller', 'login'), 'seller-register': () => gate('seller', 'register'), how, logistics, about, contact, policy, credits };
  document.body.classList.toggle('admin', isAdmin);
  const y = keep && isAdmin ? scrollY : null, sx = $('.console aside nav')?.scrollLeft;
  main.innerHTML = lock ? (lock === 'admin' ? adminGate() : gate(lock, 'login', r === 'sell' ? 'You need a seller account to list goods. Log in, or register if you are new.' : '')) : isAdmin ? admin(r) : l ? lot(l) : (views[r] || (() => `<div class="wrap page sheet"><h1>We could not find that page</h1><p>The lot may have been removed when the demo was reset.</p><div class="acts"><a class="btn" href="#agro">Browse lots</a></div></div>`))();
  if (isAdmin) { if (y !== null) scrollTo(0, y); const n = $('.console aside nav'); if (keep) n.scrollLeft = sx; else { const c = n.querySelector('[aria-current]'); if (c) n.scrollLeft = c.offsetLeft - 16; } }
  paintHeader(); if (lock) r = 'locked';
  if (l) panel(l); if (F[r]) list(r); if (r === 'sell') { catalogue(); items(); }
  if ($('.wheel')) { turn(0); roll(); if (!calm) $('.stretch').classList.add('go'); }
  haul(); main.querySelectorAll('.rise,.strips,.steps,.bar').forEach(e => watcher.observe(e));
  document.title = (main.querySelector('h1')?.textContent && r !== 'home' ? main.querySelector('h1').textContent + ' | ' : '') + 'Earthy Lifeboat';
  document.querySelectorAll('.top a,.roles a').forEach(a => a.getAttribute('href') === '#' + r || (/^admin(-|$)/.test(route()) && a.dataset.role === 'admin') || (/^(login|account|(buyer|seller)-)/.test(route()) && a.id === 'acctLink') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false');
  if (!keep) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}

// ---------- Events ----------
const ACT = {
  ...ADMIN_ACT,
  ...AUTH_ACT,
  add: b => { $('#amt').value = (+b.dataset.v).toLocaleString('en-NG'); $('#amtErr').textContent = ''; },
  confirm: (b, l) => {
    pending = null;
    if (!signedIn('buyer') || blocked(signedIn('buyer')) || l.status !== 'live') return panel(l);
    if (S.asking < least(l)) { panel(l); $('#amtErr').textContent = `Someone just bid higher. Offer at least ${naira(least(l))}.`; return; }
    const spot = $('[data-act=confirm]'); burst(spot); bid(l, S.asking, signedIn('buyer').alias, S.auth.buyer); toast('Bid placed. You are the highest bidder.');
    if ((l.rivals || 0) < 1) setTimeout(() => { if (l.status === 'live' && isMe(top_(l)) && S.lots.includes(l)) rival(l); }, 12000);
  },
  cancel: (b, l) => { pending = null; panel(l); $('#amt').focus(); },
  end: (b, l) => { close(l); panel(l); if (!isMe(top_(l))) toast(`Lot ${l.id} closed.`); },
  move: (b, l) => { l.status = b.dataset.to; if (l.status === 'paid') l.ship ||= shipOf(l); note({ paid: `${bidName(top_(l))} paid for ${nameOf(l)}`, inspected: `${nameOf(l).replace('lot', 'Lot')} passed inspection`, delivered: `${nameOf(l).replace('lot', 'Lot')} was delivered`, settled: `${l.seller} was paid ${naira(total(l) - fee(l))} for ${nameOf(l)}` }[l.status]); save(); show(true); toast({ paid: 'Payment held in escrow. Admin inspects next.', inspected: 'Inspection passed. The buyer confirms delivery next.', delivered: 'Delivery confirmed. Admin pays the seller next.', settled: `Seller paid. ${naira(fee(l))} commission earned.` }[l.status]); },
  turn: b => { turn(+b.dataset.by); roll(); },
  pause: b => { paused = !paused; b.textContent = paused ? 'Play' : 'Pause'; roll(); },
  mk: b => { Object.assign(draft(), { market: b.dataset.m, group: 0 }); catalogue(); $(`[data-act=mk][data-m=${b.dataset.m}]`).focus(); },
  grp: b => { draft().group = +b.dataset.i; catalogue(); $(`[data-act=grp][data-i="${b.dataset.i}"]`).focus({ preventScroll: true }); },
  drop: b => { pick(draft().items[+b.dataset.i].kind, false); catalogue(); $('#yours').focus({ preventScroll: true }); },
  own: () => { const e = addOwn($('#on').value, $('#ok').value); $('#onErr').textContent = e || ''; if (e) $('#on').focus(); else $('#on').value = ''; },
  ownFrom: () => { $('#own').open = true; $('#on').value = find.trim().slice(0, 40); $('#ok').value = draft().market === 'agro' ? 'agro' : 'ore'; $('#own').scrollIntoView({ block: 'center' }); $('#ok').focus(); },
  clear: b => { F[b.dataset.m] = { kind: '', state: '', sort: 'soon' }; show(true); },
};
addEventListener('click', e => {
  const w = e.target.closest('[data-bowl]'); if (w) { turn(0, +w.dataset.bowl); roll(); }
  const go2 = e.target.closest('[data-after]'); if (go2) after = go2.dataset.after;
  const f = e.target.closest('[data-from]'); if (f) { R.from = f.dataset.from; if (+f.dataset.qty < 500) R.t = +f.dataset.qty; }
  const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b, byId(b.dataset.id)); });
addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('#sellForm input:not([type=checkbox])')) { e.preventDefault(); if (e.target.id === 'on') ACT.own(); } });
addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'dlgForm') return answer();
  if (['setForm', 'ratesForm'].includes(e.target.id)) return saveSettings(e.target);
  if (e.target.id === 'authForm') return void authSubmit(e.target);
  if (e.target.matches('.pwForm')) return void changePassword(e.target);
  if (e.target.id === 'sellForm') return sellSubmit();
  if (e.target.id === 'contactForm') {
    const need = { cn: 'Enter your name.', cp: 'Enter a phone number or email so we can reply.', cm: 'Write your message.' }; let bad;
    for (const k in need) { const miss = !$('#' + k).value.trim(); $(`[data-c=${k}]`).textContent = miss ? need[k] : ''; if (miss) bad ??= k; }
    if (!bad) { S.messages.unshift({ name: $('#cn').value.trim(), reach: $('#cp').value.trim(), topic: $('#ct').value, text: $('#cm').value.trim(), at: Date.now() }); note(`${$('#cn').value.trim()} sent a message`); save(); e.target.reset(); }
    $('#cDone').textContent = bad ? '' : 'Message received. In this prototype it goes to the admin console in this browser only.';
    return bad && $('#' + bad).focus();
  }
  const l = byId(e.target.dataset.id), v = num($('#amt').value);
  if (v < least(l)) { $('#amtErr').textContent = `Enter ${naira(least(l))} or more.`; return $('#amt').focus(); }
  if (v > price(l) * 3) { $('#amtErr').textContent = `That is more than three times the current price. Check the amount per ${good(l).unit}.`; return $('#amt').focus(); }
  S.asking = v; pending = l.id; panel(l); $('[data-act=confirm]').focus();
});
addEventListener('input', e => {
  const t = e.target;
  if (t.matches('#calc,#amt,[data-k=start],[data-k=reserve]')) { const n = num(t.value), end = t.selectionStart === t.value.length; if (end) t.value = n ? n.toLocaleString('en-NG') : ''; }
  if (t.dataset.h === 't') { R.t = Math.max(1, num(t.value)); haul(false); }
  if (t.id === 'calc') $('#calcOut').innerHTML = split(num(t.value));
  if (t.dataset.af && t.type === 'search') return adminType(t);
  if (t.id === 'find') { find = t.value; catalogue(); }
  if (t.dataset.it && t.tagName === 'INPUT') { draft().items[t.dataset.it][t.dataset.k] = t.value; sums(); }
});
addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.h && t.dataset.h !== 't') { R[t.dataset.h] = t.value; haul(); }
  if (t.name === 'mode') { R.mode = t.value; haul(); $(`[name=mode][value=${t.value}]`).focus({ preventScroll: true }); }
  if (t.dataset.ship) { const l = byId(t.dataset.id); l.ship = { ...shipOf(l), [t.dataset.ship]: t.value }; save(); const id = t.id; show(true); $('#' + id)?.focus({ preventScroll: true }); }
  if (t.dataset.f) { F[route()][t.dataset.f] = t.value; list(route()); }
  adminChange(t);
  if (t.dataset.kind) pick(t.dataset.kind, t.checked), find || catalogue(), $(`[data-kind="${t.dataset.kind}"]`)?.focus({ preventScroll: true });
  if (t.dataset.k === 'unit') { draft().items[t.dataset.it].unit = t.value; const id = t.id; items(); $('#' + id).focus({ preventScroll: true }); }
  if (t.dataset.d) { draft()[t.dataset.d] = t.value; save(); }
  if (t.dataset.paper) { const d = draft(); d.papers = d.papers.filter(p => p !== t.dataset.paper).concat(t.checked ? t.dataset.paper : []); save(); }
  if (t.dataset.photo && t.files[0]) { const it = draft().items[t.dataset.photo]; shrink(t.files[0]).then(u => { it.photo = u; items(); }, () => toast('That file could not be read as a photo. Try a JPG or PNG.')); }
});
$('#menu').onclick = () => { const o = $('#nav').classList.toggle('open'); $('#menu').setAttribute('aria-expanded', o); };
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) { $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); } });
$('#reset').onclick = () => { try { localStorage.removeItem(KEY); } catch {} S = load(); save(); if (route() === 'home') show(); else location.hash = 'home'; toast('Demo reset.'); };
$('.skip').onclick = e => { e.preventDefault(); main.focus(); };
addEventListener('hashchange', () => show());

setInterval(() => {
  const now = Date.now(); let ended = false;
  live().forEach(l => { if (l.ends > now) return; if (l.sample && !l.bids.some(b => b.by)) { while (l.ends < now) l.ends += 24 * H; save(); } else close(l); ended = true; });
  document.querySelectorAll('[data-ends]').forEach(t => { const s = left(t.dataset.ends - now); if (t.textContent !== s) t.textContent = s; });
  if (ended && !['sell', 'how', 'contact'].includes(route()) && !$('#authForm') && !$('.pwForm') && !$('#dlg') && !document.activeElement?.matches('.console input,.console select')) show(true);
}, 1000);
// Every so often a sample bidder raises a lot you are not involved in.
setInterval(() => {
  const ls = live().filter(l => l.sample && !l.bids.some(b => b.by) && !isMine(l) && (l.rivals || 0) < 4);
  if (ls.length && !document.hidden) rival(ls[Math.random() * ls.length | 0]);
}, 9000);
save(); show(); opening();
addEventListener('resize', () => turn(0));
