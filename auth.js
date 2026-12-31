// Register and log in, for buyers, sellers and admin.
//
// IMPORTANT: this is a working model of the screens, not real security. Accounts live only in the
// visitor's own browser, so anyone using that browser can read or change them. Before launch, replace
// makeKey, checkKey and the S.auth object with a server that keeps the accounts.

const ROLES = {
  buyer: { name: 'buyer', home: 'buying', photo: 'img/md/market.webp', login: 'Log in to bid, pay and follow your deliveries.', register: 'Register to bid on Nigerian crops and raw minerals.' },
  seller: { name: 'seller', home: 'selling', photo: 'img/md/farmers.webp', login: 'Log in to list your goods and follow your sales.', register: 'Register to sell your harvest or minerals to verified buyers.' },
};
let after = '';   // the page someone wanted before they were asked to log in

const signedIn = role => { const u = S.users.find(x => x.id === S.auth[role]); return u && u.role === role ? u : null; };
const isMe = b => !!(b?.by && b.by === signedIn('buyer')?.id), isMine = l => signedIn('seller')?.name === l.seller;
const reachKey = t => { const v = t.trim().toLowerCase(); return v.includes('@') ? v : v.replace(/\D/g, '').replace(/^234/, '0').replace(/^0+/, '0'); };
const goodReach = t => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t.trim()) || /^0\d{10}$/.test(reachKey(t)) && !t.includes('@');

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
async function derive(pw, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 150000, salt: new TextEncoder().encode(salt) }, k, 256));
}
async function makeKey(pw) { const salt = hex(crypto.getRandomValues(new Uint8Array(16))); return { salt, hash: await derive(pw, salt) }; }
const checkKey = async (pw, key) => !!key && await derive(pw, key.salt) === key.hash;

// ---------- Screens ----------
const pwField = (id, label, auto) => `<div class="pw"><label for="${id}">${label}</label><div><input id="${id}" type="password" autocomplete="${auto}"><button type="button" data-act="peek" data-for="${id}" aria-label="Show password">Show</button></div><p class="err" data-a="${id}"></p></div>`;
const txField = (id, label, auto, extra = '') => `<div><label for="${id}">${label}</label><input id="${id}" autocomplete="${auto}" ${extra}><p class="err" data-a="${id}"></p></div>`;
const caution = '<p class="hint">This is a prototype. Your account is saved only in this browser, so please do not use a password you use anywhere else.</p>';
const frame = (body, photo, side) => `<div class="gate"><div class="gate-form">${body}</div><div class="gate-pic ${photo ? '' : 'plain'}">${photo ? `<img src="${photo}" alt="">` : ''}<p>${side}</p></div></div>`;

const chooser = () => frame(`<h1>Log in or register</h1><p class="sub">Buyers and sellers have separate accounts. Which are you?</p>
  ${Object.keys(ROLES).map(r => `<section class="who"><h2>${r === 'buyer' ? 'I want to buy' : 'I want to sell'}</h2><div class="acts"><a class="btn" href="#${r}-login">Log in</a><a class="btn quiet" href="#${r}-register">Register</a></div></section>`).join('')}
  <p class="soft" style="margin-top:26px">Work for Earthy Lifeboat? <a href="#admin-login">Admin login</a></p>`, 'img/md/market.webp', 'One account to buy, one to sell. Admin checks both before they can trade.');

