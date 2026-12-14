(function () {
  'use strict';
  const E = window.BriefEngine, AI = window.BriefAI, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9), now = () => Date.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'briefready.db.v2';
  let DB = { users: [], projects: [], session: null }, mem = null;
  try { DB = JSON.parse(localStorage.getItem(KEY)) || DB; } catch (e) { if (mem) DB = mem; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { mem = DB; } };
  const UI = { tab: 'review', pid: null, filter: 'all' };
  const me = () => DB.users.find(u => u.email === DB.session);
  const proj = () => DB.projects.find(p => p.id === UI.pid);
  const ST = { confirmed: 'Confirmed', unclear: 'Unclear', missing: 'Missing' };
  const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; $('#toasts').append(t); if (window.gsap) gsap.fromTo(t, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .3 }); setTimeout(() => { window.gsap ? gsap.to(t, { opacity: 0, duration: .3, onComplete: () => t.remove() }) : t.remove(); }, 2600); };
  const copy = (txt, msg) => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).catch(() => { const a = document.createElement('textarea'); a.value = txt; document.body.append(a); a.select(); try { document.execCommand('copy'); } catch (e) {} a.remove(); }).then(() => toast(msg || 'Copied'), () => toast(msg || 'Copied')); };
  async function hash(s) { try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('br:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { let h = 5381; for (const c of 'br:' + s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h; } }

  /* ---------- project helpers ---------- */
  const counts = p => { const c = { confirmed: 0, unclear: 0, missing: 0 }; p.items.forEach(i => c[i.status]++); c.total = p.items.length; c.pct = c.total ? Math.round(c.confirmed / c.total * 100) : 0; return c; };
  const bar = c => `<div class="pbar"><i class="c" data-w="${c.total ? c.confirmed / c.total * 100 : 0}"></i><i class="u" data-w="${c.total ? c.unclear / c.total * 100 : 0}"></i><i class="m" data-w="${c.total ? c.missing / c.total * 100 : 0}"></i></div>`;
  const log = (p, t) => { p.log = p.log || []; p.log.push({ t: now(), by: me() ? me().name : '?', m: t }); };
  function buildVague(text, local, extra) {
    const merged = E.groupVague(local.concat(extra || []).sort((a, b) => a.start - b.start));
    return merged;
  }
  async function makeProject(name, text, useAI) {
    const a = E.analyze(text); let items = a.items, extra = [], ai = { used: false };
    if (useAI && AI.enabled()) {
      try { const r = await AI.analyze(text, a); items = r.items; extra = r.vagueExtra; ai = { used: true, model: r.model, dropped: r.dropped }; }
      catch (e) { ai = { used: false, error: e.message }; toast('AI unavailable: ' + e.message + '. Used built-in analyzer.'); }
    }
    return { id: uid(), owner: me().email, ownerName: me().name, name: name || text.split(/\s+/).slice(0, 5).join(' '), request: text, type: a.type, items, vague: buildVague(text, a.vague, extra), stage: 'draft', chat: [], manual: {}, checks: {}, ai, created: now(), log: [] };
  }
  function visible() { const u = me(); return DB.projects.filter(p => u.role === 'client' ? p.owner === u.email : p.stage === 'sent'); }
  function briefText(p) {
    const c = counts(p); let o = `# ${p.name}\nDraft brief · ${c.confirmed}/${c.total} details confirmed · AI-assisted, human-confirmed\n\n`;
    p.items.forEach(i => { const v = p.manual[i.key] != null && p.manual[i.key] !== '' ? p.manual[i.key] : (i.status === 'confirmed' ? i.value : ''); o += `## ${i.label}\n${v || 'To be confirmed'}\n\n`; });
    const d = p.vague.filter(v => v.def); if (d.length) o += '## Definitions\n' + d.map(v => `- ${v.term}: ${v.def}`).join('\n') + '\n\n';
    return o + `## Original request\n> ${p.request.replace(/\n/g, '\n> ')}\n`;
  }
  const qText = p => { const q = E.questions(p.items, p.vague); return `Hi! Before I start "${p.name}", a few quick questions:\n\n` + q.map((x, i) => `${i + 1}. [P${x.p}] ${x.text}`).join('\n'); };
  const rmText = p => E.roadmap(p.items).map(ph => ph.name + '\n' + ph.tasks.map(t => `  [${t.ready ? 'ready' : 'blocked'}] ${t.title}${t.ready ? '' : ' (needs: ' + t.needs.join(', ') + ')'}`).join('\n')).join('\n\n');

  /* ---------- landing & auth ---------- */
  function landingAnim() {
    if (!window.gsap || reduce) return; gsap.registerPlugin(ScrollTrigger);
    gsap.from('#hl', { opacity: 0, y: 10, duration: .8 });
    gsap.from('#h1 .w', { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: .14, delay: .1 });
    gsap.from('.hero .lead,.hero .row', { opacity: 0, y: 24, duration: .9, delay: .7, stagger: .12 });
    gsap.from('.ghost', { scale: .7, opacity: 0, duration: 1.6, ease: 'power3.out', stagger: .2 });
    gsap.to('.ghost', { yPercent: 18, scrollTrigger: { trigger: '.hero', scrub: true, start: 'top top', end: 'bottom top' } });
    $$('.rv').forEach((el, i) => gsap.from(el, { opacity: 0, y: 36, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }, delay: (i % 6) * .05 }));
    $$('.cols,.steps').forEach(el => gsap.from(el, { scrollTrigger: { trigger: el, start: 'top 85%' }, clipPath: 'inset(0 100% 0 0)', duration: 1, ease: 'power3.inOut', clearProps: 'clipPath' }));
    $$('.sec h2').forEach(el => gsap.from(el, { opacity: 0, y: 30, duration: .9, scrollTrigger: { trigger: el, start: 'top 88%' } }));
    addEventListener('scroll', () => $('#nav').classList.toggle('st', scrollY > 10), { passive: true });
  }
  let mode = 'login', role = 'client';
  function setMode(m) { mode = m; const s = m === 'signup'; $('#at').textContent = s ? 'Create account' : 'Sign in'; $('#as').textContent = s ? 'Start turning vague requests into clear briefs.' : 'Welcome back.'; $('#nmw').hidden = $('#rlw').hidden = !s; $('#ab').textContent = s ? 'Create account' : 'Sign in'; $('#asw').textContent = s ? 'I already have an account' : 'Create an account'; $('#ae2').textContent = ''; $('#ap').autocomplete = s ? 'new-password' : 'current-password'; }
  function showAuth(m) { document.body.classList.add('auth'); setMode(m); if (window.gsap) { gsap.fromTo('#auth', { opacity: 0 }, { opacity: 1, duration: .4 }); gsap.fromTo('.form form > *', { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: .05, duration: .5, delay: .1 }); gsap.fromTo('.aside .bar i', { width: 0 }, { width: '70%', duration: 2, ease: 'power2.out' }); } }
  function enterApp() { document.body.classList.remove('auth'); document.body.classList.add('app'); UI.pid = null; UI.tab = 'review'; render(true); }
  async function login(email, pass) { const u = DB.users.find(x => x.email === email.toLowerCase()); if (!u || u.h !== await hash(pass)) return 'Incorrect email or password.'; DB.session = u.email; save(); enterApp(); }
  async function signup(name, email, pass, r) { email = email.toLowerCase(); if (DB.users.some(x => x.email === email)) return 'An account with this email already exists.'; DB.users.push({ email, name: name || email.split('@')[0], role: r, h: await hash(pass) }); DB.session = email; save(); enterApp(); toast('Welcome to BriefReady'); }
  async function demo(r) {
    const email = r === 'builder' ? 'builder@briefready.app' : 'demo@briefready.app';
    if (!DB.users.some(u => u.email === email)) { DB.users.push({ email, name: r === 'builder' ? 'Demo Builder' : 'Demo Client', role: r, h: await hash('demo123') }); }
    DB.session = email;
    if (!DB.projects.some(p => p.owner === 'demo@briefready.app')) {
      const cu = { email: 'demo@briefready.app', name: 'Demo Client' };
      const s = E.SAMPLES; const mk = async (i, stage) => { const a = E.analyze(s[i].text); const p = { id: uid(), owner: cu.email, ownerName: cu.name, name: s[i].name, request: s[i].text, type: a.type, items: a.items, vague: buildVague(s[i].text, a.vague), stage, chat: [], manual: {}, checks: {}, ai: { used: false }, created: now(), log: [{ t: now(), by: cu.name, m: 'Project created from pasted request' }] }; return p; };
      const a = await mk(1, 'sent'); a.chat.push({ by: 'client', n: 'Demo Client', t: now(), m: 'Hi! Brief attached. Happy to answer anything.' }); a.vague.forEach(v => { v.def = 'Soft colours, rounded shapes, like our menu card'; }); const dz = a.items.find(i => i.key === 'design'); if (dz) { dz.status = 'confirmed'; dz.value = 'modern = soft colours, rounded shapes, like our menu card'; }
      DB.projects.push(a, await mk(0, 'draft'), await mk(3, 'draft'));
    }
    save(); enterApp();
  }
  function bindAuth() {
    $('#asw').onclick = e => { e.preventDefault(); setMode(mode === 'login' ? 'signup' : 'login'); };
    $('#ademo').onclick = e => { e.preventDefault(); demo('client'); };
    const bl = document.createElement('a'); bl.href = '#'; bl.textContent = 'Demo as builder'; bl.onclick = e => { e.preventDefault(); demo('builder'); }; $('#ademo').after(document.createTextNode(' · '), bl);
    $$('#ar button').forEach(b => b.onclick = () => { role = b.dataset.r; $$('#ar button').forEach(x => x.classList.toggle('on', x === b)); });
    $('#af').onsubmit = async e => { e.preventDefault(); $('#ab').disabled = true; const err = mode === 'login' ? await login($('#ae').value.trim(), $('#ap').value) : await signup($('#an').value.trim(), $('#ae').value.trim(), $('#ap').value, role); $('#ab').disabled = false; if (err) { $('#ae2').textContent = err; if (window.gsap) gsap.fromTo('#af', { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,.3)' }); } };
    $$('[data-open]').forEach(a => a.onclick = e => { e.preventDefault(); const t = a.dataset.open; if (t === 'home') { document.body.classList.remove('auth'); } else showAuth(t); });
  }

  /* ---------- app render ---------- */
  function render(anim) {
    const u = me(); if (!u) { document.body.classList.remove('app'); return; }
    const p = proj();
    $('#app').innerHTML = `<div class="top"><a class="logo" href="#" data-a="home"><i></i>BriefReady</a><span class="pill">${u.role}</span><span class="sp"></span><span class="who">${esc(u.name)}</span>
      <button class="btn sm g" data-a="ai">${AI.enabled() ? '● Gemini on' : '○ Gemini key'}</button><button class="btn sm g" data-a="out">Sign out</button></div>
      <div class="body" id="body"><div class="view">${p ? projectView(p, u) : dash(u)}</div></div>`;
    afterRender(anim);
  }
  function afterRender(anim) {
    if (!window.gsap) { $$('[data-w]').forEach(e => e.style.width = e.dataset.w + '%'); return; }
    $$('[data-w]').forEach(e => gsap.to(e, { width: e.dataset.w + '%', duration: reduce ? 0 : 1, ease: 'power3.out', delay: .1 }));
    $$('[data-n]').forEach(e => { const n = +e.dataset.n, o = { v: 0 }; gsap.to(o, { v: n, duration: reduce ? 0 : 1, onUpdate: () => e.textContent = Math.round(o.v) + (e.dataset.s || '') }); });
    if (anim && !reduce) { gsap.from('.view > *', { opacity: 0, y: 18, duration: .6, stagger: .06, ease: 'power3.out' }); gsap.from('.card,.chk,.ph,.q', { opacity: 0, y: 14, duration: .5, stagger: .04, delay: .15, clearProps: 'all' }); }
    const t = $('.tabs .on'); if (t) { const k = $('.tabs .ink'); gsap.to(k, { x: t.offsetLeft, width: t.offsetWidth, duration: anim ? 0 : .35, ease: 'power3.out' }); }
  }
  function dash(u) {
    const ps = visible(), all = ps.map(counts), open = all.reduce((a, c) => a + c.unclear + c.missing, 0), avg = all.length ? Math.round(all.reduce((a, c) => a + c.pct, 0) / all.length) : 0;
    return `<div class="hd"><div><span class="lbl mono sm mut">${u.role === 'client' ? 'Your projects' : 'Incoming briefs'}</span><h1>${u.role === 'client' ? 'Projects' : 'Briefs from clients'}</h1></div><div class="a">${u.role === 'client' ? '<button class="btn pri" data-a="new">New project</button>' : ''}</div></div>
    <div class="stats"><div><b data-n="${ps.length}">0</b><span>Projects</span></div><div><b data-n="${open}">0</b><span>Open details</span></div><div><b data-n="${ps.filter(p => p.stage === 'draft').length}">0</b><span>Drafts</span></div><div><b data-n="${avg}" data-s="%">0</b><span>Avg. confirmed</span></div></div>
    <div class="pg">${ps.map(p => { const c = counts(p); return `<div class="card cl" data-a="open" data-id="${p.id}"><div class="row"><h3 style="margin:0">${esc(p.name)}</h3><span class="badge" style="margin-left:auto">${p.stage === 'sent' ? 'With builder' : 'Draft'}</span></div><p class="mut sm" style="margin:.4rem 0 1rem">${c.confirmed} of ${c.total} confirmed · ${c.unclear} unclear · ${c.missing} missing</p>${bar(c)}<p class="mono sm" style="margin:.7rem 0 0">${c.pct}%</p></div>`; }).join('') || `<div class="empty" style="grid-column:1/-1">${u.role === 'client' ? 'No projects yet. Create one by pasting a client request.' : 'Nothing here yet. Briefs appear once a client sends them. Tip: use “Demo as client”, send a project, then sign in as builder.'}</div>`}</div>`;
  }
  const TABS = [['review', 'Review'], ['brief', 'Brief'], ['questions', 'Questions'], ['roadmap', 'Roadmap'], ['chat', 'Chat'], ['history', 'History']];
  function projectView(p, u) {
    const c = counts(p), cl = u.role === 'client', openV = p.vague.filter(v => !v.def && !v.dismissed).length;
    const acts = cl ? (p.stage === 'draft' ? `<button class="btn pri" data-a="send">Send to builder</button>` : `<span class="badge">With builder</span>`) + `<button class="btn dng sm" data-a="del">Delete</button>` : `<button class="btn pri" data-a="nudge">Nudge client</button>`;
    return `<div class="hd"><div><a href="#" class="mono sm mut" data-a="home">← All projects</a><h1 style="margin-top:.4rem">${esc(p.name)}</h1></div><div class="a">${acts}</div></div>
    <div class="pbig"><div class="t"><b data-n="${c.pct}" data-s="%">0</b><span class="mut">of the brief is confirmed${p.ai && p.ai.used ? ' · AI-assisted (' + esc(p.ai.model) + ')' : ''}</span></div>${bar(c)}
    <div class="lg"><span style="--c:var(--acc)">${c.confirmed} confirmed</span><span style="--c:#f5b942">${c.unclear} unclear</span><span style="--c:#d1d5db">${c.missing} missing</span><span style="--c:var(--bad)">${openV} vague term${openV === 1 ? '' : 's'} open</span></div></div>
    <div class="tabs">${TABS.map(([k, l]) => `<button data-a="tab" data-t="${k}" class="${UI.tab === k ? 'on' : ''}">${l}</button>`).join('')}<span class="ink"></span></div>
    ${({ review, brief, questions, roadmap, chat, history })[UI.tab](p, u)}`;
  }
  function review(p, u) {
    const items = p.items.filter(i => UI.filter === 'all' || i.status === UI.filter);
    return `<div class="split"><div class="orig"><h3 style="font-size:1.05rem">Original request</h3><div class="txt">${E.highlight(p.request, p.items, p.vague)}</div>
      <div class="lg"><span style="--c:#86efac">Confirmed</span><span style="--c:#fcd34d">Unclear</span><span style="--c:#fca5a5">Vague term</span></div>
      <div class="row" style="margin-top:.8rem"><button class="btn sm g" data-a="edit">Edit request</button><button class="btn sm g" data-a="rerun">${AI.enabled() ? 'Re-analyze with AI' : 'Re-analyze'}</button></div></div>
    <div><div class="note">AI-assisted <b>draft</b>. Items quote the request; anything not stated stays <b>missing</b> until a person answers.${p.ai && p.ai.dropped ? ` ${p.ai.dropped} AI item(s) without a verifiable quote were rejected.` : ''}</div>
    ${p.vague.length ? `<h3 style="font-size:1.05rem">Vague terms</h3>${p.vague.map(v => vcard(v, p)).join('')}` : ''}
    <div class="fil">${['all', 'confirmed', 'unclear', 'missing'].map(f => `<button data-a="fil" data-f="${f}" class="${UI.filter === f ? 'on' : ''}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div>
    ${items.map(i => chk(i)).join('') || '<div class="empty">Nothing in this filter.</div>'}
    ${u.role === 'builder' ? `<div class="card" style="margin-top:1rem"><h3 style="font-size:1rem">Add your own question</h3><div class="row"><input class="f" id="xq" placeholder="e.g. Do you need analytics?" style="flex:1"><button class="btn sm" data-a="addq">Add</button></div></div>` : ''}</div></div>`;
  }
  const vcard = (v, p) => `<div class="vc ${v.def || v.dismissed ? 'done' : ''}" data-ref="${v.id}"><div class="r"><span class="t">“${esc(v.term)}”</span><span class="badge">${v.count}×</span>${v.def ? '<span class="badge" style="color:var(--ok)">Defined</span>' : v.dismissed ? '<span class="badge">Dismissed</span>' : ''}</div><p class="sm mut" style="margin:.3rem 0">${esc(v.why)}</p>${v.def ? `<p class="sm" style="margin:0"><b>Definition:</b> ${esc(v.def)} <a href="#" data-a="undef" data-id="${v.id}">undo</a></p>` : v.dismissed ? `<a class="sm" href="#" data-a="undef" data-id="${v.id}">undo</a>` : `<p class="sm" style="margin:0 0 .4rem">${esc(v.q)}</p><div class="r"><input class="f" data-vin="${v.id}" placeholder="Your definition…" style="flex:1"><button class="btn sm" data-a="def" data-id="${v.id}">Define</button><button class="btn sm g" data-a="dis" data-id="${v.id}">Not vague</button></div>`}</div>`;
  const chk = i => `<div class="chk ${i.status}" data-ref="${i.id}"><div class="r"><span class="dot s-${i.status}"></span><h4>${esc(i.label)}</h4>${i.custom ? '<span class="badge">Builder</span>' : ''}<select data-a="st" data-id="${i.id}">${Object.keys(ST).map(k => `<option value="${k}" ${k === i.status ? 'selected' : ''}>${ST[k]}</option>`).join('')}</select></div>
    ${i.quote ? `<div class="cite">“${esc(i.quote)}”</div>` : ''}<div class="why">${esc(i.source === 'ai' || !i.source ? i.why : 'Edited by ' + i.source)}</div>
    <input class="f" data-vi="${i.id}" value="${esc(i.value)}" placeholder="${i.status === 'confirmed' ? '' : 'Type the answer to confirm…'}">${i.status !== 'confirmed' ? `<div class="ask">Ask: ${esc(i.ask)}</div>` : ''}</div>`;
  function brief(p, u) {
    const c = counts(p), conf = p.items.filter(i => i.status === 'confirmed');
    const chks = []; p.items.filter(i => i.status === 'confirmed' && ['pages', 'features', 'deliverables'].includes(i.key)).forEach(i => i.value.split(/,\s*|;\s*/).forEach(x => x && chks.push(x)));
    const done = chks.filter(x => p.checks[x]).length;
    return `<div class="row" style="margin-bottom:1rem"><button class="btn sm" data-a="cpb">Copy brief</button><button class="btn sm g" data-a="dlb">Download .md</button><button class="btn sm g" data-a="prt">Export PDF</button></div>
    <div class="brief"><span class="mono sm mut">DRAFT · ${c.confirmed}/${c.total} confirmed · AI-assisted, human-confirmed</span><h1>${esc(p.name)}</h1>
    ${p.items.map(i => { const m = p.manual[i.key], v = m != null && m !== '' ? m : (i.status === 'confirmed' ? i.value : ''); return `<div class="bs"><h4><span class="dot s-${i.status}"></span>${esc(i.label)}</h4><textarea class="f t2 ${v ? '' : 'tb'}" data-bk="${i.key}" placeholder="To be confirmed">${esc(v)}</textarea></div>`; }).join('')}
    ${chks.length ? `<div class="bs"><h4>Deliverables checklist <span class="badge">${done}/${chks.length}</span></h4>${chks.map(x => `<label style="display:flex;gap:.6rem;padding:.25rem 0"><input type="checkbox" data-ck="${esc(x)}" ${p.checks[x] ? 'checked' : ''}>${esc(x)}</label>`).join('')}</div>` : ''}
    <div class="bs"><h4>Original request</h4><p class="mut sm" style="margin-top:.4rem">${esc(p.request)}</p></div></div>`;
  }
  function questions(p, u) {
    const q = E.questions(p.items, p.vague);
    return `<div class="row" style="margin-bottom:1rem"><button class="btn sm" data-a="cpq">Copy all questions</button>${u.role === 'builder' ? '<button class="btn sm g" data-a="sendq">Send to client in chat</button>' : ''}</div>` + (q.length ? q.map((x, i) => `<div class="q"><span class="p">P${x.p}</span><div><b>${esc(x.label)}</b><br>${esc(x.text)}</div></div>`).join('') : '<div class="empty">No open questions. Every detail is confirmed.</div>');
  }
  function roadmap(p) {
    const ph = E.roadmap(p.items), all = ph.flatMap(x => x.tasks), rd = all.filter(t => t.ready).length;
    return `<div class="note">Built automatically from <b>confirmed</b> details only. Blocked tasks show what is needed. <b>${rd}/${all.length}</b> tasks are ready.</div><div class="pbar" style="height:8px;margin-bottom:1.2rem"><i class="c" data-w="${all.length ? rd / all.length * 100 : 0}"></i></div>
    <div class="row" style="margin-bottom:1rem"><button class="btn sm" data-a="cpr">Copy roadmap</button></div>
    ${ph.map(x => { const r = x.tasks.filter(t => t.ready).length; return `<div class="ph"><div class="h"><h3>${esc(x.name)}</h3><span class="mono sm mut">${r}/${x.tasks.length}</span><div class="pbar"><i class="c" data-w="${x.tasks.length ? r / x.tasks.length * 100 : 0}"></i></div></div>${x.tasks.map(t => `<div class="tk ${t.ready ? 'r' : 'b'}"><span class="s">${t.ready ? 'READY' : 'BLOCKED'}</span><div>${esc(t.title)}${t.ready ? '' : `<small>Needs: ${esc(t.needs.join(', '))}</small>`}</div></div>`).join('')}</div>`; }).join('')}`;
  }
  const chat = (p, u) => `<div style="max-width:720px"><div class="msgs" id="msgs">${p.chat.map(m => `<div class="msg ${m.by}"><small>${esc(m.n)} · ${new Date(m.t).toLocaleString()}</small>${esc(m.m)}</div>`).join('') || '<div class="empty">No messages yet.</div>'}</div><div class="row"><input class="f" id="cm" placeholder="Message as ${u.role}…" style="flex:1"><button class="btn sm" data-a="say">Send</button></div></div>`;
  const history = p => `<div style="border-left:1px solid var(--line);padding-left:1.2rem;max-width:720px">${(p.log || []).slice().reverse().map(e => `<div style="padding:.5rem 0"><span class="mono sm mut">${new Date(e.t).toLocaleString()} · ${esc(e.by)}</span><br>${esc(e.m)}</div>`).join('') || '<div class="empty">No history.</div>'}</div>`;

  /* ---------- modals ---------- */
  function modal(html, onMount) { const m = document.createElement('div'); m.className = 'mb'; m.innerHTML = `<div class="md">${html}</div>`; document.body.append(m); m.onclick = e => { if (e.target === m) close(); }; const close = () => { window.gsap ? gsap.to(m, { opacity: 0, duration: .2, onComplete: () => m.remove() }) : m.remove(); }; m.close = close; if (window.gsap) { gsap.from(m, { opacity: 0, duration: .25 }); gsap.from(m.firstChild, { y: 24, duration: .4, ease: 'power3.out' }); } onMount && onMount(m); return m; }
  function newModal() {
    modal(`<h3>New project</h3><p class="mut sm">Paste the client’s request. ${AI.enabled() ? 'Gemini will extract details.' : 'Uses the built-in analyzer (add a Gemini key for AI).'}</p>
      <label class="fl mono sm mut">Project name (optional)</label><input class="f" id="nn"><label class="fl mono sm mut" style="margin-top:1rem;display:block">Client request</label><textarea class="f" id="nt" placeholder="e.g. Build a modern website quickly."></textarea>
      <div class="row" style="margin:.6rem 0 1rem">${E.SAMPLES.map((s, i) => `<button class="btn sm g" data-s="${i}">${esc(s.name)}</button>`).join('')}</div><div class="row"><button class="btn pri" id="ngo">Analyze</button><button class="btn g" id="nx">Cancel</button><span id="nsp"></span></div>`, m => {
      $$('[data-s]', m).forEach(b => b.onclick = () => { const s = E.SAMPLES[b.dataset.s]; $('#nt').value = s.text; $('#nn').value = s.name; });
      $('#nx').onclick = m.close;
      $('#ngo').onclick = async () => { const t = $('#nt').value.trim(); if (t.length < 8) return toast('Paste a request first'); $('#ngo').disabled = true; $('#nsp').innerHTML = '<span class="spin"></span> Analyzing…'; const p = await makeProject($('#nn').value.trim(), t, true); log(p, 'Project created' + (p.ai.used ? ' with AI analysis' : '')); DB.projects.push(p); save(); m.close(); UI.pid = p.id; UI.tab = 'review'; render(true); toast('Checklist ready'); };
    });
  }
  function aiModal() {
    modal(`<h3>Gemini AI</h3><p class="mut sm">Paste a Gemini API key from Google AI Studio to let AI extract details. The key stays in this browser and is sent only to Google. If a call fails, the built-in analyzer is used.</p>
    <label class="fl mono sm mut">API key</label><input class="f" id="gk" type="password" placeholder="AIza…" value="${esc(AI.getKey())}" autocomplete="off">
    <label class="fl mono sm mut" style="display:block;margin-top:1rem">Model</label><select class="f" id="gm">${AI.MODELS.map(x => `<option ${x === AI.getModel() ? 'selected' : ''}>${x}</option>`).join('')}</select>
    <p class="sm mut" style="margin-top:1rem">Safety: AI answers must quote your request verbatim; unverifiable items are marked missing.</p>
    <div class="row"><button class="btn pri" id="gs">Save</button><button class="btn g" id="gt">Test key</button>${AI.enabled() ? '<button class="btn dng" id="gr">Remove</button>' : ''}<span id="gsp" class="sm"></span></div>`, m => {
      $('#gs').onclick = () => { AI.setKey($('#gk').value); AI.setModel($('#gm').value); m.close(); render(); toast(AI.enabled() ? 'Gemini key saved' : 'Key removed'); };
      $('#gt').onclick = async () => { AI.setKey($('#gk').value); AI.setModel($('#gm').value); $('#gsp').innerHTML = '<span class="spin"></span>'; try { const a = E.analyze('Build a modern website quickly.'); await AI.analyze('Build a modern website quickly.', a); $('#gsp').textContent = '✓ Works'; } catch (e) { $('#gsp').textContent = '✗ ' + e.message; } };
      const r = $('#gr'); if (r) r.onclick = () => { AI.setKey(''); m.close(); render(); toast('Key removed'); };
    });
  }
  function editModal(p) {
    modal(`<h3>Edit request</h3><textarea class="f" id="et">${esc(p.request)}</textarea><p class="sm mut">Re-analysis keeps answers you or the builder entered.</p><div class="row"><button class="btn pri" id="eg">Save &amp; re-analyze</button><button class="btn g" id="ex">Cancel</button></div>`, m => { $('#ex').onclick = m.close; $('#eg').onclick = async () => { p.request = $('#et').value.trim(); m.close(); await rerun(p); }; });
  }
  async function rerun(p) {
    toast('Re-analyzing…'); const n = await makeProject(p.name, p.request, true);
    const keep = p.items.filter(i => i.source && i.source !== 'ai' && !i.custom); n.items.forEach((i, ix) => { const o = keep.find(k => k.key === i.key); if (o) n.items[ix] = o; }); p.items.filter(i => i.custom).forEach(i => n.items.push(i));
    n.vague.forEach(v => { const o = p.vague.find(x => x.term === v.term); if (o) { v.def = o.def; v.dismissed = o.dismissed; } });
    p.items = n.items; p.vague = n.vague; p.ai = n.ai; p.type = n.type; log(p, 'Request re-analyzed'); save(); render(); toast('Updated');
  }
  function notifyEdit(p, what) { log(p, what); }

  /* ---------- events ---------- */
  document.addEventListener('click', async e => {
    const mk = e.target.closest('mark.hl'); if (mk) { const el = $(`[data-ref="${mk.dataset.ref}"]`, $('#app')); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('fl'); setTimeout(() => el.classList.remove('fl'), 1400); } return; }
    const t = e.target.closest('[data-a]'); if (!t || !$('#app').contains(t)) return; const a = t.dataset.a, p = proj(), u = me(); if (t.tagName === 'A') e.preventDefault();
    if (a === 'home') { UI.pid = null; render(true); }
    else if (a === 'out') { DB.session = null; save(); document.body.classList.remove('app'); location.hash = ''; scrollTo(0, 0); }
    else if (a === 'new') newModal(); else if (a === 'ai') aiModal();
    else if (a === 'open') { UI.pid = t.dataset.id; UI.tab = 'review'; UI.filter = 'all'; render(true); }
    else if (a === 'tab') { UI.tab = t.dataset.t; render(); if (window.gsap && !reduce) gsap.from('.view .split,.view .brief,.view .ph,.view .q,.view .msgs', { opacity: 0, y: 14, duration: .45, stagger: .04, clearProps: 'all' }); }
    else if (a === 'fil') { UI.filter = t.dataset.f; render(); }
    else if (a === 'def') { const v = p.vague.find(x => x.id === t.dataset.id), val = $(`[data-vin="${v.id}"]`).value.trim(); if (!val) return toast('Write a definition first'); v.def = val; const it = p.items.find(i => i.key === v.cat && i.status === 'unclear'); if (it) { it.status = 'confirmed'; it.value = v.term + ' = ' + val; it.source = u.role; } notifyEdit(p, `Defined “${v.term}”: ${val}`); save(); render(); toast('Defined'); }
    else if (a === 'dis') { p.vague.find(x => x.id === t.dataset.id).dismissed = true; notifyEdit(p, 'Marked a term as not vague'); save(); render(); }
    else if (a === 'undef') { const v = p.vague.find(x => x.id === t.dataset.id); v.def = ''; v.dismissed = false; save(); render(); }
    else if (a === 'send') { const open = p.vague.filter(v => !v.def && !v.dismissed); if (open.length) { toast(`Define ${open.length} vague term${open.length > 1 ? 's' : ''} first`); UI.tab = 'review'; render(); const el = $('.vc:not(.done)'); if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); gsap && gsap.fromTo(el, { x: -8 }, { x: 0, duration: .6, ease: 'elastic.out(1,.3)' }); } return; } const c = counts(p); if (c.missing && !confirm(`${c.missing} detail(s) are still missing and will be marked “To be confirmed”. Send anyway?`)) return; p.stage = 'sent'; log(p, 'Sent to builder'); p.chat.push({ by: 'client', n: u.name, t: now(), m: 'Brief sent to builder.' }); save(); render(); toast('Sent to builder'); }
    else if (a === 'nudge') { const c = counts(p), n = c.unclear + c.missing; p.chat.push({ by: 'builder', n: u.name, t: now(), m: n ? `Reminder: ${n} checklist item(s) are still open. Please complete them so I can start.` : 'All details are confirmed. Thank you!' }); log(p, 'Builder nudged the client'); save(); UI.tab = 'chat'; render(); toast('Reminder sent'); }
    else if (a === 'del') { if (confirm('Delete this project and its data?')) { DB.projects = DB.projects.filter(x => x !== p); UI.pid = null; save(); render(true); toast('Deleted'); } }
    else if (a === 'edit') editModal(p); else if (a === 'rerun') rerun(p);
    else if (a === 'addq') { const v = $('#xq').value.trim(); if (!v) return; p.items.push({ id: 'c_' + uid(), key: 'c_' + uid(), label: v.length > 60 ? v.slice(0, 57) + '…' : v, group: 'Builder', p: 2, status: 'missing', value: '', evidence: [], quote: '', why: 'Question added by builder.', ask: v, source: 'builder', custom: true }); log(p, 'Builder added a question: ' + v); p.chat.push({ by: 'builder', n: u.name, t: now(), m: 'Added a new question: ' + v }); save(); render(); }
    else if (a === 'cpb') copy(briefText(p), 'Brief copied'); else if (a === 'cpq') copy(qText(p), 'Questions copied'); else if (a === 'cpr') copy(rmText(p), 'Roadmap copied');
    else if (a === 'dlb') { const b = new Blob([briefText(p)], { type: 'text/markdown' }), l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = p.name.replace(/[^\w-]+/g, '_') + '_brief.md'; l.click(); }
    else if (a === 'prt') print();
    else if (a === 'sendq') { p.chat.push({ by: 'builder', n: u.name, t: now(), m: qText(p) }); save(); UI.tab = 'chat'; render(); toast('Sent'); }
    else if (a === 'say') say();
  });
  function say() { const i = $('#cm'), v = i && i.value.trim(), p = proj(), u = me(); if (!v) return; p.chat.push({ by: u.role, n: u.name, t: now(), m: v }); save(); render(); const m = $('#msgs'); if (m) m.scrollTop = 1e9; }
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'cm') say(); });
  document.addEventListener('change', e => {
    const t = e.target, p = proj(), u = me(); if (!p || !u || !$('#app').contains(t)) return;
    if (t.dataset.a === 'st') { const i = p.items.find(x => x.id === t.dataset.id); notifyEdit(p, `${u.name} set “${i.label}” to ${t.value}`); i.status = t.value; i.source = u.role; if (t.value !== 'confirmed') i.value = i.value; save(); render(); }
    else if (t.dataset.vi) { const i = p.items.find(x => x.id === t.dataset.vi), v = t.value.trim(); if (v === i.value) return; notifyEdit(p, `${u.name} edited “${i.label}”: ${v || '(cleared)'}`); i.value = v; i.source = u.role; if (v && i.status !== 'confirmed') { i.status = 'confirmed'; toast('Answer saved, marked confirmed'); } if (!v && i.status === 'confirmed') i.status = 'missing'; if (p.stage === 'sent' && u.role === 'client') p.chat.push({ by: 'client', n: u.name, t: now(), m: `I updated “${i.label}”: ${v}` }); save(); render(); }
    else if (t.dataset.bk) { const k = t.dataset.bk, i = p.items.find(x => x.key === k), auto = i.status === 'confirmed' ? i.value : ''; if (t.value === auto) delete p.manual[k]; else p.manual[k] = t.value; notifyEdit(p, `${u.name} edited brief section “${i.label}”`); save(); t.classList.toggle('tb', !t.value); }
    else if (t.dataset.ck) { p.checks[t.dataset.ck] = t.checked; save(); render(); }
  });

  /* ---------- boot ---------- */
  bindAuth(); landingAnim();
  if (me()) enterApp();
  window.BriefApp = { DB: () => DB };
})();
