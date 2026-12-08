/* FitStreak – all data is stored in the browser (localStorage) */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const KEY = 'fitstreak_v1';
let S = JSON.parse(localStorage.getItem(KEY) || 'null') || { acts: [], log: [], mems: [], xp: 0, awards: {}, coachSeen: false };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Storage is full. Remove a memory image.'); } };

/* ---------- helpers ---------- */
const fmt = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => fmt(new Date());
const weekStart = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return fmt(d); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sum = a => a.reduce((x, l) => x + l.m, 0);
const dayMin = id => sum(S.log.filter(l => l.id === id && l.date === today()));
const weekMin = id => sum(S.log.filter(l => l.id === id && l.date >= weekStart()));
const totalMin = id => sum(S.log.filter(l => l.id === id));
const level = () => Math.floor(S.xp / 10) + 1;
const act = id => S.acts.find(a => a.id === id);
const pct = (a, b) => Math.min(100, b ? a / b * 100 : 0);
const daysSince = d => Math.max(0, Math.round((new Date(today()) - new Date(d)) / 864e5));

let tt;
function toast(msg, warn) {
  const t = $('#toast'); t.textContent = msg; t.className = 'show' + (warn ? ' warn' : '');
  clearTimeout(tt); tt = setTimeout(() => t.className = '', warn ? 7000 : 3200);
}
function openModal(html) { $('#modalBox').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); }
function showTab(n) {
  $$('.view').forEach(v => v.classList.toggle('on', v.id === n));
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === n));
  window.scrollTo({ top: 0 });
}

/* ---------- XP system: daily goal +2, weekly goal +5, 10 XP = 1 level ---------- */
function addLog(id, m) {
  const a = act(id), before = level();
  S.log.push({ id, n: a.name, date: today(), m, ts: Date.now() });
  const kd = `d:${id}:${today()}`, kw = `w:${id}:${weekStart()}`;
  let msg = `+${m} mins logged 💪`;
  if (dayMin(id) >= a.daily && !S.awards[kd]) { S.awards[kd] = 1; S.xp += 2; msg = `Daily goal done! +2 XP ⭐`; }
  if (weekMin(id) >= a.weekly && !S.awards[kw]) { S.awards[kw] = 1; S.xp += 5; msg = `Weekly goal crushed! +5 XP 🏆`; }
  if (level() > before) msg += ` 🎉 Level ${level()} unlocked!`;
  save(); renderAll(); toast(msg);
}

/* ---------- rendering ---------- */
const ring = p => { const C = 2 * Math.PI * 52; return `<svg viewBox="0 0 120 120" class="ring"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4d63"/><stop offset="1" stop-color="#7d0a1c"/></linearGradient></defs><circle cx="60" cy="60" r="52" class="rb"/><circle cx="60" cy="60" r="52" class="rf" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p / 100)}" transform="rotate(-90 60 60)"/><text x="60" y="67" text-anchor="middle">${Math.round(p)}%</text></svg>`; };

function renderAll() { header(); daily(); weekly(); dash(); }
function header() { $('#levelChip').textContent = `Lv ${level()} · ${S.xp} XP`; }

function daily() {
  const q = $('#search').value.trim().toLowerCase();
  const list = S.acts.filter(a => a.name.toLowerCase().includes(q));
  $('#dailyList').innerHTML = list.length ? list.map(a => {
    const d = dayMin(a.id), done = d >= a.daily;
    return `<div class="card act"><div class="info"><h3>${esc(a.name)}</h3><small>${d} / ${a.daily} mins today ${done ? '✅' : ''}</small>
    <div class="bar ${done ? 'done' : ''}"><b style="width:${pct(d, a.daily)}%"></b></div></div>
    <div class="btns"><button class="btn sm" data-act="update" data-id="${a.id}">Update</button><button class="btn sm ghost" data-act="edit" data-id="${a.id}">Edit</button></div></div>`;
  }).join('') : `<p class="empty">${S.acts.length ? 'No activity matches your search.' : 'No activities yet. Add your first one in “Add Activity”.'}</p>`;
}

