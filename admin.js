// The admin console. Runs everything buyers and sellers do on the site.
// Loaded before app.js; it uses the state (S) and helpers defined there.

// ---------- Starting data ----------
const SETTINGS = { deposit: 5, payHours: 48, lateMin: 5, truckBase: 120000, truckKm: 1650, sharedKm: 88, port: 14500, courier: 95000, phone: '', email: '', office: '', hours: '' };
const FIRMS = ['Apapa Grain House', 'Oyingbo Foods', 'Aba Oil Millers', 'Kano Agro Exports', 'Ikeja Feeds', 'Onitsha Commodity Hub', 'Ibadan Produce Buyers', 'Calabar Trading Post', 'Sagamu Processors', 'Warri General Stores', 'Lekki Export Desk', 'Kaduna Mills', 'Enugu Ore Buyers', 'Jos Stone Merchants', 'Maiduguri Traders', 'Benin Cocoa Agents', 'Abuja Metals Desk', 'Epe Food Works', 'Owerri Grain Stores', 'Akure Cocoa House', 'Sokoto Trade Links', 'Uyo Fresh Exports', 'Minna Millers', 'Asaba Agro Supplies', 'Lafia Mineral Buyers', 'Gombe Produce Co'];
function seedUsers(lots) {
  const day = 24 * H, now = Date.now(), sellers = {}, bidders = new Set(['Bidder 08', 'Bidder 19', 'Bidder 33', 'Bidder 60', 'Bidder 72']);
  lots.forEach(l => { sellers[l.seller] ||= l.state; l.bids.forEach(b => b.me || b.by || bidders.add(b.who)); });
  const states = ['Lagos', 'Kano', 'Rivers', 'Oyo', 'Anambra', 'Kaduna'];
  return [
    { id: 1, name: 'Lagos Grain House', alias: 'Bidder 01', role: 'buyer', state: 'Lagos', status: 'verified', sample: true, at: now - 40 * day },
    ...Object.entries(sellers).map(([name, state], i) => ({ id: 100 + i, name, role: 'seller', state, status: 'verified', sample: name === 'Zaria Road Farms' || undefined, at: now - (12 + i * 3) * day })),
    ...[...bidders].sort().map((alias, i) => ({ id: 200 + i, name: FIRMS[i % FIRMS.length], alias, role: 'buyer', state: states[i % 6], status: 'verified', at: now - (8 + i * 4) * day })),
    { id: 301, name: 'Funtua Cotton and Grains', role: 'seller', state: 'Katsina', status: 'pending', at: now - 5 * H },
    { id: 302, name: 'Port Harcourt Spice Buyers', role: 'buyer', state: 'Rivers', status: 'pending', at: now - 20 * H },
  ];
}
function upgrade(s) {
  s.set = { ...SETTINGS, ...s.set }; s.off ||= { goods: {}, ship: {} }; s.edits ||= {}; s.messages ||= []; s.log ||= [];
  s.users ||= seedUsers(s.lots); s.auth ||= {}; s.drafts ||= {}; delete s.draft;
  // Saved demos from before there were accounts: hand their bids and lots to the sample buyer and seller.
  const old = s.users.find(u => u.me); if (old) { delete old.me; old.sample = true; old.alias = 'Bidder 01'; }
  s.users.forEach(u => { if (u.role === 'seller' && s.lots.some(l => l.mineAsSeller && l.seller === u.name)) u.sample = true; });
  s.lots.forEach(l => { delete l.mineAsSeller; l.bids.forEach(b => { if (b.me) { delete b.me; b.by = 1; b.who = 'Bidder 01'; } }); });
  for (const k in s.edits) if (GOODS[k]) Object.assign(GOODS[k], s.edits[k]);
  return s;
}

