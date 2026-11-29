// PATHWISE AI frontend. Plain JavaScript, no frameworks.
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tags = (arr, cls = '') => arr.map(t => `<span class="tag ${cls}">${esc(t)}</span>`).join('');
const list = arr => `<ul class="list">${arr.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;

// ---------- Saved data (Local Storage) ----------
// S holds: profile, careers, gap, roadmap, finance, done (completed task ids)
let S = JSON.parse(localStorage.getItem('pathwise') || '{}');
S.done = S.done || {};
const save = () => localStorage.setItem('pathwise', JSON.stringify(S));
let demoMode = true;

// ---------- Demo data (used when no API key, or if the AI fails) ----------
const CAREERS = {
  'Web Developer': { kw: ['web', 'website', 'coding', 'frontend', 'app'], skills: ['HTML', 'CSS', 'JavaScript', 'Git', 'APIs', 'React basics'] },
  'Data Analyst': { kw: ['data', 'analysis', 'maths', 'numbers', 'ai'], skills: ['Excel', 'SQL', 'Python', 'Statistics', 'Data visualization', 'Power BI'] },
  'UI/UX Designer': { kw: ['design', 'art', 'creative', 'ux', 'ui'], skills: ['Figma', 'User research', 'Wireframing', 'Typography', 'Prototyping', 'HTML basics'] },
  'Cybersecurity Analyst': { kw: ['security', 'hacking', 'network', 'cyber'], skills: ['Networking', 'Linux', 'Python', 'Security basics', 'Wireshark', 'Cryptography'] }
};
const has = (p, name) => { const s = (p.skills || []).find(x => x.name.toLowerCase() === name.toLowerCase()); return s ? s.level : 0; };

function demoCareers(p) {
  const text = (p.interests + ' ' + p.career).toLowerCase();
  const list = Object.entries(CAREERS).map(([title, c]) => {
    let score = 50 + c.kw.filter(k => text.includes(k)).length * 10 + c.skills.filter(k => has(p, k)).length * 5;
    if (p.career.toLowerCase().includes(title.toLowerCase().split(' ')[0])) score += 15;
    return { title, match: Math.min(score, 98), skills: c.skills,
      why: `Your interests and current skills overlap with what a ${title} does day to day.`,
      nextStep: `Spend this week on ${c.skills.find(k => !has(p, k)) || c.skills[0]} using a free tutorial.` };
  });
  return { careers: list.sort((a, b) => b.match - a.match).slice(0, 3) };
}
const careerSkills = p => { const k = Object.keys(CAREERS).find(t => t.toLowerCase().includes(p.career.toLowerCase().split(' ')[0])); return CAREERS[k || 'Web Developer'].skills; };

function demoGap(p) {
  const items = careerSkills(p).map(s => ({ skill: s, current: has(p, s), required: 4 }));
  return { career: p.career, items,
    strengths: items.filter(i => i.current >= 3).map(i => i.skill),
    missing: items.filter(i => i.current < 3).map(i => i.skill),
    order: items.slice().sort((a, b) => a.current - b.current).filter(i => i.current < 4).map(i => i.skill) };
}
function demoRoadmap(p) {
  const topics = demoGap(p).order.length ? demoGap(p).order : careerSkills(p);
  const free = ['freeCodeCamp', 'YouTube (CodeWithHarry / Apna College)', 'NPTEL', 'Khan Academy', 'Google Skillshop', 'MDN Web Docs'];
  const weeks = [];
  for (let w = 1; w <= 8; w++) {
    const t = topics[(w - 1) % topics.length];
    const h = Math.max(1, Math.round(p.hours / 3));
    weeks.push({ week: w, topic: t, milestone: `Finish a small ${t} exercise you can show others`,
      tasks: [
        { text: `Learn the basics of ${t} (${h}h)`, resource: free[w % free.length] },
        { text: `Practice ${t} with 5 small exercises (${h}h)`, resource: 'Free, open-source tools only' },
        { text: `Build a mini project using ${t} (${h}h)`, resource: 'GitHub (free) to publish it' }] });
  }
  return { weeks };
}
function demoFinance(p) {
  const b = Number(p.budget);
  const f = { monthlyEstimate: b < 500 ? 0 : Math.min(b, 1500),
    free: ['freeCodeCamp', 'NPTEL / SWAYAM courses', 'YouTube playlists', 'Official documentation', 'Kaggle Learn / Google Skillshop'],
    affordable: [], premium: [],
    scholarships: ['National Scholarship Portal (scholarships.gov.in)', 'AICTE schemes', 'Google, Microsoft and GitHub Student programs', 'Your college scholarship cell'],
    tools: ['VS Code', 'Git and GitHub', 'Google Colab', 'LibreOffice', 'Figma free plan'],
    projects: ['Portfolio site on GitHub Pages (free)', 'Analyse a public dataset on Kaggle', 'Fix a small open-source issue'],
    workStudy: ['Try freelancing or tutoring 5 to 8 hours a week', 'Study in fixed 1-hour blocks', 'Use college labs if you have no laptop', 'Keep one rest day each week'] };
  if (b < 500) f.affordable = ['Wait before paying for anything. Free paths are enough to start.'];
  else { f.affordable = ['Udemy sale courses, about INR 450 to 600 each', 'NPTEL certificate exam, about INR 1,000']; }
  if (b >= 1500) f.premium = ['Coursera or edX paid certificate (optional, about INR 3,000 to 4,000)', 'Mentor or bootcamp session (optional)'];
  if (p.laptop !== 'Yes') f.tools.unshift('Use a phone with Termux or Replit, or a college lab computer');
  return f;
}
const DEMO = { careers: demoCareers, skillgap: demoGap, roadmap: demoRoadmap, finance: demoFinance };

// ---------- Talk to the backend (falls back to demo data) ----------
async function getAI(feature) {
  if (!demoMode) {
    try {
      const r = await fetch('/api/' + feature, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(S.profile) });
      if (r.ok) return await r.json();
      throw new Error('AI request failed');
    } catch (e) { showMsg('AI unavailable for ' + feature + '. Showing sample data instead.', true); }
  }
  return DEMO[feature](S.profile);
}
function showMsg(text, isErr) {
  const m = $('#msg'); m.hidden = !text; m.className = 'msg' + (isErr ? ' err' : ''); m.innerHTML = text;
}
async function generateAll() {
  showMsg('<span class="spin"></span>Building your plan...');
  try {
    const [c, g, r, f] = await Promise.all(['careers', 'skillgap', 'roadmap', 'finance'].map(getAI));
    S.careers = c.careers; S.gap = g; S.roadmap = r.weeks; S.finance = f; save();
    showMsg('');
  } catch (e) { showMsg('Something went wrong. Please try again.', true); }
}

// ---------- Charts (small SVG helpers) ----------
function ring(pct, color) {
  const c = 2 * Math.PI * 48;
  return `<svg class="ring" viewBox="0 0 120 120" width="120" height="120"><circle cx="60" cy="60" r="48" class="rbg"/>
  <circle cx="60" cy="60" r="48" class="rfg" style="stroke:${color};stroke-dasharray:${c};--off:${c * (1 - pct / 100)}"/>
  <text x="60" y="68" text-anchor="middle" class="rtxt">${pct}%</text></svg>`;
}
function radar(items) {
  const n = items.length; if (n < 3) return '';
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [150 + Math.cos(a) * 85 * v / 5, 140 + Math.sin(a) * 85 * v / 5]; };
  const poly = k => items.map((it, i) => pt(i, it[k]).join(',')).join(' ');
  const grid = [1, 2, 3, 4, 5].map(l => `<polygon class="rgrid" points="${items.map((_, i) => pt(i, l).join(',')).join(' ')}"/>`).join('');
  const labels = items.map((it, i) => { const [x, y] = pt(i, 6.1); return `<text x="${x}" y="${y + 3}" text-anchor="middle" class="rlab">${esc(it.skill)}</text>`; }).join('');
  return `<svg class="radar" viewBox="0 0 300 285">${grid}<polygon class="rreq" points="${poly('required')}"/><polygon class="rcur" points="${poly('current')}"/>${labels}</svg>
  <div class="legend"><span><i style="background:var(--teal)"></i>You now</span><span><i style="background:var(--violet)"></i>Job needs</span></div>`;
}

// ---------- Budget trail (shared by landing and finance page) ----------
const STOPS = [
  { min: 0, t: 'Free foundations', d: 'freeCodeCamp, NPTEL, YouTube, official docs' },
  { min: 0, t: 'Open-source tools and projects', d: 'VS Code, Git, Colab, Kaggle. All free' },
  { min: 500, t: 'Affordable certificate', d: 'Sale-price courses, about INR 450 to 600', paid: 1 },
  { min: 1500, t: 'Optional premium', d: 'Paid certificate or mentor. Never required', paid: 1 }];
const trailHTML = () => STOPS.map(s => `<li class="stop ${s.paid ? 'paid' : ''}" data-min="${s.min}"><span class="dot"></span><b>${s.t}</b><small>${s.d}</small></li>`).join('');
function bindDial(root, onChange) { // slider that lights up the trail
  const r = root.querySelector('input[type=range]'), v = root.querySelector('.dialval');
  const paint = () => { v.textContent = 'INR ' + r.value; root.querySelectorAll('li.stop').forEach(li => li.classList.toggle('on', +li.dataset.min <= +r.value)); if (onChange) onChange(+r.value); };
  r.oninput = paint; paint();
}
$('#landingTrail').innerHTML = trailHTML();
bindDial($('.dial'));

// ---------- Navigation ----------
function go(page) {
  if (!['landing', 'onboarding'].includes(page) && !S.profile) { showMsg('Create your profile first.', true); page = 'onboarding'; }
  document.body.classList.toggle('landing', page === 'landing');
  document.querySelectorAll('.page').forEach(el => el.hidden = el.id !== page);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  if (page === 'onboarding') fillForm();
  if (RENDER[page]) RENDER[page]();
  window.scrollTo(0, 0);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (b) { showMsg(''); go(b.dataset.page); } });
$('#openDash').onclick = () => go('dashboard');
$('#resetBtn').onclick = () => { if (confirm('Delete all saved data?')) { localStorage.removeItem('pathwise'); S = { done: {} }; go('landing'); } };

// ---------- Onboarding wizard ----------
const INTERESTS = ['Web', 'Data', 'AI', 'Design', 'Security', 'Mobile apps', 'Business', 'Maths', 'Hardware'];
const SKILLS = ['HTML', 'CSS', 'JavaScript', 'Python', 'SQL', 'Excel', 'Git', 'Figma', 'Statistics', 'Networking', 'Linux', 'Java'];
let step = 1;
const parseSkills = str => { const m = {}; str.split(',').filter(Boolean).forEach(x => { const [n, l] = x.split(':'); if (n.trim()) m[n.trim()] = Math.min(5, Math.max(1, parseInt(l) || 1)); }); return m; };
function drawChips() {
  const f = $('#profileForm'), ints = f.interests.value.split(',').map(s => s.trim().toLowerCase()), sk = parseSkills(f.skills.value);
  $('#interestChips').innerHTML = INTERESTS.map(i => `<button type="button" class="chip ${ints.includes(i.toLowerCase()) ? 'on' : ''}" data-int="${i}">${i}</button>`).join('');
  $('#skillChips').innerHTML = SKILLS.map(s => `<button type="button" class="chip ${sk[s] ? 'on' : ''}" data-sk="${s}">${s}${sk[s] ? ` <b>${sk[s]}/5</b>` : ''}</button>`).join('');
}
function budgetHint() {
  const b = $('#profileForm').budget.value;
  $('#budgetHint').textContent = b === '' ? '' : b < 500 ? 'Your plan will use free resources, open-source tools and practical projects.' : b < 1500 ? 'Free resources first, plus affordable courses as optional extras.' : 'Free first, with optional paid certificates and mentoring.';
}
function showStep(n) {
  step = n;
  document.querySelectorAll('#profileForm fieldset').forEach(f => f.hidden = +f.dataset.step !== n);
  document.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < n));
  $('#prevBtn').hidden = n === 1; $('#nextBtn').hidden = n === 3; $('#saveBtn').hidden = n !== 3; $('#formError').textContent = '';
}
function validStep(n) {
  const f = $('#profileForm'), v = k => f[k].value.trim(), set = t => { $('#formError').textContent = t; return false; };
  if (n === 1 && (!v('name') || !v('education') || !v('career'))) return set('Add your name, education and the career you want.');
  if (n === 2 && !v('interests')) return set('Pick or type at least one interest.');
  if (n === 3 && !(v('hours') > 0)) return set('Study hours must be more than 0.');
  if (n === 3 && (v('budget') === '' || v('budget') < 0)) return set('Enter a monthly budget. 0 is fine.');
  $('#formError').textContent = ''; return true;
}
function fillForm() {
  const f = $('#profileForm'), p = S.profile;
  if (p) { for (const k of ['name', 'education', 'year', 'interests', 'career', 'hours', 'budget', 'laptop', 'style']) f[k].value = p[k]; f.skills.value = p.skills.map(s => s.name + ':' + s.level).join(', '); }
  drawChips(); budgetHint(); showStep(1);
}
$('#nextBtn').onclick = () => { if (validStep(step)) showStep(step + 1); };
$('#prevBtn').onclick = () => showStep(step - 1);
$('#profileForm').addEventListener('input', () => { drawChips(); budgetHint(); });
$('#profileForm').onsubmit = async e => {
  e.preventDefault();
  if (step < 3) { if (validStep(step)) showStep(step + 1); return; }
  for (const n of [1, 2, 3]) if (!validStep(n)) return showStep(n) || validStep(n);
  const f = e.target, v = k => f[k].value.trim();
  const skills = Object.entries(parseSkills(v('skills'))).map(([name, level]) => ({ name, level }));
  const budgetChanged = S.profile && S.profile.budget != v('budget');
  S.profile = { name: v('name'), education: v('education'), year: v('year'), interests: v('interests'), skills, career: v('career'), hours: +v('hours'), budget: +v('budget'), laptop: v('laptop'), style: v('style') };
  if (!budgetChanged) S.done = {};
  save(); await generateAll(); go('dashboard');
};
document.addEventListener('click', e => {
  const f = $('#profileForm'), c = e.target.closest('.chip'); if (!c) return;
  if (c.dataset.int) { // toggle an interest
    const list = f.interests.value.split(',').map(s => s.trim()).filter(Boolean), i = list.findIndex(x => x.toLowerCase() === c.dataset.int.toLowerCase());
    i >= 0 ? list.splice(i, 1) : list.push(c.dataset.int.toLowerCase()); f.interests.value = list.join(', ');
  }
  if (c.dataset.sk) { // cycle a skill level 0 to 5
    const m = parseSkills(f.skills.value), n = c.dataset.sk, next = (m[n] || 0) + 1;
    next > 5 ? delete m[n] : m[n] = next; f.skills.value = Object.entries(m).map(([a, b]) => a + ':' + b).join(', ');
  }
  drawChips();
});

// ---------- Helpers ----------
function progress() {
  const ids = (S.roadmap || []).flatMap(w => w.tasks.map((t, i) => 'w' + w.week + 't' + i));
  const done = ids.filter(id => S.done[id]).length;
  return { total: ids.length, done, pct: ids.length ? Math.round(done / ids.length * 100) : 0 };
}
const topMatch = () => (S.careers || []).find(c => c.title.toLowerCase().includes(S.profile.career.toLowerCase().split(' ')[0])) || (S.careers || [])[0] || { match: 0 };
const head = (t, s) => `<div class="phead"><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div>`;
const tier = b => b < 500 ? 'Free-first plan' : b < 1500 ? 'Free plus affordable options' : 'Free plus optional premium';

// ---------- Pages ----------
const RENDER = {
  dashboard() {
    const p = S.profile, pr = progress(), m = topMatch(), g = S.gap || { items: [], order: [] };
    const up = (S.roadmap || []).flatMap(w => w.tasks.map((t, i) => ({ id: 'w' + w.week + 't' + i, text: t.text, week: w.week }))).filter(t => !S.done[t.id]).slice(0, 4);
    $('#dashboard').innerHTML = head('Welcome back, ' + esc(p.name), 'Your goal: ' + esc(p.career) + '. ' + (g.order[0] ? 'Next skill to build: ' + esc(g.order[0]) + '.' : '')) + `
    <div class="grid">
      <div class="card s4 center"><h3>Career match</h3>${ring(m.match || 0, 'var(--teal)')}<p>for ${esc(p.career)}</p></div>
      <div class="card s4 center"><h3>Learning progress</h3>${ring(pr.pct, 'var(--blue)')}<p>${pr.done} of ${pr.total} tasks done</p></div>
      <div class="card s4 money"><h3>Monthly learning budget</h3><div class="num">INR ${p.budget}</div><p style="margin:10px 0">${tier(p.budget)}</p>
        <button class="btn small amberbtn" data-page="finance">Open Financial Clarity</button></div>
      <div class="card s6"><h3>Skills to develop</h3>${radar(g.items)}<div>${tags((g.order || []).slice(0, 5), 'miss')}</div></div>
      <div class="card s6"><h3>Upcoming tasks</h3>${up.map(t => `<p style="margin:8px 0;color:var(--paper)"><small>Week ${t.week}</small><br>${esc(t.text)}</p>`).join('') || '<p>All tasks done. Great work.</p>'}
        <button class="btn small" data-page="roadmap">Open roadmap</button>
        <h3 style="margin-top:22px">Recommended next steps</h3>${list([g.order[0] ? 'Start with ' + g.order[0] + ' this week.' : 'Keep building projects.', 'Check Financial Clarity for free tools and scholarships.', 'Tick tasks off as you finish them.'])}</div>
    </div>`;
  },
  careers() {
    $('#careers').innerHTML = head('Careers that fit you', 'Based on your interests, skills and goal.') + `<div class="grid">${(S.careers || []).map(c => {
      const mine = c.title.toLowerCase() === S.profile.career.toLowerCase();
      return `<div class="card s4 career ${mine ? 'chosen' : ''}">${mine ? '<span class="badge">Your goal</span>' : ''}<h3>${esc(c.title)}</h3>${ring(c.match, 'var(--blue)')}
      <p>${esc(c.why)}</p><div style="margin:12px 0">${tags(c.skills)}</div><p><b>Next step:</b> ${esc(c.nextStep)}</p><br>
      ${mine ? '' : `<button class="btn small" data-choose="${esc(c.title)}">Make this my goal</button>`}</div>`; }).join('')}</div>`;
  },
  skills() {
    const g = S.gap || { items: [], strengths: [], missing: [], order: [] };
    $('#skills').innerHTML = head('Skill gap: ' + esc(g.career || S.profile.career), 'What you have, what the job needs, and what to learn first.') + `<div class="grid">
      <div class="card s6">${radar(g.items)}</div>
      <div class="card s6"><h3>Strengths</h3>${tags(g.strengths, 'good') || '<p>None yet. Everyone starts somewhere.</p>'}
        <h3 style="margin-top:18px">Still missing</h3>${tags(g.missing, 'miss')}
        <h3 style="margin-top:18px">Learn in this order</h3><ol class="list">${g.order.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>
      <div class="card s12"><h3>Level by skill</h3>${g.items.map(i => `<small>${esc(i.skill)}: ${i.current} of ${i.required}</small><div class="bar"><i style="width:${i.current / i.required * 100}%"></i></div>`).join('')}</div></div>`;
  },
  roadmap() {
    $('#roadmap').innerHTML = head('Your 8-week roadmap', S.profile.hours + ' hours a week. ' + tier(S.profile.budget) + '.') + `<div class="timeline">${(S.roadmap || []).map(w => {
      const all = w.tasks.every((t, i) => S.done['w' + w.week + 't' + i]);
      return `<div class="wk ${all ? 'done' : ''}"><span class="node">${all ? '&#10003;' : w.week}</span><div class="card"><h3>${esc(w.topic)}</h3><p>Milestone: ${esc(w.milestone)}</p>
      ${w.tasks.map((t, i) => { const id = 'w' + w.week + 't' + i; return `<label class="task ${S.done[id] ? 'done' : ''}"><input type="checkbox" data-task="${id}" ${S.done[id] ? 'checked' : ''}><span>${esc(t.text)}<small>${esc(t.resource)}</small></span></label>`; }).join('')}</div></div>`; }).join('')}</div>`;
  },
  finance() {
    const f = S.finance || {}, b = S.profile.budget, sec = (t, a, cls = '') => a?.length ? `<div class="card s6 ${cls}"><h3>${t}</h3>${list(a)}</div>` : '';
    $('#finance').innerHTML = head('Financial Clarity', 'Your budget decides the plan. Drag it to see what opens up.') + `<div class="grid">
      <div class="card money s6 dialbox"><p>Monthly learning budget</p><span class="dialval"></span>
        <input type="range" min="0" max="3000" step="100" value="${Math.min(b, 3000)}" aria-label="Monthly learning budget">
        <ol class="trail">${trailHTML()}</ol><br><button class="btn small amberbtn" id="updBudget">Apply to my plan</button></div>
      <div class="card money s6"><h3>Estimated spend</h3><div class="num">INR ${f.monthlyEstimate || 0}<small> / month</small></div>
        <div class="bar amberbar" style="margin-top:14px"><i style="width:${Math.min(100, (f.monthlyEstimate || 0) / Math.max(b, 1) * 100)}%"></i></div>
        <p>${b < 500 ? 'Your plan uses free resources, open-source tools and projects.' : 'Free options come first. Paid items are optional.'}</p>
        <h3 style="margin-top:18px">Free tools</h3>${tags(f.tools || [], 'good')}</div>
      ${sec('Free resources', f.free)}${sec('Affordable courses', f.affordable, 'money')}${sec('Optional premium', f.premium, 'money')}${sec('Scholarships', f.scholarships)}${sec('Affordable projects', f.projects)}${sec('Work and study balance', f.workStudy)}
    </div><p class="foot">Suggestions only, with no guarantee of jobs or income.</p>`;
    bindDial($('.dialbox'));
  },
  progress() {
    const pr = progress();
    $('#progress').innerHTML = head('Progress tracker', 'Every ticked task lights up a square.') + `<div class="grid">
      <div class="card s4 center"><h3>Overall</h3>${ring(pr.pct, 'var(--teal)')}<p>${pr.done} of ${pr.total} tasks</p></div>
      <div class="card s8"><h3>Week by week</h3><div class="cells">${(S.roadmap || []).map(w => `<small>Week ${w.week}</small>` + w.tasks.map((t, i) => `<div class="cell ${S.done['w' + w.week + 't' + i] ? 'on' : ''}"></div>`).join('')).join('')}</div></div></div>`;
  }
};

// ---------- Actions inside generated pages ----------
document.addEventListener('change', e => {
  if (e.target.dataset.task) { S.done[e.target.dataset.task] = e.target.checked; save(); e.target.closest('.task').classList.toggle('done', e.target.checked); if (RENDER.roadmap && !$('#roadmap').hidden) RENDER.roadmap(); }
});
document.addEventListener('click', async e => {
  if (e.target.dataset.choose) { S.profile.career = e.target.dataset.choose; S.done = {}; save(); await generateAll(); go('dashboard'); }
  if (e.target.id === 'updBudget') {
    const v = $('.dialbox input[type=range]').value; S.profile.budget = +v; save();
    showMsg('<span class="spin"></span>Updating your plan...');
    S.finance = await getAI('finance'); S.roadmap = (await getAI('roadmap')).weeks; S.done = {}; save();
    go('finance'); showMsg('Plan updated for INR ' + v + ' a month.');
  }
});

// ---------- Start ----------
fetch('/api/status').then(r => r.json()).then(d => { demoMode = d.demo; }).catch(() => { demoMode = true; })
  .finally(() => { const b = $('#banner'); b.hidden = !demoMode; b.textContent = 'Demo mode: sample data. Add a Gemini API key to .env for live AI.'; });
go('landing');