function gate(role, mode, reason) {
  const R = ROLES[role], reg = mode === 'register', other = role === 'buyer' ? 'seller' : 'buyer';
  return frame(`<h1>${reg ? 'Register' : 'Log in'} as a ${role}</h1><p class="sub">${reason || R[mode]}</p>
  <nav class="flip-tabs" aria-label="Log in or register"><a href="#${role}-login" ${reg ? '' : 'aria-current="page"'}>I have an account</a><a href="#${role}-register" ${reg ? 'aria-current="page"' : ''}>I am new</a></nav>
  <form id="authForm" data-role="${role}" data-mode="${mode}" novalidate>
    ${reg ? txField('au-name', 'Business or full name', 'organization', 'maxlength="50"') : ''}
    ${txField('au-reach', 'Phone number or email', 'username')}
    ${reg ? `<div><label for="au-state">State</label><select id="au-state">${stateList('Lagos')}</select></div>` : ''}
    ${pwField('au-pw', reg ? 'Choose a password' : 'Password', reg ? 'new-password' : 'current-password')}
    ${reg ? pwField('au-pw2', 'Type the password again', 'new-password') + `<div><label class="chk"><input type="checkbox" id="au-ok">I agree to the <a href="#policy">trading rules</a></label><p class="err" data-a="au-ok"></p></div>` : ''}
    <p class="err big-err" id="auErr" role="alert"></p>
    <button class="btn">${reg ? 'Register' : 'Log in'}</button>
  </form>
  ${reg ? '' : '<p class="soft">Forgot your password? <a href="#contact">Contact us</a> and admin will give you a new one.</p>'}
  ${caution}
  <div class="aside"><p>Are you a ${other}? <a href="#${other}-${mode}">${reg ? 'Register' : 'Log in'} as a ${other}</a></p><p>Only looking around? <button class="link" data-act="sample" data-role="${role}">Use the sample ${role} account</button></p></div>`,
  R.photo, role === 'buyer' ? 'Checked goods, open bidding, and money held safely until delivery.' : 'List once, get bids from verified buyers, and be paid on delivery.');
}
function adminGate() {
  const first = !S.adminKey;
  return frame(`<h1>Admin login</h1><p class="sub">${first ? 'No admin login has been set up in this browser yet. Create one to open the console.' : 'Log in to run the marketplace.'}</p>
  <form id="authForm" data-role="admin" data-mode="${first ? 'register' : 'login'}" novalidate>
    ${txField('au-reach', 'Admin email', 'username')}
    ${pwField('au-pw', first ? 'Choose a password' : 'Password', first ? 'new-password' : 'current-password')}
    ${first ? pwField('au-pw2', 'Type the password again', 'new-password') : ''}
    <p class="err big-err" id="auErr" role="alert"></p><button class="btn">${first ? 'Create admin login' : 'Log in'}</button></form>
  ${caution}<div class="aside"><p>Not an admin? <a href="#login">Log in as a buyer or seller</a></p></div>`, '', 'Lots, bids, sales, payments, delivery, accounts and products, all in one console.');
}
const VERDICT = { verified: ['ok', 'Verified. You can trade.'], pending: ['no', 'Waiting for admin to verify you. You can look around, but not trade yet.'], suspended: ['no', 'Suspended. Contact us to restore it.'] };
function account() {
  const mine = Object.keys(ROLES).map(signedIn).filter(Boolean);
  if (!mine.length) return chooser();
  return `<div class="wrap page sheet"><h1>My account</h1>${mine.map(u => `<section class="acct"><div><h2>${esc(u.name)}</h2><p>${u.role === 'buyer' ? 'Buyer' : 'Seller'} in ${u.state}${u.reach ? `, ${esc(u.reach)}` : ''}</p><p class="${VERDICT[u.status][0]}">${VERDICT[u.status][1]}</p><div class="acts"><a class="btn dark" href="#${ROLES[u.role].home}">${u.role === 'buyer' ? 'My bids' : 'My lots'}</a><button class="btn quiet" data-act="logout" data-role="${u.role}">Log out</button></div></div>
    ${u.key ? `<form class="pwForm" data-uid="${u.id}" novalidate><h3>Change password</h3>${pwField(`old-${u.id}`, 'Current password', 'current-password')}${pwField(`new-${u.id}`, 'New password', 'new-password')}<button class="btn small quiet">Change password</button></form>` : '<p class="soft">This is a sample account, so it has no password.</p>'}</section>`).join('')}
    ${mine.length < 2 ? `<p>Want to ${mine[0].role === 'buyer' ? 'sell' : 'buy'} too? <a href="#${mine[0].role === 'buyer' ? 'seller' : 'buyer'}-register">Register as a ${mine[0].role === 'buyer' ? 'seller' : 'buyer'}</a></p>` : ''}</div>`;
}

// Which login a page needs, if any.
function needsLogin(r) {
  if (/^admin(-|$)/.test(r)) return S.auth.admin ? null : 'admin';
  if (r === 'buying') return signedIn('buyer') ? null : 'buyer';
  if (['selling', 'sell'].includes(r)) return signedIn('seller') ? null : 'seller';
  return null;
}
function paintHeader() {
  const who = signedIn('buyer') || signedIn('seller'), a = $('#acctLink');
  a.textContent = who ? 'My account' : 'Log in'; a.href = who ? '#account' : '#login';
  const out = $('#adminOut'); out.hidden = !S.auth.admin;
}