// ---------- Shared rules ----------
const clean = t => String(t).replace(/[<>&"`]/g, '').replace(/\s+/g, ' ').trim();
const note = t => { S.log.unshift({ t, at: Date.now() }); S.log.length = Math.min(S.log.length, 200); };
const sellerUser = l => S.users.find(u => u.role === 'seller' && u.name === l.seller);
const bidderUser = b => S.users.find(u => b.by ? u.id === b.by : u.alias === b.who);
const blocked = u => u && u.status !== 'verified';
const bidName = b => bidderUser(b)?.name || b.who;
const STATUS = { review: 'To check', returned: 'Sent back', live: 'Live', paused: 'Paused', payment: 'Waiting for payment', paid: 'Paid, to inspect', inspected: 'On the way', delivered: 'Delivered, pay seller', settled: 'Complete', unsold: 'Not sold', refunded: 'Refunded', removed: 'Removed' };
const held = l => ['paid', 'inspected', 'delivered'].includes(l.status);
const dueAt = l => (l.closedAt || l.ends) + S.set.payHours * H;
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const needs = () => ({
  lots: S.lots.filter(l => l.status === 'review').length,
  sales: S.lots.filter(l => ['paid', 'delivered'].includes(l.status) || l.issue || (l.status === 'payment' && dueAt(l) < Date.now())).length,
  users: S.users.filter(u => u.status === 'pending').length,
  messages: S.messages.filter(m => !m.done).length,
});

// ---------- Layout ----------
const SECTIONS = [['', 'Overview'], ['lots', 'Lots'], ['bids', 'Bids'], ['sales', 'Sales'], ['payments', 'Payments'], ['delivery', 'Delivery'], ['users', 'Buyers and sellers'], ['products', 'Products'], ['messages', 'Messages'], ['settings', 'Settings'], ['activity', 'Activity']];
const AF = { lots: 'all', lotQ: '', bidQ: '', role: 'all', userQ: '', group: 'agro-0', prodQ: '' };
const pill = s => `<span class="pill ${s}">${STATUS[s] || s}</span>`;
const act = (a, id, text, cls = 'quiet') => `<button class="btn small ${cls}" data-act="${a}" data-id="${id}">${text}</button>`;
const td = (label, html, cls = '') => `<td data-l="${label}" class="${cls}">${html}</td>`;
const table = (heads, rows, empty) => rows.length ? `<table class="stack"><thead><tr>${heads.map(h => `<th class="${h[0] === '>' ? 'r' : ''}">${h.replace('>', '')}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>` : `<p class="none">${empty}</p>`;
const seg = (key, opts) => `<div class="seg" role="group">${opts.map(([v, t, n]) => `<button data-act="af" data-k="${key}" data-v="${v}" aria-pressed="${AF[key] === v}">${t}${n ? ` <b>${n}</b>` : ''}</button>`).join('')}</div>`;
const search = (key, label) => `<div class="look"><label for="${key}">${label}</label><input type="search" id="${key}" data-af="${key}" value="${esc(AF[key])}" autocomplete="off"></div>`;
const lotCell = l => `<a href="#lot-${l.id}">${esc(good(l).name)}</a><small>Lot ${l.id}, ${qty(l)}, ${l.state}</small>`;

function admin(r) {
  const at = r.slice(6), n = needs(), view = { '': overview, lots: aLots, bids: aBids, sales: aSales, payments: aPayments, delivery: aDelivery, users: aUsers, products: aProducts, messages: aMessages, settings: aSettings, activity: aActivity }[at] || overview;
  return `<div class="console"><aside><nav aria-label="Admin">${SECTIONS.map(([k, t]) => `<a href="#admin${k && '-' + k}" ${at === k ? 'aria-current="page"' : ''}>${t}${n[k] ? `<b>${n[k]}</b>` : ''}</a>`).join('')}</nav><p>Prototype login. It keeps this browser's demo tidy, but it is not real security yet.</p></aside><div class="desk">${view()}</div></div>`;
}

// ---------- Overview ----------
function overview() {
  const n = needs(), done = S.lots.filter(l => l.status === 'settled'), run = S.lots.filter(l => STAGE[l.status] && l.status !== 'settled'), inEscrow = run.filter(held), liveLots = live();
  const jobs = [[n.lots, 'lot', 'to check before bidding opens', 'lots'], [S.lots.filter(l => l.status === 'paid').length, 'sale', 'paid and waiting for inspection', 'sales'], [S.lots.filter(l => l.status === 'delivered' && !l.issue).length, 'seller', 'to pay for delivered goods', 'sales'], [S.lots.filter(l => l.issue).length, 'problem', 'reported by a buyer', 'sales'], [S.lots.filter(l => l.status === 'payment' && dueAt(l) < Date.now()).length, 'buyer', 'late with payment', 'sales'], [n.users, 'new account', 'to verify', 'users'], [n.messages, 'message', 'to answer', 'messages']].filter(j => j[0]);
  const by = {}; liveLots.forEach(l => by[l.kind] = (by[l.kind] || 0) + total(l)); const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 7), max = top[0]?.[1] || 1;
  return `<h1>Overview</h1>
  <dl class="figs"><div><dt>Commission earned</dt><dd>${short(sum(done, fee))}</dd></div><div><dt>Held in escrow</dt><dd>${short(sum(inEscrow, total))}</dd></div><div><dt>Live auctions</dt><dd>${liveLots.length}</dd></div><div><dt>Value of live bids</dt><dd>${short(sum(liveLots.filter(l => l.bids.length), total))}</dd></div></dl>
  <h2>Needs your attention</h2>${jobs.length ? `<ul class="jobs">${jobs.map(([c, w, t, k]) => `<li><b>${c}</b><span>${w}${c > 1 ? 's' : ''} ${t}</span><a class="btn dark small" href="#admin-${k}">Open</a></li>`).join('')}</ul>` : '<p class="none">Nothing is waiting for you.</p>'}
  <div class="two"><section><h2>Live value by product</h2><ul class="hbars">${top.map(([k, v]) => `<li><span>${esc(GOODS[k].name)}</span><i style="width:${Math.max(2, v / max * 100)}%"></i><b>${short(v)}</b></li>`).join('') || '<li>No live auctions.</li>'}</ul></section>
  <section><h2>Latest activity</h2>${feed(7)}<a class="go" href="#admin-activity">See all activity</a></section></div>`;
}
const feed = n => S.log.length ? `<ul class="feed">${S.log.slice(0, n).map(e => `<li><span>${esc(e.t)}</span><small>${ago(e.at)}</small></li>`).join('')}</ul>` : '<p class="none">Bids, listings, payments and your own decisions are recorded here as they happen.</p>';
const aActivity = () => `<h1>Activity</h1><p class="sub">Everything buyers, sellers and admins do, newest first.</p>${feed(200)}`;

// ---------- Lots ----------
function aLots() {
  const groups = { all: () => true, review: l => ['review', 'returned'].includes(l.status), live: l => ['live', 'paused'].includes(l.status), sold: l => STAGE[l.status], closed: l => ['unsold', 'refunded', 'removed'].includes(l.status) }, q = AF.lotQ.toLowerCase();
  const ls = S.lots.filter(groups[AF.lots]).filter(l => `${l.id} ${good(l).name} ${l.seller} ${l.state}`.toLowerCase().includes(q)).sort((a, b) => (b.status === 'review') - (a.status === 'review') || b.id - a.id);
  const acts = l => {
    const miss = papersFor(l.kind).filter(p => !(l.papers || []).includes(p));
    return { review: act('approve', l.id, 'Approve', miss.length ? 'quiet" disabled title="Papers are missing' : '') + act('return', l.id, 'Send back'), returned: act('papers', l.id, 'Papers received'), live: act('pauseLot', l.id, 'Pause') + act('extend', l.id, 'Add a day') + act('endLot', l.id, 'Close now'), paused: act('resume', l.id, 'Resume', 'dark'), unsold: act('relist', l.id, 'List again', 'dark'), refunded: act('relist', l.id, 'List again', 'dark'), removed: act('relist', l.id, 'List again') }[l.status] || `<a class="btn quiet small" href="#admin-sales">See sale</a>`;
  };
  return `<div class="top-row"><h1>Lots</h1><button class="btn" data-act="newLot">Add a lot</button></div>
  <div class="tools">${seg('lots', [['all', 'All'], ['review', 'To check', needs().lots], ['live', 'Live'], ['sold', 'Sold'], ['closed', 'Closed']])}${search('lotQ', 'Find by product, seller, state or lot number')}</div>
  ${table(['Lot', 'Seller', 'Status', '>Price', 'Actions'], ls.map(l => { const miss = papersFor(l.kind).filter(p => !(l.papers || papersFor(l.kind)).includes(p)); return `<tr>${td('Lot', lotCell(l))}${td('Seller', esc(l.seller))}${td('Status', pill(l.status) + (l.status === 'live' ? `<small>${clock(l)} left</small>` : '') + (['review', 'returned'].includes(l.status) && miss.length ? `<small class="no">Missing: ${miss.join(', ').toLowerCase()}</small>` : '') + (l.reason ? `<small>${esc(l.reason)}</small>` : ''))}${td('Price', `<b>${naira(price(l))}</b><small>per ${good(l).unit}, minimum ${naira(l.reserve)}</small><small>${count(l)}</small>`, 'r')}${td('Actions', `<div class="acts2">${acts(l)}${!STAGE[l.status] && l.status !== 'removed' ? act('editLot', l.id, 'Edit') + act('removeLot', l.id, 'Remove', 'quiet red') : ''}</div>`)}</tr>`; }), 'No lots match.')}`;
}

