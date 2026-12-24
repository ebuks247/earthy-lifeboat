{
// ---------- State ----------
const KEY = 'earthy-lifeboat-v1', $ = s => document.querySelector(s), main = $('#main');
const STEPS = ['Won', 'Paid', 'Inspected', 'Delivered', 'Seller paid'];
const STAGE = { payment: 1, paid: 2, inspected: 3, delivered: 4, settled: 5 };
let S = load();
const F = { agro: { kind: '', state: '', sort: 'soon' }, minerals: { kind: '', state: '', sort: 'soon' } };
let pending = null, photos = [];

function load() {
  let s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!s || !Array.isArray(s.lots)) s = { lots: sampleLots(), rate: 3, next: 1060, draft: {} };
  // Bring sample auctions nobody here has bid on back to life if they ended while the page was closed.
  const now = Date.now();
  s.lots.forEach(l => { if (l.status === 'live' && l.sample && l.ends < now && !l.bids.some(b => b.me)) while (l.ends < now) l.ends += 24 * H; });
  return s;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

// ---------- Helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const naira = n => '₦' + Math.round(n).toLocaleString('en-NG');
const short = n => n >= 1e9 ? '₦' + +(n / 1e9).toFixed(2) + 'bn' : n >= 1e6 ? '₦' + +(n / 1e6).toFixed(1) + 'm' : naira(n);
const good = l => GOODS[l.kind];
const top_ = l => l.bids[l.bids.length - 1];
const price = l => top_(l) ? top_(l).amt : l.start;
const total = l => price(l) * l.qty;
const fee = l => total(l) * (l.rate ?? S.rate) / 100;
const qty = l => `${l.qty.toLocaleString('en-NG')} ${good(l).unit}${l.qty === 1 ? '' : 's'}`;
const step = l => { const p = price(l) * .01, m = 10 ** Math.floor(Math.log10(p)); return Math.ceil(p / m) * m; };
const least = l => top_(l) ? price(l) + step(l) : l.start;
const byId = id => S.lots.find(l => l.id === +id);
const live = () => S.lots.filter(l => l.status === 'live');
const pic = (kind, seed) => `<canvas data-grain="${kind}" data-seed="${seed}" aria-hidden="true"></canvas>`;
function left(ms) {
  if (ms <= 0) return 'Ended';
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`;
}
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
const clock = l => `<time data-ends="${l.ends}" class="${l.ends - Date.now() < 3 * H ? 'soon' : ''}">${left(l.ends - Date.now())}</time>`;
let toastT; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); }

// ---------- Home ----------
function home() {
  const tray = [1042, 1044, 1043, 1050, 1045, 1049, 1046].map(byId).filter(l => l && l.status === 'live');
  live().forEach(l => { if (tray.length < 7 && !tray.includes(l)) tray.push(l); });
  const soon = live().sort((a, b) => a.ends - b.ends).slice(0, 6);
  return `
  <section class="hero">
    <div class="wrap say">
      <h1>Nigerian seeds and stones, sold to the highest bidder</h1>
      <div><p>Sellers list a lot. Verified buyers bid until the clock runs out. We hold the money until the goods arrive.</p>
      <div class="acts"><a class="btn" href="#agro">Browse lots</a><a class="btn quiet" href="#sell">Sell a lot</a></div></div>
    </div>
    <div class="tray">${tray.map((l, i) => `
      <a class="cell" href="#lot-${l.id}">${pic(l.kind, l.id)}<span class="slip"><b>${good(l).name}</b><span class="price" data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</span><span>${i ? '' : `${qty(l)} from ${l.state}, `}${i ? 'Closes' : 'closes'} in ${clock(l)}</span></span></a>`).join('')}
    </div>
  </section>
  <section class="sec wrap">
    <div class="head"><h2>Closing soonest</h2><p class="soft">${live().length} lots open for bids</p></div>
    <ul class="rows">${soon.map(l => `<li>
      <div class="pic">${pic(l.kind, l.id)}</div>
      <div><h3><a href="#lot-${l.id}">${good(l).name}</a></h3><p class="soft">${qty(l)}, ${l.state}. Lot ${l.id}</p></div>
      <div><p class="price big" data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</p><p class="soft" data-count="${l.id}">${count(l)}</p></div>
      <p class="when">${clock(l)} left</p>
      <a class="btn dark small" href="#lot-${l.id}" aria-label="Bid on ${good(l).name}, lot ${l.id}">Place a bid</a></li>`).join('')}</ul>
  </section>
  <section class="pair">
    <a href="#agro"><div class="pic">${pic('maize', 3)}</div><div class="txt"><h2>Agro market</h2><p>Sesame, soybeans, cowpea, egusi, groundnut, grains and cashew. Sold by the tonne with a quality test on every lot.</p><span class="go">See ${live().filter(l => good(l).market === 'agro').length} agro lots</span></div></a>
    <a href="#minerals"><div class="pic">${pic('tourmaline', 5)}</div><div class="txt"><h2>Minerals and gems market</h2><p>Lithium, lead, tin and barite by the tonne. Sapphire, tourmaline and aquamarine by the carat, with a lab report.</p><span class="go">See ${live().filter(l => good(l).market === 'minerals').length} mineral lots</span></div></a>
  </section>
  <section class="sec wrap split">
    <div><h2>How a sale works</h2>${stepList()}</div>
    ${calcBox()}
  </section>
  <section class="band"><div class="wrap"><div><h2>Have goods ready to sell?</h2><p>List them in a few minutes. Our team checks your papers before the lot goes live.</p></div><a class="btn dark" href="#sell">Sell a lot</a></div></section>`;
}
const count = l => l.bids.length ? `${l.bids.length} bid${l.bids.length > 1 ? 's' : ''}` : 'No bids yet';
const stepList = () => `<ol class="steps">${[
  ['The seller lists a lot', 'Photos, test results, a starting price and a private minimum price.'],
  ['We check it', 'Our team confirms the seller, the papers and the goods before bidding opens.'],
  ['Buyers bid', 'A refundable deposit keeps bids serious. A late bid adds five minutes to the clock.'],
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
  const f = F[m], agro = m === 'agro', kinds = Object.keys(GOODS).filter(k => GOODS[k].market === m);
  return `<div class="mhead ${m}"><div class="wrap"><h1>${agro ? 'Agro market' : 'Minerals and gems market'}</h1>
    <p>${agro ? 'Seeds, grains and nuts from across Nigeria. Each lot comes with a quality test report.' : 'Ores by the tonne and gemstones by the carat. Buyers need a mineral trading licence on file before they bid.'}</p></div></div>
  <div class="wrap"><div class="filters">
    <div class="f wide"><label for="fk">Commodity</label><select id="fk" data-f="kind"><option value="">All ${agro ? 'agro' : 'minerals and gems'}</option>${kinds.map(k => `<option value="${k}" ${f.kind === k ? 'selected' : ''}>${GOODS[k].name}</option>`).join('')}</select></div>
    <div class="f"><label for="fs">State</label><select id="fs" data-f="state"><option value="">All states</option>${[...new Set(live().filter(l => good(l).market === m).map(l => l.state))].sort().map(s => `<option ${f.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="f"><label for="fo">Sort by</label><select id="fo" data-f="sort">${[['soon', 'Closing soonest'], ['low', 'Lowest lot total'], ['high', 'Highest lot total'], ['bids', 'Most bids']].map(([v, t]) => `<option value="${v}" ${f.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <p class="count" id="count" aria-live="polite"></p></div><div id="list"></div></div>`;
}
function list(m) {
  const f = F[m], sort = { soon: (a, b) => a.ends - b.ends, low: (a, b) => total(a) - total(b), high: (a, b) => total(b) - total(a), bids: (a, b) => b.bids.length - a.bids.length }[f.sort];
  const ls = live().filter(l => good(l).market === m && (!f.kind || l.kind === f.kind) && (!f.state || l.state === f.state)).sort(sort);
  $('#count').textContent = `${ls.length} lot${ls.length === 1 ? '' : 's'}`;
  $('#list').innerHTML = ls.length ? `<div class="lots">${ls.map(l => `<a href="#lot-${l.id}"><div class="pic">${pic(l.kind, l.id)}</div><h3>${good(l).name}</h3><p class="soft">${qty(l)}, ${l.state}</p>
    <div class="l2"><p class="price big" data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</p><p>${clock(l)}</p></div><p class="soft"><span data-tot="${l.id}">${short(total(l))}</span> for the lot, <span data-count="${l.id}">${count(l).toLowerCase()}</span></p></a>`).join('')}</div>`
    : `<div class="empty"><h2>No lots match those filters</h2><p>Try another state or commodity.</p><button class="btn dark" data-act="clear" data-m="${m}">Clear filters</button></div>`;
  Grains.watch($('#list'));
}

// ---------- Lot ----------
function lot(l) {
  const g = good(l), have = l.papers || papersFor(l.kind);
  return `<div class="wrap"><a class="crumb" href="#${g.market}">Back to ${g.market === 'agro' ? 'agro market' : 'minerals and gems'}</a>
  <h1 class="lot-h">${qty(l)} of ${g.name.charAt(0).toLowerCase() + g.name.slice(1)}</h1><p class="soft lot-s">Lot ${l.id}. Sold by ${esc(l.seller)}, ${l.state}</p>
  <div class="lot"><div class="hero-pic">${pic(l.kind, l.id)}</div>
    <div class="side" id="panel"></div>
    <div><h2 style="margin-top:0">Quality</h2><dl class="specs">${Object.entries(l.specs).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('') || '<div><dt>Details</dt><dd>To be confirmed at inspection</dd></div>'}</dl>
    <h2>Papers</h2><ul class="papers">${papersFor(l.kind).map(p => `<li><span>${p}</span>${have.includes(p) ? `<span class="ok">${l.status === 'review' ? 'Uploaded' : 'Checked'}</span>` : '<span class="no">Missing</span>'}</li>`).join('')}</ul>
    <h2>Collection and delivery</h2><p>Goods are in ${l.state} State. After payment our inspector weighs and tests the lot before it leaves. The buyer arranges transport or asks us for a quote.</p></div>
  </div></div>`;
}
function panel(l, bump) {
  const el = $('#panel'); if (!el) return;
  const g = good(l), t = top_(l), mine = t?.me, met = price(l) >= l.reserve && !!t;
  const typed = $('#amt')?.value, focus = document.activeElement?.id === 'amt';
  let body;
  if (l.status === 'live' && l.mineAsSeller) body = `<p class="state">This is your lot</p><p class="hint">Sellers cannot bid on their own goods.</p>`;
  else if (l.status === 'live' && pending === l.id) {
    const amt = S.asking;
    body = `<div class="confirm"><h3>Confirm your bid</h3><dl class="sum" style="margin-top:12px"><div><dt>Your bid per ${g.unit}</dt><dd>${naira(amt)}</dd></div><div><dt>${qty(l)}</dt><dd>${naira(amt * l.qty)}</dd></div><div class="total"><dt>Deposit held now, 5%</dt><dd>${naira(amt * l.qty * .05)}</dd></div></dl>
      <p class="hint">You get the deposit back if you are outbid. If you win, you must pay for the whole lot.</p><div class="bid"><button class="btn" data-act="confirm" data-id="${l.id}">Place bid of ${naira(amt)}</button><button class="link" data-act="cancel" data-id="${l.id}">Change amount</button></div></div>`;
  } else if (l.status === 'live') body = `<form class="bid" id="bidForm" data-id="${l.id}" novalidate><label for="amt">Your bid per ${g.unit} (₦)</label><input id="amt" inputmode="numeric" autocomplete="off" aria-describedby="amtErr amtHint" value="${least(l).toLocaleString('en-NG')}">
      <div class="quick">${[1, 3, 5].map(n => `<button type="button" data-act="add" data-v="${(top_(l) ? price(l) : l.start) + step(l) * n}">+${short(step(l) * n)}</button>`).join('')}</div><p class="err" id="amtErr" role="alert"></p><p class="hint" id="amtHint">Lowest bid you can place is ${naira(least(l))}.</p><button class="btn">Review bid</button></form>`;
  else if (l.status === 'review') body = `<p class="state">Waiting for our team to check it</p><p class="hint">Bidding opens once the papers are approved.</p>`;
  else body = `<p class="state">${l.status === 'unsold' ? 'Not sold. The minimum price was not met.' : mine ? 'You won this lot' : l.status === 'returned' ? 'Sent back to the seller' : 'Sold'}</p>${mine && l.status === 'payment' ? `<div class="bid"><a class="btn" href="#buying">Pay for this lot</a></div>` : ''}`;
  el.innerHTML = `<div class="panel"><div class="clock"><span>${l.status === 'live' ? 'Closes in' : l.status === 'review' ? 'Not open yet' : 'Auction closed'}</span>${l.status === 'live' ? `<time data-ends="${l.ends}">${left(l.ends - Date.now())}</time>` : ''}</div>
    <div class="in"><p>${t ? 'Highest bid' : 'Starting price'} per ${g.unit}</p><p class="now num ${bump ? 'bump' : ''}">${naira(price(l))}</p><p class="soft">${naira(total(l))} for the whole lot</p>
    <div aria-live="polite">${l.status === 'live' && !l.mineAsSeller ? `<p class="state ${mine ? 'ok' : l.bids.some(b => b.me) ? 'no' : ''}">${mine ? 'You are the highest bidder' : l.bids.some(b => b.me) ? 'You have been outbid' : met ? 'Minimum price met' : 'Minimum price not met yet'}</p>` : ''}${mine && l.status === 'live' && !met ? '<p class="hint">The seller\'s minimum price has not been met yet.</p>' : ''}</div>
    ${body}
    <div class="hist"><h3>${count(l)}</h3><ul>${[...l.bids].reverse().slice(0, 6).map(b => `<li class="${b.me ? 'me' : ''}"><span>${b.me ? 'You' : b.who}<span class="soft">, ${ago(b.at).toLowerCase()}</span></span><span class="num">${naira(b.amt)}</span></li>`).join('')}</ul></div></div>
    ${l.status === 'live' && l.bids.length ? `<div class="demo-act">For the demo: <button class="link" data-act="end" data-id="${l.id}">close this auction now</button></div>` : ''}</div>`;
  if (typed && num(typed) >= least(l) && $('#amt')) $('#amt').value = typed;
  if (focus) $('#amt')?.focus();
}
const num = s => +String(s).replace(/[^\d.]/g, '') || 0;

// ---------- Auction rules ----------
function bid(l, amt, who, me) {
  l.bids.push({ who, amt, me: me || undefined, at: Date.now() });
  if (l.ends - Date.now() < 5 * 60e3) l.ends = Date.now() + 5 * 60e3;   // late bids add five minutes
  save(); refresh(l, true);
}
function close(l) {
  const t = top_(l);
  l.ends = Math.min(l.ends, Date.now()); l.rate = S.rate; pending = null;
  l.status = t && t.amt >= l.reserve ? 'payment' : 'unsold';
  save();
  if (t?.me) toast(l.status === 'payment' ? `You won lot ${l.id}. Pay to secure it.` : `Lot ${l.id} closed below the seller's minimum price.`);
}
function rival(l) {   // sample bidders, so the page behaves like a real auction
  const mine = top_(l)?.me, others = ['Bidder 08', 'Bidder 19', 'Bidder 33', 'Bidder 60', 'Bidder 72'].filter(w => w !== top_(l)?.who);
  l.rivals = (l.rivals || 0) + 1;
  bid(l, least(l), others[Math.random() * others.length | 0]);
  if (mine) toast(`You were outbid on lot ${l.id}.`);
}
function refresh(l, bump) {
  document.querySelectorAll(`[data-now="${l.id}"]`).forEach(e => { e.textContent = `${naira(price(l))} per ${good(l).unit}`; });
  document.querySelectorAll(`[data-count="${l.id}"]`).forEach(e => { e.textContent = count(l); });
  document.querySelectorAll(`[data-tot="${l.id}"]`).forEach(e => { e.textContent = short(total(l)); });
  if (route() === 'lot-' + l.id && pending !== l.id) panel(l, bump);
  if (route() === 'buying') show(true);
}

// ---------- Orders ----------
const track = l => `<ol class="track">${STEPS.map((s, i) => { const n = STAGE[l.status]; return `<li class="${i < n ? 'done' : i === n ? 'next' : ''}">${s}</li>`; }).join('')}</ol>`;
const order = (l, line, act) => `<div class="order"><div class="pic">${pic(l.kind, l.id)}</div><div><h3><a href="#lot-${l.id}">${good(l).name}, ${qty(l)}</a></h3><p class="soft">Lot ${l.id}, ${l.state}</p><p>${line}</p></div><div class="act">${act || ''}</div>${track(l)}</div>`;
const go = (l, to, text, cls = '') => `<button class="btn small ${cls}" data-act="move" data-id="${l.id}" data-to="${to}">${text}</button>`;

function buying() {
  const mine = S.lots.filter(l => l.bids.some(b => b.me)), open = mine.filter(l => l.status === 'live'), won = mine.filter(l => top_(l).me && STAGE[l.status]), lost = mine.filter(l => l.status !== 'live' && !won.includes(l));
  const line = { payment: l => `Pay ${naira(total(l))} into escrow within 48 hours.`, paid: () => 'Payment held. Our inspector is checking the goods.', inspected: () => 'Goods passed inspection and are on the way.', delivered: () => 'You confirmed delivery. We are paying the seller.', settled: () => 'Complete.' };
  return `<div class="wrap page"><h1>My bids</h1>${mine.length ? '' : `<p>You have not placed a bid yet. Pick a lot, enter a price and it will show up here.</p><div class="acts"><a class="btn" href="#agro">Browse agro lots</a><a class="btn quiet" href="#minerals">Browse minerals and gems</a></div>`}
  ${won.length ? `<h2>Won</h2>${won.map(l => order(l, line[l.status](l), l.status === 'payment' ? go(l, 'paid', `Pay ${short(total(l))}`) : l.status === 'inspected' ? go(l, 'delivered', 'Confirm delivery') : l.status === 'paid' || l.status === 'delivered' ? '<a class="link" href="#desk">Continue as our team</a>' : '')).join('')}` : ''}
  ${open.length ? `<h2>Open</h2><ul class="rows">${open.map(l => `<li><div class="pic">${pic(l.kind, l.id)}</div><div><h3><a href="#lot-${l.id}">${good(l).name}</a></h3><p class="soft">${qty(l)}, ${l.state}</p></div><div><p class="price big">${naira(price(l))} per ${good(l).unit}</p><p class="${top_(l).me ? 'ok' : 'no'}">${top_(l).me ? 'You are the highest bidder' : 'You have been outbid'}</p></div><p class="when">${clock(l)} left</p><a class="btn dark small" href="#lot-${l.id}">${top_(l).me ? 'View lot' : 'Bid again'}</a></li>`).join('')}</ul>` : ''}
  ${lost.length ? `<h2>Closed</h2><ul class="rows">${lost.map(l => `<li><div class="pic">${pic(l.kind, l.id)}</div><div><h3>${good(l).name}</h3><p class="soft">Lot ${l.id}</p></div><div><p>${l.status === 'unsold' ? 'Minimum price not met' : 'Sold to another bidder'}</p><p class="soft">Your deposit was returned</p></div></li>`).join('')}</ul>` : ''}</div>`;
}

function selling() {
  const mine = S.lots.filter(l => l.mineAsSeller).sort((a, b) => b.id - a.id), wait = mine.filter(l => ['review', 'returned'].includes(l.status)), open = mine.filter(l => l.status === 'live'), sold = mine.filter(l => STAGE[l.status]);
  const say = { payment: 'Waiting for the buyer to pay.', paid: 'Buyer has paid into escrow. Keep the goods ready for inspection.', inspected: 'Passed inspection. On the way to the buyer.', delivered: 'Delivered. Your payout is being sent.', settled: 'Paid out.' };
  const row = (l, a, b) => `<li><div class="pic">${pic(l.kind, l.id)}</div><div><h3><a href="#lot-${l.id}">${good(l).name}</a></h3><p class="soft">${qty(l)}. Lot ${l.id}</p></div>${a}<p class="when">${b}</p></li>`;
  return `<div class="wrap page"><div class="head" style="margin:0"><h1 style="font-size:clamp(31px,4vw,46px)">My lots</h1><a class="btn" href="#sell">Sell a lot</a></div>
  ${wait.length ? `<h2>Waiting for checks</h2><ul class="rows">${wait.map(l => row(l, `<div><p class="price">${naira(l.start)} starting price</p><p class="soft">${naira(l.reserve)} minimum</p></div>`, l.status === 'returned' ? '<span class="no">Papers needed</span>' : 'With our team')).join('')}</ul>` : ''}
  ${open.length ? `<h2>Open for bids</h2><ul class="rows">${open.map(l => row(l, `<div><p class="price big" data-now="${l.id}">${naira(price(l))} per ${good(l).unit}</p><p class="soft">${count(l)}</p></div>`, `${clock(l)} left`)).join('')}</ul>` : ''}
  ${sold.length ? `<h2>Sold</h2>${sold.map(l => order(l, `${say[l.status]} You receive <b>${naira(total(l) - fee(l))}</b> after ${l.rate}% commission.`)).join('')}` : ''}</div>`;
}

function desk() {
  const q = S.lots.filter(l => l.status === 'review'), run = S.lots.filter(l => STAGE[l.status] && l.status !== 'settled'), done = S.lots.filter(l => l.status === 'settled'), sum = (a, f) => a.reduce((n, l) => n + f(l), 0);
  const held = run.filter(l => l.status !== 'payment');
  const act = l => ({ payment: '<p class="soft">Buyer to pay</p>', paid: go(l, 'inspected', 'Pass inspection'), inspected: '<p class="soft">Buyer to confirm delivery</p>', delivered: go(l, 'settled', `Pay seller ${short(total(l) - fee(l))}`) }[l.status]);
  return `<div class="wrap page"><h1>Our team's desk</h1><p>Approve new lots, move sales along and see what the company has earned.</p>
  <dl class="figs"><div><dt>Commission earned</dt><dd>${short(sum(done, fee))}</dd></div><div><dt>Commission on the way</dt><dd>${short(sum(run, fee))}</dd></div><div><dt>Held in escrow</dt><dd>${short(sum(held, total))}</dd></div><div><dt>Lots to check</dt><dd>${q.length}</dd></div></dl>
  <h2>Lots to check</h2>${q.length ? q.map(l => { const miss = papersFor(l.kind).filter(p => !(l.papers || []).includes(p)); return `<div class="queue"><div class="pic">${pic(l.kind, l.id)}</div><div><h3><a href="#lot-${l.id}">${good(l).name}, ${qty(l)}</a></h3><p class="soft">${esc(l.seller)}, ${l.state}</p><p>Starts at ${naira(l.start)}, minimum ${naira(l.reserve)}</p></div>
    <ul>${papersFor(l.kind).map(p => `<li><span class="${miss.includes(p) ? 'no' : 'ok'}">${miss.includes(p) ? 'Missing' : 'Received'}</span> ${p}</li>`).join('')}</ul>
    <div class="do"><button class="btn small" data-act="approve" data-id="${l.id}" ${miss.length ? 'disabled' : ''}>Approve lot</button><button class="btn quiet small" data-act="return" data-id="${l.id}">Send back</button></div></div>`; }).join('') : '<p class="soft">Nothing waiting. New listings from sellers appear here.</p>'}
  <h2>Sales in progress</h2>${run.length ? run.map(l => order(l, `${naira(total(l))} sale, ${naira(fee(l))} commission`, act(l))).join('') : '<p class="soft">No sales in progress.</p>'}
  <h2>Commission rate</h2><div class="rate"><label for="rate" style="margin:0">Taken from each new sale</label><input type="range" id="rate" min="1" max="10" step="0.5" value="${S.rate}"><output id="rateOut" for="rate">${S.rate}%</output></div>
  <h2>Completed sales</h2><div class="scroll"><table><thead><tr><th>Lot</th><th class="r">Sale</th><th class="r">Commission</th><th class="r">Paid to seller</th></tr></thead><tbody>${done.map(l => `<tr><td>${good(l).name}<br><span class="soft">Lot ${l.id}, ${l.rate}%</span></td><td class="r">${short(total(l))}</td><td class="r"><b>${naira(fee(l))}</b></td><td class="r">${short(total(l) - fee(l))}</td></tr>`).join('')}</tbody></table></div></div>`;
}

// ---------- Sell ----------
function sell() {
  const d = { kind: 'sesame', qty: '', state: 'Kaduna', start: '', reserve: '', days: '3', papers: [], ...S.draft }; S.draft = d;
  const group = m => Object.keys(GOODS).filter(k => GOODS[k].market === m).map(k => `<label><input type="radio" name="kind" value="${k}" ${d.kind === k ? 'checked' : ''}><div class="pic">${pic(k, 2)}</div><span>${GOODS[k].name}</span></label>`).join('');
  return `<div class="wrap page"><h1>Sell a lot</h1><p>Fill this in once. Our team checks it, then buyers can start bidding.</p>
  <form class="sell" id="sellForm" novalidate><div>
    <fieldset><legend>What are you selling?</legend><div class="pick"><h3>Agro</h3>${group('agro')}<h3>Minerals and gems</h3>${group('minerals')}</div></fieldset>
    <fieldset><legend>How much, and where is it?</legend><div class="g2">
      <div><label for="qty" id="qtyL"></label><input id="qty" inputmode="decimal" value="${esc(d.qty)}" autocomplete="off"><p class="err" data-e="qty"></p></div>
      <div><label for="state">State</label><select id="state">${STATES.map(s => `<option ${d.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div></div></fieldset>
    <fieldset><legend>Price and time</legend><div class="g2">
      <div><label for="start" id="startL"></label><input id="start" inputmode="numeric" value="${esc(d.start)}" autocomplete="off"><p class="err" data-e="start"></p></div>
      <div><label for="reserve" id="resL"></label><input id="reserve" inputmode="numeric" value="${esc(d.reserve)}" autocomplete="off"><p class="err" data-e="reserve"></p></div>
      <p class="hint full" style="margin:0">Bidding opens at the starting price. If no bid reaches your minimum, you keep the goods. Buyers only see whether it has been met.</p>
      <div><label for="days">Bidding stays open for</label><select id="days">${[1, 3, 5, 7].map(n => `<option value="${n}" ${+d.days === n ? 'selected' : ''}>${n} day${n > 1 ? 's' : ''}</option>`).join('')}</select></div></div></fieldset>
    <fieldset><legend>Photos and papers</legend><label for="photo">Photos of the goods</label><input type="file" id="photo" accept="image/*" multiple><div class="photos" id="photos"></div>
      <p class="lab" style="margin-top:20px">Papers you can provide</p><div id="papers"></div><p class="hint">In this prototype, tick a paper to mark it as uploaded. Lots with missing papers cannot be approved.</p></fieldset>
    <button class="btn">Send for checking</button></div>
    <aside class="payout" id="payout" aria-live="polite"></aside></form></div>`;
}
function sellSync(kindChanged) {
  const f = $('#sellForm'), d = S.draft; if (!f) return;
  d.kind = f.querySelector('[name=kind]:checked').value;
  ['qty', 'state', 'start', 'reserve', 'days'].forEach(k => d[k] = $('#' + k).value);
  if (kindChanged) {
    const u = GOODS[d.kind].unit;
    $('#qtyL').textContent = u === 'carat' ? 'Total weight in carats' : 'Quantity in tonnes';
    $('#startL').textContent = `Starting price per ${u} (₦)`; $('#resL').textContent = `Minimum price per ${u} (₦)`;
    $('#papers').innerHTML = papersFor(d.kind).map((p, i) => `<label class="chk"><input type="checkbox" id="p${i}" value="${p}" ${d.papers.includes(p) ? 'checked' : ''}>${p}</label>`).join('');
  } else d.papers = [...f.querySelectorAll('#papers input:checked')].map(i => i.value);
  const t = num(d.qty) * (num(d.reserve) || num(d.start)), box = $('#payout');
  if (kindChanged || !box.innerHTML) box.innerHTML = `<div class="pic">${pic(d.kind, 9)}</div><div class="in" id="pay"></div>`;
  $('#pay').innerHTML = `<h2>${GOODS[d.kind].name}</h2><p class="soft">${num(d.qty) ? `${num(d.qty).toLocaleString('en-NG')} ${GOODS[d.kind].unit}s, ` : ''}${d.state}</p>${t ? `<p style="margin-top:16px">If it sells at your ${num(d.reserve) ? 'minimum' : 'starting'} price:</p>${split(t)}` : '<p style="margin-top:16px">Enter a quantity and price to see what you would be paid.</p>'}`;
  Grains.watch(box); save();
}
function sellSubmit() {
  const d = S.draft, errs = {}, u = GOODS[d.kind].unit;
  if (!num(d.qty)) errs.qty = `Enter how many ${u}s you are selling.`;
  if (!num(d.start)) errs.start = `Enter a starting price per ${u}.`;
  if (num(d.reserve) < num(d.start) || !num(d.reserve)) errs.reserve = 'Enter a minimum price at or above the starting price.';
  document.querySelectorAll('[data-e]').forEach(e => { e.textContent = errs[e.dataset.e] || ''; $('#' + e.dataset.e).setAttribute('aria-invalid', !!errs[e.dataset.e]); });
  const first = Object.keys(errs)[0]; if (first) return $('#' + first).focus();
  S.lots.push({ id: S.next++, kind: d.kind, qty: num(d.qty), state: d.state, seller: 'Zaria Road Farms', start: num(d.start), reserve: num(d.reserve), ends: 0, hours: d.days * 24, specs: {}, bids: [], status: 'review', mineAsSeller: true, papers: d.papers.filter(p => papersFor(d.kind).includes(p)) });
  S.draft = {}; photos = []; save(); toast('Sent for checking. Switch to Our team to approve it.'); location.hash = 'selling';
}

// ---------- How it works ----------
const how = () => `<div class="wrap page"><h1>How it works</h1><p>One set of rules for every lot, so buyers know what they are getting and sellers know when they will be paid.</p>
  <div class="split" style="margin-top:20px"><div>${stepList()}</div>${calcBox()}</div>
  <div class="prose" style="margin-top:64px"><div><h3>If you are buying</h3><ul><li>You bid per tonne or per carat, and the whole lot is sold together.</li><li>We hold a refundable 5% deposit when you bid.</li><li>If you win, pay into escrow within 48 hours.</li><li>For minerals, your trading licence must be on file.</li></ul></div>
  <div><h3>If you are selling</h3><ul><li>Listing is free. We take commission only when a lot sells.</li><li>Your minimum price stays private.</li><li>Our inspector weighs and tests the goods before they leave.</li><li>You are paid once the buyer confirms delivery.</li></ul></div>
  <div><h3>Papers for agro lots</h3><ul>${PAPERS.agro.map(p => `<li>${p}</li>`).join('')}</ul></div><div><h3>Papers for minerals and gems</h3><ul>${PAPERS.ore.map(p => `<li>${p}</li>`).join('')}<li>${PAPERS.gem[0]}, for gemstones</li></ul></div></div>
  <p class="hint" style="margin-top:36px">The ${S.rate}% commission, 5% deposit and 48-hour limit are placeholders for this prototype until the company sets its terms.</p></div>`;

// ---------- Router ----------
const route = () => location.hash.slice(1) || 'home';
function show(keep) {
  const r = route(), id = r.match(/^lot-(\d+)$/)?.[1], l = id && byId(id);
  if (r === 'main') return;
  if (!keep) pending = null;
  const views = { home, agro: () => market('agro'), minerals: () => market('minerals'), sell, buying, selling, desk, how };
  main.innerHTML = l ? lot(l) : (views[r] || (() => `<div class="wrap page"><h1>We could not find that page</h1><p>The lot may have been removed when the demo was reset.</p><div class="acts"><a class="btn" href="#agro">Browse lots</a></div></div>`))();
  if (l) panel(l); if (F[r]) list(r); if (r === 'sell') sellSync(true);
  Grains.watch(main);
  document.title = (main.querySelector('h1')?.textContent && r !== 'home' ? main.querySelector('h1').textContent + ' | ' : '') + 'Earthy Lifeboat';
  document.querySelectorAll('.top a,.roles a').forEach(a => a.getAttribute('href') === '#' + r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false');
  if (!keep) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}

// ---------- Events ----------
const ACT = {
  add: b => { $('#amt').value = (+b.dataset.v).toLocaleString('en-NG'); $('#amtErr').textContent = ''; },
  confirm: (b, l) => {
    pending = null;
    if (S.asking < least(l)) { panel(l); $('#amtErr').textContent = `Someone just bid higher. Offer at least ${naira(least(l))}.`; return; }
    bid(l, S.asking, 'You', true); toast('Bid placed. You are the highest bidder.');
    if ((l.rivals || 0) < 1) setTimeout(() => { if (l.status === 'live' && top_(l).me && S.lots.includes(l)) rival(l); }, 12000);
  },
  cancel: (b, l) => { pending = null; panel(l); $('#amt').focus(); },
  end: (b, l) => { close(l); panel(l); if (!top_(l).me) toast(`Lot ${l.id} closed.`); },
  move: (b, l) => { l.status = b.dataset.to; save(); show(true); toast({ paid: 'Payment held in escrow. Our team inspects next.', inspected: 'Inspection passed. The buyer confirms delivery next.', delivered: 'Delivery confirmed. Our team pays the seller next.', settled: `Seller paid. ${naira(fee(l))} commission earned.` }[l.status]); },
  approve: (b, l) => { l.status = 'live'; l.ends = Date.now() + l.hours * H; save(); show(true); toast(`Lot ${l.id} is open for bids.`); },
  return: (b, l) => { l.status = 'returned'; save(); show(true); toast(`Lot ${l.id} sent back to the seller.`); },
  clear: b => { F[b.dataset.m] = { kind: '', state: '', sort: 'soon' }; show(true); },
};
addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b, byId(b.dataset.id)); });
addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'sellForm') return sellSubmit();
  const l = byId(e.target.dataset.id), v = num($('#amt').value);
  if (v < least(l)) { $('#amtErr').textContent = `Enter ${naira(least(l))} or more.`; return $('#amt').focus(); }
  if (v > price(l) * 3) { $('#amtErr').textContent = `That is more than three times the current price. Check the amount per ${good(l).unit}.`; return $('#amt').focus(); }
  S.asking = v; pending = l.id; panel(l); $('[data-act=confirm]').focus();
});
addEventListener('input', e => {
  const t = e.target;
  if (t.matches('#calc,#amt,#start,#reserve')) { const n = num(t.value), end = t.selectionStart === t.value.length; if (end) t.value = n ? n.toLocaleString('en-NG') : ''; }
  if (t.id === 'calc') $('#calcOut').innerHTML = split(num(t.value));
  if (t.id === 'rate') { S.rate = +t.value; $('#rateOut').textContent = S.rate + '%'; save(); }
  if (t.closest('#sellForm') && t.type !== 'file') sellSync(t.name === 'kind');
});
addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.f) { F[route()][t.dataset.f] = t.value; list(route()); }
  if (t.id === 'rate') show(true);
  if (t.id === 'photo') { photos.forEach(URL.revokeObjectURL); photos = [...t.files].slice(0, 6).map(f => URL.createObjectURL(f)); $('#photos').innerHTML = photos.map(u => `<img src="${u}" alt="Photo of your goods">`).join(''); }
});
$('#menu').onclick = () => { const o = $('#nav').classList.toggle('open'); $('#menu').setAttribute('aria-expanded', o); };
$('#nav').addEventListener('click', e => { if (e.target.closest('a')) { $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); } });
$('#reset').onclick = () => { try { localStorage.removeItem(KEY); } catch {} S = load(); save(); if (route() === 'home') show(); else location.hash = 'home'; toast('Demo reset.'); };
$('.skip').onclick = e => { e.preventDefault(); main.focus(); };
addEventListener('hashchange', () => show());

setInterval(() => {
  const now = Date.now(); let ended = false;
  live().forEach(l => { if (l.ends <= now) { close(l); ended = true; } });
  document.querySelectorAll('[data-ends]').forEach(t => { const s = left(t.dataset.ends - now); if (t.textContent !== s) t.textContent = s; });
  if (ended && !['sell', 'how'].includes(route())) show(true);
}, 1000);
// Every so often a sample bidder raises a lot you are not involved in.
setInterval(() => {
  const ls = live().filter(l => l.sample && !l.bids.some(b => b.me) && !l.mineAsSeller && (l.rivals || 0) < 3);
  if (ls.length && !document.hidden) rival(ls[Math.random() * ls.length | 0]);
}, 20000);
save(); show();
}