// ---------- Actions ----------
function enter(role, id) {
  S.auth[role] = id; save(); paintHeader();
  const to = after || (role === 'admin' ? 'admin' : ROLES[role].home); after = '';
  if (route() === to) show(); else location.hash = to;
}
let busy = false, misses = 0, waitTill = 0;
async function authSubmit(f) {
  if (busy) return;
  const { role, mode } = f.dataset, reg = mode === 'register', v = id => $('#au-' + id)?.value ?? '', errs = {};
  $('#auErr').textContent = '';
  if (role !== 'admin' && reg && clean(v('name')).length < 2) errs['au-name'] = 'Enter your business or full name.';
  if (role === 'admin' ? !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('reach').trim()) : !goodReach(v('reach'))) errs['au-reach'] = role === 'admin' ? 'Enter an email address, like name@company.com.' : 'Enter an 11-digit phone number or an email address.';
  if (reg ? v('pw').length < 8 : !v('pw')) errs['au-pw'] = reg ? 'Use at least 8 characters.' : 'Enter your password.';
  if (reg && !errs['au-pw'] && v('pw') !== v('pw2')) errs['au-pw2'] = 'The two passwords do not match.';
  if (role !== 'admin' && reg && !$('#au-ok').checked) errs['au-ok'] = 'Tick the box to agree to the rules.';
  f.querySelectorAll('[data-a]').forEach(p => { p.textContent = errs[p.dataset.a] || ''; $('#' + p.dataset.a).setAttribute('aria-invalid', !!errs[p.dataset.a]); });
  const bad = Object.keys(errs)[0]; if (bad) return $('#' + bad).focus();
  if (!reg && Date.now() < waitTill) return $('#auErr').textContent = `Too many tries. Wait ${Math.ceil((waitTill - Date.now()) / 1000)} seconds, then try again.`;
  const btn = f.querySelector('button.btn'), say = t => { $('#auErr').textContent = t; };
  busy = true; btn.disabled = true;
  try {
    const key = reachKey(v('reach')), same = S.users.find(u => u.role === role && u.reach && reachKey(u.reach) === key);
    if (reg) {
      if (role === 'admin') { S.adminKey = { reach: key, ...await makeKey(v('pw')) }; note('Admin login was created'); return enter('admin', true); }
      if (same) return say(`There is already a ${role} account with that phone number or email. Log in instead.`);
      const made = { name: v('name'), role, state: v('state'), reach: v('reach').trim() }, k = await makeKey(v('pw')), e = addUser(made, 'pending', k);
      if (e) return say(e);
      note(`${clean(made.name)} registered as a ${role}`); after = after && after !== 'account' ? after : 'account';
      enter(role, S.users.at(-1).id); return toast('Welcome. Admin will now verify your account.');
    }
    const okay = role === 'admin' ? S.adminKey.reach === key && await checkKey(v('pw'), S.adminKey) : same && await checkKey(v('pw'), same.key);
    if (!okay) { if (++misses >= 5) { waitTill = Date.now() + 30000; misses = 0; } $('#au-pw').value = ''; $('#au-pw').focus(); return say('That phone number or email and password do not match. Check them and try again.'.replace(role === 'admin' ? 'phone number or email' : '\u0000', 'email')); }
    misses = 0; if (role === 'admin') note('Admin logged in');
    enter(role, role === 'admin' ? true : same.id); toast(role === 'admin' ? 'Logged in as admin.' : `Welcome back, ${same.name}.`);
  } catch { say('Your browser could not do that here. Open the site from its web link and try again.'); }
  finally { busy = false; if (btn.isConnected) btn.disabled = false; }
}
async function changePassword(f) {
  const u = S.users.find(x => x.id === +f.dataset.uid), o = $(`#old-${u.id}`), n = $(`#new-${u.id}`), say = (i, t) => { f.querySelector(`[data-a="${i.id}"]`).textContent = t; if (t) i.focus(); };
  say(o, ''); say(n, '');
  if (!await checkKey(o.value, u.key)) return say(o, 'That is not your current password.');
  if (n.value.length < 8) return say(n, 'Use at least 8 characters.');
  u.key = await makeKey(n.value); save(); f.reset(); toast('Password changed.');
}
const AUTH_ACT = {
  peek: b => { const i = $('#' + b.dataset.for), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; b.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); },
  logout: b => { const role = b.dataset.role, u = role !== 'admin' && signedIn(role); delete S.auth[role]; if (role === 'admin') note('Admin logged out'); after = ''; save(); paintHeader(); toast(u ? `${u.name} logged out.` : 'Admin logged out.'); const to = role === 'admin' ? 'admin-login' : Object.keys(ROLES).some(signedIn) ? 'account' : 'login'; if (route() === to) show(); else location.hash = to; },
  sample: b => { const role = b.dataset.role, u = S.users.find(x => x.sample && x.role === role); if (!u) return toast('The sample account is not available. Reset the demo to bring it back.'); enter(role, u.id); toast(`You are using the sample ${role}, ${u.name}.`); },
};