// ---------- Bids ----------
function aBids() {
  const q = AF.bidQ.toLowerCase(), all = S.lots.flatMap(l => l.bids.map((b, i) => ({ l, b, i, lead: i === l.bids.length - 1 }))).filter(({ l, b }) => `${l.id} ${good(l).name} ${bidName(b)} ${b.who}`.toLowerCase().includes(q)).sort((a, b) => b.b.at - a.b.at);
  const leading = S.lots.filter(l => ['live', 'paused'].includes(l.status) && l.bids.length);
  return `<h1>Bids</h1><p class="sub">${all.length} bids. Deposits held on leading bids: <b>${short(sum(leading, total) * S.set.deposit / 100)}</b></p>
  <div class="tools">${search('bidQ', 'Find by bidder, product or lot number')}</div>
  ${table(['Bidder', 'Lot', '>Bid', '>Whole lot', 'When', 'Standing', ''], all.slice(0, 80).map(({ l, b, i, lead }) => `<tr>${td('Bidder', `${esc(bidName(b))}<small>Shown to others as ${b.who}</small>`)}${td('Lot', lotCell(l))}${td('Bid', `<b>${naira(b.amt)}</b><small>per ${good(l).unit}</small>`, 'r')}${td('Whole lot', short(b.amt * l.qty), 'r')}${td('When', ago(b.at))}${td('Standing', ['live', 'paused'].includes(l.status) ? lead ? `<span class="ok">Leading</span>${b.amt < l.reserve ? '<small>Below minimum</small>' : ''}` : 'Outbid' : lead && STAGE[l.status] ? '<span class="ok">Won</span>' : 'Closed')}${td('', ['live', 'paused'].includes(l.status) ? `<button class="btn quiet red small" data-act="voidBid" data-id="${l.id}" data-i="${i}" data-at="${b.at}">Cancel bid</button>` : '')}</tr>`), 'No bids match.')}`;
}

// ---------- Sales ----------
function aSales() {
  const run = S.lots.filter(l => STAGE[l.status] && l.status !== 'settled').sort((a, b) => !!b.issue - !!a.issue || STAGE[b.status] - STAGE[a.status]), done = S.lots.filter(l => l.status === 'settled');
  const step = l => l.issue ? act('settleIssue', l.id, 'Settle problem', '') : ({ payment: go(l, 'paid', 'Mark as paid') + act('nextBidder', l.id, 'Offer to next bidder'), paid: go(l, 'inspected', 'Pass inspection') + act('fail', l.id, 'Fail and refund', 'quiet red'), inspected: go(l, 'delivered', 'Mark as delivered') + act('refund', l.id, 'Cancel and refund', 'quiet red'), delivered: go(l, 'settled', `Pay seller ${short(total(l) - fee(l))}`) + act('refund', l.id, 'Refund buyer', 'quiet red') }[l.status]);
  const say = l => `${esc(bidName(top_(l)))} is buying from ${esc(l.seller)}. ${naira(total(l))}, of which ${naira(fee(l))} is commission.${l.ship ? ` ${SHIP[l.ship.mode].name}.` : ''}${l.status === 'payment' ? (dueAt(l) < Date.now() ? ' <span class="no">Payment is late.</span>' : ` Payment due in ${left(dueAt(l) - Date.now())}.`) : ''}${l.issue ? `</p><p class="note tight" style="margin-top:10px">Buyer reported: ${esc(l.issue)}` : ''}`;
  return `<h1>Sales</h1><p class="sub">Move each sale from winning bid to seller payout. You can also act for a buyer or seller who cannot do it online.</p>
  <h2>In progress</h2>${run.map(l => order(l, say(l), `<div class="acts2">${step(l)}</div>`)).join('') || '<p class="none">No sales in progress.</p>'}
  <h2>Completed</h2>${table(['Lot', 'Buyer', 'Seller', '>Sale', '>Commission'], done.map(l => `<tr>${td('Lot', lotCell(l))}${td('Buyer', esc(bidName(top_(l))))}${td('Seller', esc(l.seller))}${td('Sale', short(total(l)), 'r')}${td('Commission', naira(fee(l)), 'r')}</tr>`), 'No completed sales yet.')}`;
}