function weekly() {
  $('#weeklyGrid').innerHTML = S.acts.length ? S.acts.map(a => {
    const w = weekMin(a.id), ex = Math.max(0, w - a.weekly);
    return `<div class="card ring-card">${ring(pct(w, a.weekly))}<h3>${esc(a.name)}</h3><small>${Math.min(w, a.weekly)} / ${a.weekly} mins</small>${ex ? `<br><span class="tag">🔥 +${ex} extra mins</span>` : ''}</div>`;
  }).join('') : '<p class="empty">Your weekly rings will appear here once you add an activity.</p>';
}

function streak() {
  const days = new Set(S.log.map(l => l.date)); let n = 0; const d = new Date();
  if (!days.has(fmt(d))) d.setDate(d.getDate() - 1);
  while (days.has(fmt(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function favTask() {
  let best = null, bs = 0;
  S.acts.forEach(a => { const t = totalMin(a.id); const s = t / (a.daily * (daysSince(a.created) + 1)); if (t > 0 && s > bs) { bs = s; best = a; } });
  return best;
}
const BADGES = [
  ['🌱', 'First Step', () => S.acts.length > 0],
  ['⏱️', 'First Log', () => S.log.length > 0],
  ['⭐', 'Daily Champ', () => Object.keys(S.awards).some(k => k[0] === 'd')],
  ['🏆', 'Weekly Warrior', () => Object.keys(S.awards).some(k => k[0] === 'w')],
  ['🔥', '3-Day Streak', () => streak() >= 3],
  ['💯', '100 Minutes', () => sum(S.log) >= 100],
  ['🚀', 'Level 3', () => level() >= 3],
  ['💖', 'Memory Keeper', () => S.mems.length > 0]
];
function dash() {
  const f = favTask(), lv = level(), cur = S.xp % 10;
  $('#stats').innerHTML = `
   <div class="card"><small>Fav task</small><div class="big">${f ? esc(f.name) : '—'}</div><small>${f ? 'Your fastest, most consistent' : 'Log time to find it'}</small></div>
   <div class="card"><small>Current streak</small><div class="big">${streak()} 🔥</div><small>days in a row</small></div>
   <div class="card"><small>Total time</small><div class="big">${sum(S.log)} min</div><button class="btn sm" data-act="history" style="margin-top:6px">View history</button></div>`;
  $('#levelBox').innerHTML = `<div class="between"><h3>Level ${lv}</h3><small>${S.xp} XP total</small></div><div class="xpbar"><b style="width:${cur * 10}%"></b></div><small>${10 - cur} XP to Level ${lv + 1} · Daily goal +2 XP · Weekly goal +5 XP</small>`;
  $('#badges').innerHTML = BADGES.map(b => `<div class="badge ${b[2]() ? '' : 'off'}"><i>${b[0]}</i>${b[1]}</div>`).join('');
  $('#memList').innerHTML = S.mems.length ? S.mems.map(m => `<button class="mem" data-act="viewmem" data-id="${m.id}">💖 ${esc(m.name)}</button>`).join('') : '<p class="empty">Save a moment you are proud of.</p>';
}

/* ---------- modals ---------- */
function updModal(id) {
  const a = act(id), w = weekMin(id), full = w >= a.weekly;
  openModal(`<h2>${esc(a.name)}</h2>
  <div class="stat"><span>Daily goal / completed</span><b>${a.daily} / ${dayMin(id)} mins</b></div>
  ${full ? `<div class="stat extra"><span>🔥 Extra mins this week</span><b>${w - a.weekly}</b></div>` : ''}
  <label>Time done (mins)<input id="uMin" type="number" min="1" placeholder="e.g. 20" autofocus></label>
  <p class="desc">${esc(a.desc || 'No description added.')}</p>
  <div class="btns"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="uGo">Update</button></div>`);
  $('#uGo').onclick = () => { const m = +$('#uMin').value; if (m > 0) { closeModal(); addLog(id, Math.round(m)); } else toast('Enter the minutes you completed.'); };
}
function editModal(id) {
  const a = act(id);
  openModal(`<h2>Edit activity</h2>
  <label>Name<input id="eName" value="${esc(a.name)}" maxlength="40"></label>
  <div class="row2"><label>Daily goal<input id="eDaily" type="number" min="1" value="${a.daily}"></label><label>Weekly goal<input id="eWeekly" type="number" min="1" value="${a.weekly}"></label></div>
  <label>Today's completed mins<input id="eToday" type="number" min="0" value="${dayMin(id)}"></label>
  <label>Description<textarea id="eDesc" rows="3">${esc(a.desc)}</textarea></label>
  <div class="btns"><button class="btn danger" id="eDel">Delete</button><button class="btn" id="eSave">Save changes</button></div>`);
  $('#eSave').onclick = () => {
    const n = $('#eName').value.trim(), d = +$('#eDaily').value, w = +$('#eWeekly').value, t = Math.max(0, +$('#eToday').value || 0);
    if (!n || d < 1 || w < 1) return toast('Name and goals are required.');
    Object.assign(a, { name: n, daily: d, weekly: w, desc: $('#eDesc').value.trim() });
    S.log = S.log.filter(l => !(l.id === id && l.date === today()));
    if (t > 0) S.log.push({ id, n, date: today(), m: t, ts: Date.now() });
    save(); renderAll(); closeModal(); toast('Changes saved ✨');
  };
  $('#eDel').onclick = () => { if (confirm('Delete this activity? Its history stays in your log.')) { S.acts = S.acts.filter(x => x.id !== id); save(); renderAll(); closeModal(); } };
}
function histModal() {
  const by = {}; [...S.log].sort((a, b) => b.ts - a.ts).forEach(l => (by[l.date] = by[l.date] || []).push(l));
  const html = Object.keys(by).map(d => `<div class="hday">📅 ${new Date(d + 'T00:00').toDateString()}</div>` +
    by[d].map(l => `<div class="hrow"><span>${esc(act(l.id)?.name || l.n)}</span><b>${l.m} mins</b></div>`).join('')).join('');
  openModal(`<h2>History</h2>${html || '<p class="empty">Nothing logged yet.</p>'}<div class="btns"><button class="btn" data-act="close">Close</button></div>`);
}
function memModal() {
  openModal(`<h2>Add memory</h2>
  <label>Memory name<input id="mName" maxlength="40" placeholder="My first 5K"></label>
  <label>Memory<textarea id="mText" rows="4" placeholder="Write about it…"></textarea></label>
  <label>Image (optional)<input id="mImg" type="file" accept="image/*"></label>
  <div class="btns"><button class="btn ghost" data-act="close">Cancel</button><button class="btn" id="mSave">Save memory</button></div>`);
  $('#mSave').onclick = async () => {
    const name = $('#mName').value.trim(); if (!name) return toast('Give your memory a name.');
    const f = $('#mImg').files[0], img = f ? await shrink(f) : '';
    S.mems.push({ id: Date.now() + '', name, text: $('#mText').value.trim(), img }); save(); renderAll(); closeModal(); toast('Memory saved 💖');
  };
}
function viewMem(id) {
  const m = S.mems.find(x => x.id === id);
  openModal(`<h2>💖 ${esc(m.name)}</h2>${m.img ? `<img class="mimg" src="${m.img}" alt="">` : ''}<p class="desc">${esc(m.text).replace(/\n/g, '<br>')}</p>
  <div class="btns"><button class="btn danger" id="mDel">Delete</button><button class="btn" data-act="close">Close</button></div>`);
  $('#mDel').onclick = () => { S.mems = S.mems.filter(x => x.id !== id); save(); renderAll(); closeModal(); };
}
const shrink = f => new Promise(res => {
  const r = new FileReader();
  r.onload = () => { const i = new Image(); i.onload = () => { const s = Math.min(1, 700 / i.width), c = document.createElement('canvas'); c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .7)); }; i.src = r.result; };
  r.readAsDataURL(f);
});

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-act]'); if (!t) return;
  if (t.dataset.tab) return showTab(t.dataset.tab);
  const id = t.dataset.id;
  ({ update: () => updModal(id), edit: () => editModal(id), history: histModal, addmem: memModal, viewmem: () => viewMem(id), close: closeModal })[t.dataset.act]?.();
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
$('#search').addEventListener('input', daily);
$('#emojiRow').innerHTML = ['🏃', '🧘', '🏋️', '🚴', '🏊', '⚽', '💃', '🥗', '📚', '🚶'].map(e => `<button type="button">${e}</button>`).join('');
$('#emojiRow').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') { $('#aName').value += e.target.textContent + ' '; $('#aName').focus(); } });
$('#addForm').addEventListener('submit', e => {
  e.preventDefault();
  S.acts.push({ id: Date.now() + '', name: $('#aName').value.trim(), daily: +$('#aDaily').value, weekly: +$('#aWeekly').value, desc: $('#aDesc').value.trim(), created: today() });
  e.target.reset(); save(); renderAll(); showTab('daily'); toast('Activity added 🎉 Time to log it!');
});

/* ---------- smart alert ---------- */
function alertCheck() {
  if (S.acts.length && !S.log.some(l => l.date === today()) && $('#coach').classList.contains('hidden')) {
    toast('Your Still Sleeping? Your Goals Are Pending, Wakee uppp 😴⏰', true);
    navigator.vibrate?.([200, 100, 200]);
  }
}
setInterval(alertCheck, 15 * 60 * 1000);

/* ---------- coach intro guide ---------- */
const STEPS = [
  { t: null, x: "Hi, I'm your Coach! 🐱 Let me show you around FitStreak." },
  { t: 'add', s: '[data-tab=add]', x: 'Start in “Add Activity” to create something you want to track.' },
  { t: 'add', s: '#addForm', x: 'Give it a name (emojis work!), a daily goal, a weekly goal and a description.' },
  { t: 'daily', s: '#search', x: 'In “Daily Tracker” search your activities and hit Update to log minutes. Use Edit to change anything.' },
  { t: 'weekly', s: '[data-tab=weekly]', x: 'Every minute you log fills a circular ring here. Go past 100% and it counts as extra time!' },
  { t: 'dash', s: '#levelChip', x: 'Daily goal = 2 XP, weekly goal = 5 XP. Every 10 XP takes you up a level! ⭐' },
  { t: 'dash', s: '#memBox', x: 'Save your Favourite Memories here, with photos. Also see badges, history and your fav task.' },
  { t: 'add', s: '#coachBtn', x: "That's it! Tap me anytime to replay this tour. Let's build that streak! 🔥" }
];
let gi = 0;
function guide() {
  const st = STEPS[gi]; if (st.t) showTab(st.t); else showTab('add');
  $('#gText').textContent = st.x; $('#gNext').textContent = gi === STEPS.length - 1 ? 'Done' : 'Next';
  setTimeout(() => {
    const sp = $('#spot'), el = st.s && $(st.s);
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = el.getBoundingClientRect(); Object.assign(sp.style, { display: 'block', left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' }); }
    else Object.assign(sp.style, { display: 'block', left: '50%', top: '50%', width: '0', height: '0' });
    const g = $('#guide'), top = el ? el.getBoundingClientRect().top + el.offsetHeight / 2 < innerHeight / 2 : false;
    g.style.top = top ? 'auto' : '16px'; g.style.bottom = top ? '24px' : 'auto';
    if (!top && el && el.getBoundingClientRect().top > innerHeight / 2) { g.style.top = '16px'; }
  }, 80);
}
function startCoach() { gi = 0; $('#coach').classList.remove('hidden'); guide(); }
function endCoach() { $('#coach').classList.add('hidden'); S.coachSeen = true; save(); showTab('add'); setTimeout(alertCheck, 500); }
$('#gNext').onclick = () => { if (gi >= STEPS.length - 1) endCoach(); else { gi++; guide(); } };
$('#gSkip').onclick = endCoach;
$('#coachBtn').onclick = startCoach;

/* ---------- start ---------- */
renderAll();
S.coachSeen ? setTimeout(alertCheck, 800) : startCoach();