// ---------- Payments ----------
function aPayments() {
  const ls = S.lots.filter(l => STAGE[l.status] || l.status === 'refunded').sort((a, b) => b.id - a.id), by = s => ls.filter(l => s.includes(l.status)), leading = S.lots.filter(l => ['live', 'paused'].includes(l.status) && l.bids.length);
  const where = { payment: 'Buyer to pay', paid: 'In escrow', inspected: 'In escrow', delivered: 'Ready to pay out', settled: 'Paid to seller', refunded: 'Returned to buyer' };
  return `<h1>Payments</h1><p class="sub">Where every naira is. No real money moves in this prototype.</p>
  <dl class="figs"><div><dt>Bid deposits held</dt><dd>${short(sum(leading, total) * S.set.deposit / 100)}</dd></div><div><dt>In escrow</dt><dd>${short(sum(ls.filter(held), total))}</dd></div><div><dt>Paid to sellers</dt><dd>${short(sum(by(['settled']), l => total(l) - fee(l)))}</dd></div><div><dt>Commission earned</dt><dd>${short(sum(by(['settled']), fee))}</dd></div></dl>
  <h2>All payments</h2>${table(['Lot', 'Buyer', '>Goods', '>Delivery', '>Commission', '>Seller gets', 'Money is'], ls.map(l => `<tr>${td('Lot', lotCell(l))}${td('Buyer', esc(bidName(top_(l))))}${td('Goods', short(total(l)), 'r')}${td('Delivery', l.ship ? naira(shipCost(l)) : 'Not chosen', 'r')}${td('Commission', l.status === 'refunded' ? '₦0' : naira(fee(l)), 'r')}${td('Seller gets', l.status === 'refunded' ? '₦0' : short(total(l) - fee(l)), 'r')}${td('Money is', where[l.status])}</tr>`), 'No payments yet.')}`;
}

// ---------- Delivery ----------
function aDelivery() {
  const trips = S.lots.filter(l => ['payment', 'paid', 'inspected', 'delivered'].includes(l.status));
  return `<h1>Delivery</h1><h2>Deliveries to arrange</h2>${table(['Lot', 'Option', 'To', '>Cost', 'Truck or driver', 'Status'], trips.map(l => { const s = shipOf(l); return `<tr>${td('Lot', lotCell(l))}${td('Option', `<select aria-label="Delivery option for lot ${l.id}" id="am${l.id}" data-ship="mode" data-id="${l.id}">${shipModes(l).map(([k, m]) => `<option value="${k}" ${s.mode === k ? 'selected' : ''}>${m.name}</option>`).join('')}</select>`)}${td('To', ['shared', 'full', 'courier'].includes(s.mode) ? `<select aria-label="Destination for lot ${l.id}" id="at${l.id}" data-ship="to" data-id="${l.id}">${stateList(s.to)}</select>` : s.mode === 'port' ? (portFor(l.state) === 'Lagos' ? 'Apapa port' : 'Onne port') : 'Buyer collects')}${td('Cost', shipCost(l) ? naira(shipCost(l)) : 'Free', 'r')}${td('Truck or driver', `<input aria-label="Truck or driver for lot ${l.id}" id="dr${l.id}" data-driver="${l.id}" maxlength="40" value="${esc(l.driver || '')}">`)}${td('Status', pill(l.status))}</tr>`; }), 'Nothing to deliver right now.')}
  <h2>Delivery services on offer</h2><p class="sub">Switch a service off and buyers stop seeing it straight away.</p><ul class="toggles">${Object.entries(SHIP).map(([k, m]) => `<li><span><b>${m.name}</b><small>${m.text}</small></span>${flip('ship', k, m.name)}</li>`).join('')}</ul>
  <h2>Rates</h2><form id="ratesForm" class="g3 even" novalidate>${[['truckBase', 'Full truck, fixed charge (₦)'], ['truckKm', 'Full truck, per km (₦)'], ['sharedKm', 'Shared truck, per tonne per km (₦)'], ['port', 'Port handling, per tonne (₦)'], ['courier', 'Insured courier (₦)']].map(([k, t]) => `<div><label for="s-${k}">${t}</label><input id="s-${k}" data-set="${k}" inputmode="numeric" value="${S.set[k].toLocaleString('en-NG')}"></div>`).join('')}<div class="full"><button class="btn dark">Save rates</button></div></form>`;
}
const flip = (type, k, name) => `<button class="flip" role="switch" aria-checked="${!S.off[type][k]}" aria-label="${esc(name)}" data-act="flip" data-type="${type}" data-k="${esc(k)}"><i></i><span>${S.off[type][k] ? 'Off' : 'On'}</span></button>`;

// ---------- Buyers and sellers ----------
function aUsers() {
  const q = AF.userQ.toLowerCase(), us = S.users.filter(u => (AF.role === 'all' || u.role === AF.role || u.status === AF.role) && `${u.name} ${u.state} ${u.alias || ''}`.toLowerCase().includes(q)).sort((a, b) => (b.status === 'pending') - (a.status === 'pending') || a.name.localeCompare(b.name));
  const deals = u => { if (u.role === 'seller') { const m = S.lots.filter(l => l.seller === u.name && l.status !== 'removed'), s = m.filter(l => STAGE[l.status]); return `${m.length} lot${m.length === 1 ? '' : 's'}<small>${s.length} sold, ${short(sum(s, total))}</small>`; } const bids = S.lots.flatMap(l => l.bids.filter(b => bidderUser(b) === u)).length, w = S.lots.filter(l => STAGE[l.status] && bidderUser(top_(l)) === u); return `${bids} bid${bids === 1 ? '' : 's'}<small>${w.length} won, ${short(sum(w, total))}</small>`; };
  const name = { verified: '<span class="ok">Verified</span>', pending: '<span class="pill review">To verify</span>', suspended: '<span class="no">Suspended</span>' };
  return `<div class="top-row"><h1>Buyers and sellers</h1><button class="btn" data-act="newUser">Add an account</button></div>
  <div class="tools">${seg('role', [['all', 'All'], ['buyer', 'Buyers'], ['seller', 'Sellers'], ['pending', 'To verify', needs().users], ['suspended', 'Suspended']])}${search('userQ', 'Find by name or state')}</div>
  ${table(['Name', 'Type', 'State', 'Business', 'Status', 'Actions'], us.map(u => `<tr>${td('Name', `<b>${esc(u.name)}</b><small>${u.reach ? esc(u.reach) : u.sample ? 'Sample account' : u.alias ? 'Shown to others as ' + u.alias : 'Joined ' + ago(u.at).toLowerCase()}</small>`)}${td('Type', u.role === 'buyer' ? 'Buyer' : 'Seller')}${td('State', u.state)}${td('Business', deals(u))}${td('Status', name[u.status])}${td('Actions', `<div class="acts2">${u.status === 'pending' ? act('verify', u.id, 'Verify', '') + act('dropUser', u.id, 'Decline', 'quiet red') : u.status === 'suspended' ? act('verify', u.id, 'Restore', 'dark') : act('suspend', u.id, 'Suspend', 'quiet red')}${act('editUser', u.id, 'Edit')}${u.reach ? act('newPass', u.id, 'New password') : ''}</div>`)}</tr>`), 'No accounts match.')}`;
}

// ---------- Products ----------
function aProducts() {
  const groups = Object.entries(CATALOGUE).flatMap(([m, gs]) => gs.map((g, i) => [`${m}-${i}`, g[0], g[2], m])); groups.push(['own', 'Added by users', Object.keys(S.custom), '']);
  const q = AF.prodQ.toLowerCase().trim(), ks = q ? Object.keys(GOODS).filter(k => (FIND[k] || '').includes(q) || GOODS[k].name.toLowerCase().includes(q)) : groups.find(g => g[0] === AF.group)[2];
  return `<div class="top-row"><h1>Products</h1><button class="btn" data-act="newProduct">Add a product</button></div><p class="sub">What sellers can list. Switch a product off and sellers can no longer pick it; lots already open carry on.</p>
  <div class="tools"><div class="look"><label for="pg">Category</label><select id="pg" data-af="group">${['agro', 'minerals', ''].map(m => `<optgroup label="${{ agro: 'Agro products', minerals: 'Earth minerals', '': 'Other' }[m]}">${groups.filter(g => g[3] === m).map(g => `<option value="${g[0]}" ${AF.group === g[0] ? 'selected' : ''}>${g[1]} (${g[2].length})</option>`).join('')}</optgroup>`).join('')}</select></div>${search('prodQ', 'Or search every product')}</div>
  ${table(['Product', 'Sold by', 'Export', '>Open lots', 'Sellers can list it'], ks.slice(0, 80).map(k => { const g = GOODS[k]; return `<tr>${td('Product', `<input aria-label="Name of ${esc(g.name)}" id="gn-${k}" data-good="${k}" data-p="name" maxlength="40" value="${esc(g.name)}">`)}${td('Sold by', `<select aria-label="Unit for ${esc(g.name)}" id="gu-${k}" data-good="${k}" data-p="unit">${Object.keys(UNITS).map(u => `<option ${u === g.unit ? 'selected' : ''}>${u}</option>`).join('')}</select>`)}${td('Export', `<select aria-label="Export rule for ${esc(g.name)}" id="ge-${k}" data-good="${k}" data-p="home"><option value="">Allowed</option><option value="1" ${g.home ? 'selected' : ''}>Nigeria only</option></select>`)}${td('Open lots', S.lots.filter(l => l.kind === k && l.status === 'live').length, 'r')}${td('Sellers can list it', flip('goods', k, g.name))}</tr>`; }), 'No products here yet.')}`;
}

// ---------- Messages ----------
const aMessages = () => `<h1>Messages</h1><p class="sub">Sent from the Contact page.</p>${S.messages.length ? `<ul class="mail">${S.messages.map((m, i) => `<li class="${m.done ? 'done' : ''}"><div><b>${esc(m.name)}</b> <span class="soft">${esc(m.topic)}, ${ago(m.at).toLowerCase()}</span><p>${esc(m.text)}</p><p class="soft">Reply to: ${esc(m.reach)}</p></div>${act('mail', i, m.done ? 'Reopen' : 'Mark as answered', m.done ? 'quiet' : 'dark')}</li>`).join('')}</ul>` : '<p class="none">No messages yet. When someone uses the Contact page, it lands here.</p>'}`;

// ---------- Settings ----------
const aSettings = () => `<h1>Settings</h1><form id="setForm" novalidate><h2>Money and bidding rules</h2><div class="g3 even">${[['rate', 'Commission on each sale (%)', S.rate], ['deposit', 'Bid deposit (%)', S.set.deposit], ['payHours', 'Hours a winner has to pay', S.set.payHours], ['lateMin', 'Minutes added by a late bid', S.set.lateMin]].map(([k, t, v]) => `<div><label for="s-${k}">${t}</label><input id="s-${k}" data-set="${k}" inputmode="decimal" value="${v}"><p class="err" data-se="${k}"></p></div>`).join('')}</div><p class="hint">A new commission rate applies to auctions that close from now on. Sales already made keep their old rate.</p>
  <h2>Contact details shown on the site</h2><div class="g2">${[['phone', 'Phone and WhatsApp'], ['email', 'Email'], ['office', 'Office address'], ['hours', 'Opening hours']].map(([k, t]) => `<div><label for="s-${k}">${t}</label><input id="s-${k}" data-set="${k}" maxlength="120" value="${esc(S.set[k])}"></div>`).join('')}</div><p class="hint">In this prototype, changes are saved in this browser only.</p><button class="btn" style="margin-top:22px">Save settings</button></form>`;
function saveSettings(form) {
  const lim = { rate: [0, 30], deposit: [0, 50], payHours: [1, 720], lateMin: [0, 60] }; let bad;
  const vals = [...form.querySelectorAll('[data-set]')].map(i => { const k = i.dataset.set, isText = ['phone', 'email', 'office', 'hours'].includes(k), v = isText ? clean(i.value) : num(i.value), e = lim[k] && (!/\d/.test(i.value) || v < lim[k][0] || v > lim[k][1]) ? `Enter a number from ${lim[k][0]} to ${lim[k][1]}.` : ''; const p = form.querySelector(`[data-se=${k}]`); if (p) p.textContent = e; if (e) bad ??= i; return [k, v]; });
  if (bad) return bad.focus();
  vals.forEach(([k, v]) => k === 'rate' ? S.rate = v : S.set[k] = v); note(form.id === 'ratesForm' ? 'Admin changed the delivery rates' : 'Admin changed the settings'); save(); show(true); toast('Saved.');
}

// ---------- Pop-up forms ----------
let onAnswer;
function ask({ title, text = '', body = '', button, danger }, done) {
  $('#dlg')?.remove(); const d = document.createElement('dialog'); d.id = 'dlg'; d.setAttribute('aria-labelledby', 'dlgT');
  d.innerHTML = `<form id="dlgForm" novalidate><h2 id="dlgT">${title}</h2>${text ? `<p>${text}</p>` : ''}${body}<p class="err" id="dlgErr" role="alert"></p><div class="acts"><button class="btn ${danger ? 'danger' : ''}">${button}</button><button type="button" class="btn quiet" data-act="shut">Cancel</button></div></form>`;
  document.body.append(d); onAnswer = done; d.addEventListener('close', () => d.remove()); d.showModal();
}
async function answer() { const v = {}; document.querySelectorAll('#dlgForm [name]').forEach(i => v[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim()); const e = await onAnswer(v); if (e) return $('#dlgErr').textContent = e; $('#dlg')?.close(); save(); show(true); }
const box = (name, label, value = '', extra = '') => `<div><label for="d-${name}">${label}</label><input id="d-${name}" name="${name}" value="${esc(value)}" autocomplete="off" ${extra}></div>`;
const why = (label = 'Reason, shown to the seller') => `<div style="margin-top:14px">${box('why', label, '', 'maxlength="120"')}</div>`;
const pickOf = (name, label, opts) => `<div><label for="d-${name}">${label}</label><select id="d-${name}" name="${name}">${opts}</select></div>`;
const nameOf = l => `lot ${l.id}, ${good(l).name.toLowerCase()}`;
function refund(l, t) { l.status = 'refunded'; l.reason = t; delete l.issue; note(`Admin refunded ${naira(total(l))} to ${bidName(top_(l))} for ${nameOf(l)}`); toast(`Lot ${l.id} refunded in full.`); }

const ADMIN_ACT = {
  af: b => { AF[b.dataset.k] = b.dataset.v; show(true); $(`[data-act=af][data-k=${b.dataset.k}][data-v=${b.dataset.v}]`)?.focus(); },
  shut: () => $('#dlg').close(),
  flip: b => { const { type, k } = b.dataset, o = S.off[type]; o[k] ? delete o[k] : o[k] = true; const n = type === 'ship' ? SHIP[k].name : GOODS[k].name; note(`Admin switched ${n} ${o[k] ? 'off' : 'on'}`); save(); show(true); [...document.querySelectorAll('.flip')].find(x => x.dataset.k === k)?.focus({ preventScroll: true }); },
  approve: (b, l) => { l.status = 'live'; l.ends = Date.now() + l.hours * H; delete l.reason; note(`Admin approved ${nameOf(l)}`); save(); show(true); toast(`Lot ${l.id} is open for bids.`); },
  return: (b, l) => ask({ title: `Send lot ${l.id} back?`, text: 'The seller sees your reason in My lots.', body: why(), button: 'Send back' }, v => { if (!v.why) return 'Write what the seller needs to fix.'; l.status = 'returned'; l.reason = v.why; note(`Admin sent back ${nameOf(l)}: ${v.why}`); }),
  papers: (b, l) => { l.papers = [...papersFor(l.kind)]; l.status = 'review'; delete l.reason; note(`Papers received for ${nameOf(l)}`); save(); show(true); toast(`Papers recorded. Lot ${l.id} can now be approved.`); },
  pauseLot: (b, l) => { l.remain = Math.max(60e3, l.ends - Date.now()); l.status = 'paused'; note(`Admin paused bidding on ${nameOf(l)}`); save(); show(true); toast(`Bidding on lot ${l.id} is paused.`); },
  resume: (b, l) => { if (blocked(sellerUser(l))) return toast('Restore the seller first.'); l.status = 'live'; l.ends = Date.now() + (l.remain || 24 * H); note(`Admin resumed bidding on ${nameOf(l)}`); save(); show(true); toast(`Lot ${l.id} is open again.`); },
  extend: (b, l) => { l.ends += 24 * H; note(`Admin added a day to ${nameOf(l)}`); save(); show(true); toast(`Lot ${l.id} now closes a day later.`); },
  endLot: (b, l) => ask({ title: `Close lot ${l.id} now?`, text: top_(l) ? `${esc(bidName(top_(l)))} leads at ${naira(price(l))} per ${good(l).unit}. ${price(l) >= l.reserve ? 'They will win the lot.' : 'That is below the minimum, so it will not sell.'}` : 'It has no bids, so it will not sell.', button: 'Close auction' }, () => { l.byAdmin = true; close(l); }),
  relist: (b, l) => { l.status = 'review'; l.bids = []; l.hours ||= 72; delete l.ship; delete l.reason; delete l.rate; delete l.issue; l.papers ||= [...papersFor(l.kind)]; note(`Admin listed ${nameOf(l)} again`); save(); show(true); toast(`Lot ${l.id} is back in To check.`); },
  removeLot: (b, l) => ask({ title: `Remove lot ${l.id}?`, text: `${esc(good(l).name)} from ${esc(l.seller)} leaves the market and any deposit is returned. You can list it again later.`, body: why(), button: 'Remove lot', danger: true }, v => { if (!v.why) return 'Write a reason.'; l.status = 'removed'; l.reason = v.why; note(`Admin removed ${nameOf(l)}: ${v.why}`); }),
  editLot: (b, l) => ask({ title: `Edit lot ${l.id}`, text: l.bids.length ? 'It already has bids, so the starting price is fixed and the minimum can only go down.' : '', body: `<div class="g2">${l.bids.length ? '' : box('qty', `Quantity (${good(l).unit})`, l.qty, 'inputmode="decimal"') + box('start', `Starting price per ${good(l).unit} (₦)`, l.start.toLocaleString('en-NG'), 'inputmode="numeric"')}${box('reserve', `Minimum price per ${good(l).unit} (₦)`, l.reserve.toLocaleString('en-NG'), 'inputmode="numeric"')}${pickOf('state', 'State', stateList(l.state))}</div>`, button: 'Save changes' }, v => { const r = num(v.reserve), s = l.bids.length ? l.start : num(v.start), q = l.bids.length ? l.qty : num(v.qty); if (!q || !s) return 'Enter a quantity and a starting price.'; if (r < s) return 'The minimum must be at or above the starting price.'; if (l.bids.length && r > l.reserve) return 'The minimum cannot go up once there are bids.'; Object.assign(l, { reserve: r, start: s, qty: q, state: v.state }); note(`Admin edited ${nameOf(l)}`); }),
  newLot: () => ask({ title: 'Add a lot for a seller', body: `<div class="g2">${pickOf('seller', 'Seller', S.users.filter(u => u.role === 'seller' && u.status === 'verified').map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join(''))}<div><label for="d-prod">Product</label><input id="d-prod" name="prod" list="goodsList" autocomplete="off"><datalist id="goodsList">${Object.entries(GOODS).filter(([k]) => !S.off.goods[k]).map(([, g]) => `<option value="${esc(g.name)}">`).join('')}</datalist></div>${box('qty', 'Quantity', '', 'inputmode="decimal"')}${pickOf('unit', 'Sold by', '<option value="">Usual unit</option>' + Object.keys(UNITS).map(u => `<option>${u}</option>`).join(''))}${box('start', 'Starting price per unit (₦)', '', 'inputmode="numeric"')}${box('reserve', 'Minimum price per unit (₦)', '', 'inputmode="numeric"')}${pickOf('days', 'Open for', [1, 3, 5, 7].map(n => `<option value="${n}" ${n === 3 ? 'selected' : ''}>${n} day${n > 1 ? 's' : ''}</option>`).join(''))}</div><label class="chk"><input type="checkbox" name="papers" id="d-papers">I have checked the goods and all their papers</label>`, button: 'Add lot' }, v => {
    const k = Object.keys(GOODS).find(x => GOODS[x].name.toLowerCase() === v.prod.toLowerCase()), u = S.users.find(x => x.id === +v.seller), s = num(v.start), r = num(v.reserve);
    if (!u) return 'Choose a verified seller.'; if (!k) return 'Choose a product from the list.'; if (!num(v.qty)) return 'Enter the quantity.'; if (!s) return 'Enter a starting price.'; if (r < s) return 'The minimum must be at or above the starting price.';
    const l = { id: S.next++, kind: k, unit: v.unit || undefined, qty: num(v.qty), state: u.state, seller: u.name, start: s, reserve: r, hours: v.days * 24, ends: Date.now() + v.days * 24 * H, specs: {}, bids: [], status: v.papers ? 'live' : 'review', papers: v.papers ? [...papersFor(k)] : [] };
    S.lots.push(l); AF.lots = 'all'; note(`Admin added ${nameOf(l)} for ${u.name}`); toast(v.papers ? `Lot ${l.id} is open for bids.` : `Lot ${l.id} is waiting in To check.`);
  }),
  voidBid: (b, l) => { const x = l.bids.find(y => y.at === +b.dataset.at); if (!x) return; ask({ title: 'Cancel this bid?', text: `${esc(bidName(x))} bid ${naira(x.amt)} per ${good(l).unit} on lot ${l.id}. Their deposit is returned and the next highest bid stands.`, body: why('Reason, kept in the activity record'), button: 'Cancel bid', danger: true }, v => { if (!v.why) return 'Write a reason.'; l.bids = l.bids.filter(y => y !== x); note(`Admin cancelled ${bidName(x)}'s bid on ${nameOf(l)}: ${v.why}`); }); },
  nextBidder: (b, l) => { const first = top_(l), rest = l.bids.filter(x => bidderUser(x) !== bidderUser(first)), n = rest[rest.length - 1], ok = n && n.amt >= l.reserve; ask({ title: 'Offer to the next bidder?', text: ok ? `${esc(bidName(first))} loses the lot. ${esc(bidName(n))} can buy it at ${naira(n.amt)} per ${good(l).unit}.` : `No other bid reached the minimum of ${naira(l.reserve)}, so lot ${l.id} will be marked as not sold.`, button: ok ? 'Offer lot' : 'Mark as not sold' }, () => { l.bids = rest; l.closedAt = Date.now(); delete l.ship; if (!ok) l.status = 'unsold'; note(ok ? `Admin offered ${nameOf(l)} to ${bidName(n)}` : `Admin marked ${nameOf(l)} as not sold`); }); },
  fail: (b, l) => ask({ title: 'Fail the inspection?', text: `${naira(total(l))} goes back to ${esc(bidName(top_(l)))}.`, body: why('What was wrong with the goods?'), button: 'Fail and refund', danger: true }, v => { if (!v.why) return 'Write what was wrong.'; refund(l, 'Failed inspection: ' + v.why); }),
  refund: (b, l) => ask({ title: 'Refund the buyer?', text: `${naira(total(l))} goes back to ${esc(bidName(top_(l)))} and the sale is cancelled.`, body: why('Reason, shown to both sides'), button: 'Refund buyer', danger: true }, v => { if (!v.why) return 'Write a reason.'; refund(l, v.why); }),
  settleIssue: (b, l) => ask({ title: `Settle the problem on lot ${l.id}`, text: `Buyer reported: ${esc(l.issue)}`, body: pickOf('end', 'Your decision', '<option value="ok">The goods are fine, continue the sale</option><option value="back">Refund the buyer in full</option>') + why('Reason, shown to both sides'), button: 'Save decision' }, v => { if (!v.why) return 'Write a reason for both sides.'; if (v.end === 'back') return void refund(l, v.why); delete l.issue; l.reason = v.why; if (l.status === 'inspected') l.status = 'delivered'; note(`Admin settled the problem on ${nameOf(l)} in the seller's favour`); }),
  verify: b => { const u = S.users.find(x => x.id === +b.dataset.id); u.status = 'verified'; note(`Admin verified ${u.name}`); save(); show(true); toast(`${u.name} can now ${u.role === 'buyer' ? 'bid' : 'sell'}.`); },
  dropUser: b => { const u = S.users.find(x => x.id === +b.dataset.id); ask({ title: `Decline ${esc(u.name)}?`, text: 'Their application is removed. They can apply again.', button: 'Decline', danger: true }, () => { S.users = S.users.filter(x => x !== u); note(`Admin declined ${u.name}`); }); },
  suspend: b => { const u = S.users.find(x => x.id === +b.dataset.id), open = S.lots.filter(l => l.status === 'live' && l.seller === u.name); ask({ title: `Suspend ${esc(u.name)}?`, text: u.role === 'seller' ? `They cannot list goods, and their ${open.length} live lot${open.length === 1 ? '' : 's'} will be paused.` : 'They cannot place new bids. Bids they have already made stay until you cancel them.', body: why('Reason, kept in the activity record'), button: 'Suspend', danger: true }, v => { if (!v.why) return 'Write a reason.'; u.status = 'suspended'; if (u.role === 'seller') open.forEach(l => { l.remain = l.ends - Date.now(); l.status = 'paused'; }); note(`Admin suspended ${u.name}: ${v.why}`); }); },
  editUser: b => { const u = S.users.find(x => x.id === +b.dataset.id); ask({ title: 'Edit account', body: `<div class="g2">${box('name', 'Name', u.name, 'maxlength="50"')}${pickOf('state', 'State', stateList(u.state))}</div>`, button: 'Save changes' }, v => { const n = clean(v.name); if (n.length < 2) return 'Enter a name.'; if (S.users.some(x => x !== u && x.name.toLowerCase() === n.toLowerCase())) return 'Another account has that name.'; if (u.role === 'seller') S.lots.forEach(l => { if (l.seller === u.name) l.seller = n; }); note(`Admin edited ${u.name}`); u.name = n; u.state = v.state; }); },
  newUser: () => ask({ title: 'Add an account', body: `<div class="g2">${box('name', 'Business or full name', '', 'maxlength="50"')}${pickOf('role', 'Type', '<option value="seller">Seller</option><option value="buyer">Buyer</option>')}${box('reach', 'Phone number or email')}${pickOf('state', 'State', stateList('Lagos'))}${box('pw', 'First password, to give them', '', 'maxlength="60"')}</div><label class="chk"><input type="checkbox" name="ok" id="d-ok">I have checked their ID and company papers</label>`, button: 'Add account' }, async v => { if (clean(v.name).length < 2) return 'Enter a name.'; if (!goodReach(v.reach)) return 'Enter an 11-digit phone number or an email address.'; if (S.users.some(u => u.role === v.role && u.reach && reachKey(u.reach) === reachKey(v.reach))) return `There is already a ${v.role} with that phone number or email.`; if (v.pw.length < 8) return 'Use at least 8 characters for the password.'; const e = addUser(v, v.ok ? 'verified' : 'pending', await makeKey(v.pw)); if (!e) { AF.role = 'all'; note(`Admin added ${clean(v.name)}`); toast(`${clean(v.name)} can now log in.`); } return e; }),
  newPass: b => { const u = S.users.find(x => x.id === +b.dataset.id); ask({ title: `New password for ${esc(u.name)}`, text: 'Give it to them yourself. They can change it under My account.', body: `<div style="margin-top:14px">${box('pw', 'New password', '', 'maxlength="60"')}</div>`, button: 'Set password' }, async v => { if (v.pw.length < 8) return 'Use at least 8 characters.'; u.key = await makeKey(v.pw); note(`Admin set a new password for ${u.name}`); toast(`New password set for ${u.name}.`); }); },
  newProduct: () => ask({ title: 'Add a product', body: `<div class="g2">${box('name', 'Product name', '', 'maxlength="40"')}${pickOf('type', 'Kind', '<option value="agro">Agro product</option><option value="ore">Mineral or ore</option><option value="gem">Rough gemstone</option>')}</div>`, button: 'Add product' }, v => { const n = clean(v.name); if (n.length < 2) return 'Enter a product name.'; if (Object.values(GOODS).some(g => g.name.toLowerCase() === n.toLowerCase())) return 'That product is already on the list.'; makeGood(n, v.type); AF.group = 'own'; AF.prodQ = ''; note(`Admin added the product ${n}`); toast(`Sellers can now list ${n}.`); }),
  mail: b => { const m = S.messages[+b.dataset.id]; m.done = !m.done; save(); show(true); },
  report: (b, l) => ask({ title: 'Report a problem', text: 'The money stays in escrow until admin decides.', body: why('What is wrong with the goods or delivery?'), button: 'Send report' }, v => { if (!v.why) return 'Describe the problem.'; l.issue = v.why; note(`${bidName(top_(l))} reported a problem on ${nameOf(l)}`); toast('Reported. Admin will look into it.'); }),
};
function addUser(v, status, key) {
  const name = clean(v.name); if (name.length < 2) return 'Enter a name.';
  if (S.users.some(u => u.name.toLowerCase() === name.toLowerCase())) return 'There is already an account with that name.';
  const id = S.next++; S.users.push({ id, name, reach: (v.reach || '').trim(), key, role: v.role, state: v.state, status, at: Date.now(), alias: v.role === 'buyer' ? 'Bidder ' + id : undefined });
}

// Fields in the console that save as soon as they change.
function adminChange(t) {
  if (t.dataset.af === 'group') { AF.group = t.value; AF.prodQ = ''; show(true); $('#pg').focus(); }
  if (t.dataset.driver) { const l = byId(t.dataset.driver); l.driver = clean(t.value); note(`Admin set the truck or driver for ${nameOf(l)}`); save(); toast('Saved.'); }
  if (t.dataset.good) {
    const k = t.dataset.good, p = t.dataset.p, v = p === 'name' ? clean(t.value) : p === 'home' ? !!t.value : t.value;
    if (p === 'name' && (v.length < 2 || Object.keys(GOODS).some(x => x !== k && GOODS[x].name.toLowerCase() === v.toLowerCase()))) { t.value = GOODS[k].name; return toast('That name is empty or already used.'); }
    if (p === 'unit') S.lots.forEach(l => { if (l.kind === k && !l.unit) l.unit = GOODS[k].unit; });   // open lots keep the unit they were listed with
    note(`Admin changed ${GOODS[k].name}`); (S.edits[k] ||= {})[p] = v; GOODS[k][p] = v; if (S.custom[k]) S.custom[k][p] = v; if (p === 'name') FIND[k] = (FIND[k] || '') + ' ' + v.toLowerCase(); save(); toast('Saved.');
  }
}
function adminType(t) { const p = t.selectionStart; AF[t.dataset.af] = t.value; show(true); const n = $('#' + t.id); n.focus({ preventScroll: true }); n.setSelectionRange(p, p); }
