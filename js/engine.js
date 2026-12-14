/* BriefReady analysis engine.
   Deterministic, rule-based. It NEVER invents a requirement: every value comes from a quoted phrase in the
   request, or the item stays "missing" until a person answers. Output is a draft for people to confirm. */
(function (g) {
  'use strict';
  const N = '(?:\\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)';
  const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*';
  const WD = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|tonight|end of (?:the )?(?:day|week|month))';
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const uniq = a => [...new Set(a)];

  function m1(text, re) {
    const r = new RegExp(re.source, re.flags.replace('g', ''));
    const m = r.exec(text);
    return m ? { text: m[0], start: m.index, end: m.index + m[0].length, m } : null;
  }
  function mAll(text, re) {
    const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    const out = []; let m;
    while ((m = r.exec(text))) { if (!m[0]) { r.lastIndex++; continue; } out.push({ text: m[0], start: m.index, end: m.index + m[0].length, m }); }
    return out;
  }
  const ev = h => { let t = h.text, e = h.end; while (/[.,;:\s]$/.test(t)) { t = t.slice(0, -1); e--; } return { start: h.start, end: e, text: t }; };

  /* ---------- vague-term dictionary: [regex, linked item, why flagged, question to ask] ---------- */
  const VAGUE = [
    [/\bmodern\b/i, 'design', '"Modern" means something different to everyone, so a builder can only guess.', 'Which 2–3 websites or apps look "modern" to you, and what do you like about them?'],
    [/\b(?:trendy|sleek|stylish|fancy|cool|attractive|beautiful|pretty|eye-catching|catchy|engaging|fresh|innovative|creative|unique|premium|elegant|fun)\b/i, 'design', 'A taste word with no reference or measurable meaning.', 'Can you share an example (link or screenshot) of what this looks like to you?'],
    [/\b(?:clean|minimal(?:ist)?)\b/i, 'design', 'Style word: it could mean colours, spacing or the number of elements.', 'What does it mean here: few colours, lots of whitespace, fewer elements? Any example?'],
    [/\b(?:simple|basic|straightforward|lightweight)\b/i, 'pages', 'Does not say how many pages or features "simple" allows.', 'How many pages and features is "simple"? List what is in and what is out.'],
    [/\b(?:easy|user[- ]friendly|intuitive|seamless|smooth)\b/i, 'features', 'Not testable: easy for whom, to do what?', 'Who is the user, and what is the one task that must feel easy?'],
    [/\b(?:quickly|quick|fast|asap|a\.s\.a\.p|urgent(?:ly)?|immediately|rush(?:ed)?|soon|as soon as possible)\b/i, 'deadline', 'Speed words are not a date, so "quickly" can mean 2 days or 2 months.', 'What exact date (or number of days) do you need this by?'],
    [/\b(?:nice|good|great|best|awesome|amazing|perfect|high[- ]quality|professional|polished|top[- ]notch|world[- ]class)\b/i, 'dod', 'A quality word that cannot be checked at delivery.', 'How will you judge it is good enough? Give 2–3 checks you will accept.'],
    [/\b(?:scalable|robust|secure|flexible|optimi[sz]ed|future[- ]proof|performant)\b/i, 'dod', 'A technical quality with no measurable target.', 'What is the target (e.g. users, load time, what must be protected)?'],
    [/\b(?:niche|general public|everyone|anyone|all ages)\b/i, 'audience', 'Audience is too broad or undefined.', 'Who exactly is the primary user (age, role, location, need)?'],
    [/\b(?:cheap|affordable|low[- ]cost|reasonable|inexpensive|budget[- ]friendly)\b/i, 'budget', 'Price words are not an amount.', 'What is the budget or range you can commit to?'],
    [/\b(?:etc\.?|and so on|and more|stuff|things|something like|kind of|sort of|whatever|and the like)\b/i, 'features', 'Open-ended wording: the list never ends, so scope is unbounded.', 'Please list every item you mean. Anything not listed will be treated as out of scope.'],
    [/\b(?:a few|several|some|many|various|multiple|a couple of|lots of|a bunch of|numerous)\s+(\w+s)\b/i, null, 'A quantity word with no number.', 'What exact number do you mean?'],
    [/\b(?:standard|usual|normal|typical|regular)\b/i, null, 'Assumes the builder shares your idea of "standard".', 'What does standard look like here? Please give an example.']
  ];

  function findVague(text) {
    const out = [];
    VAGUE.forEach(([re, cat, why, q]) => {
      mAll(text, re).forEach(h => {
        let c = cat, term = h.text.trim().toLowerCase().replace(/\s+/g, ' ');
        if (!cat && h.m[1]) { const noun = h.m[1].toLowerCase(); c = /page|screen/.test(noun) ? 'pages' : /feature|function|option|tool/.test(noun) ? 'features' : null; }
        out.push({ term, start: h.start, end: h.end, cat: c, why, q });
      });
    });
    return out.sort((a, b) => a.start - b.start);
  }

  /* ---------- extractors ---------- */
  const DELIV = [
    [/\b(?:web ?site|web ?page|landing page|one[- ]page site|portfolio site)\b/i, 'Website'],
    [/\b(?:web app|web application|saas|platform|portal)\b/i, 'Web app'],
    [/\b(?:mobile app|android app|ios app|app)\b/i, 'Mobile app'],
    [/\b(?:online store|e-?commerce|web ?shop|online shop)\b/i, 'Online store'],
    [/\b(?:dashboard|admin panel)\b/i, 'Dashboard'],
    [/\blogo\b/i, 'Logo'], [/\b(?:brand(?:ing)? identity|brand kit|branding)\b/i, 'Brand identity'],
    [/\b(?:poster|flyer|brochure|banner|packaging)\b/i, 'Print/graphic design'],
    [/\b(?:ui|ux|ui\/ux)\s+design\b/i, 'UI/UX design'], [/\b(?:prototype|mock-?ups?|wireframes?)\b/i, 'Prototype / mockups'],
    [/\b(?:chat ?bot)\b/i, 'Chatbot'], [/\b(?:source code|documentation|api)\b/i, 'Code / docs'], [/\b(?:video|animation)\b/i, 'Video / animation'], [/\b(?:report|presentation|deck)\b/i, 'Report / deck']
  ];
  const PAGES = /\b(?:home(?:page)?|about(?: us)?|contact(?: us)?|services?|pricing|blog|gallery|portfolio|shop|menu|faq|login|sign ?up|dashboard|checkout|products?|team|testimonials|careers|events|booking|cart|reviews|news|projects|landing)\b(?= ?(?:page|screen|section|,|and|&|\/|\.|;|$))/i;
  const FEATURES = [
    [/\b(?:contact form|enquiry form|inquiry form|form)\b/i, 'Contact / enquiry form'], [/\b(?:online )?(?:booking|appointments?|reservations?|scheduling)\b/i, 'Booking / appointments'],
    [/\b(?:payments?|pay online|checkout|stripe|razorpay|paypal|upi)\b/i, 'Online payments'], [/\b(?:log ?in|sign ?up|sign ?in|authentication|user accounts?|register|registration)\b/i, 'Login / sign-up'],
    [/\b(?:shopping cart|cart|add to cart)\b/i, 'Shopping cart'], [/\b(?:search|filters?)\b/i, 'Search / filters'], [/\b(?:live chat|chat|messaging)\b/i, 'Chat / messaging'],
    [/\b(?:notifications?|reminders?|alerts?|push)\b/i, 'Notifications / reminders'], [/\b(?:admin(?: panel| dashboard)?|cms|content management)\b/i, 'Admin / CMS'],
    [/\b(?:blog)\b/i, 'Blog'], [/\b(?:newsletter|email signup|mailing list)\b/i, 'Newsletter'], [/\b(?:multi-?language|multilingual|translation|languages?)\b/i, 'Multi-language'],
    [/\b(?:analytics|insights|reports?)\b/i, 'Analytics / reports'], [/\b(?:reviews?|ratings?|testimonials)\b/i, 'Reviews / testimonials'], [/\b(?:google maps?|map|location)\b/i, 'Map / location'],
    [/\b(?:upload|file sharing|image upload)\b/i, 'File upload'], [/\b(?:seo|search engine)\b/i, 'SEO'], [/\b(?:responsive|mobile[- ]friendly|mobile first)\b/i, 'Responsive / mobile-friendly'],
    [/\b(?:dark mode)\b/i, 'Dark mode'], [/\b(?:gallery|slideshow|carousel)\b/i, 'Gallery'], [/\b(?:whatsapp|instagram feed|social (?:media )?(?:links|integration))\b/i, 'Social / WhatsApp integration'],
    [/\b(?:ai|chatgpt|gemini|recommendations?)\b/i, 'AI feature'], [/\b(?:inventory|orders?|order tracking)\b/i, 'Orders / inventory'], [/\b(?:to-?do|tasks?|progress|tracking|workouts?)\b/i, 'Tasks / progress tracking']
  ];
  const TECH = /\b(?:react(?: native)?|next\.?js|vue|angular|svelte|wordpress|shopify|wix|webflow|squarespace|laravel|django|flask|node(?:\.js)?|express|flutter|swift|kotlin|ios|android|php|python|html|firebase|supabase|postgres(?:ql)?|mysql|mongodb|tailwind|figma|java|spring)\b/i;
  const AUD = /\b(?:students?|parents|kids|children|customers?|visitors|patients|teachers|developers|freelancers|small business(?:es)?|startups|investors|employees|members|shoppers|tourists|women|men|seniors|gen ?z|millennials|b2b|b2c|audience|local residents|athletes|gym members|readers|diners|buyers|sellers)\b/i;
  const COLOR = /\b(?:red|blue|green|black|white|yellow|orange|purple|pink|teal|navy|gold|grey|gray|brown|beige|#[0-9a-f]{3,6})\b/i;

  function detectType(t) {
    if (/\b(?:web ?site|web ?page|landing page|online store|e-?commerce|portfolio site|web app|webshop)\b/i.test(t)) return 'web';
    if (/\b(?:mobile app|android|ios|\bapp\b)/i.test(t)) return 'app';
    if (/\b(?:logo|poster|flyer|brand(?:ing)?|banner|ui design|ux design|illustration|brochure|packaging)\b/i.test(t)) return 'design';
    return 'other';
  }

  const NOEV = { status: 'missing', value: '', evidence: [] };
  const mk = (status, value, evidence, note) => ({ status, value, evidence, note: note || '' });

  const CATS = [
    { key: 'deliverables', label: 'Deliverables', group: 'Scope', p: 1, ask: 'What exactly should be delivered (website, app, logo, source code, documentation)?',
      run(t) { const hits = []; DELIV.forEach(([re, label]) => { const h = m1(t, re); if (h) hits.push({ label, h }); });
        if (!hits.length) return NOEV; return mk('confirmed', uniq(hits.map(x => x.label)).join(', '), hits.map(x => ev(x.h))); } },
    { key: 'goal', label: 'Goal / purpose', group: 'Scope', p: 2, ask: 'What is this for, and what should it achieve for your business?',
      run(t) { const h = m1(t, /\b(?:to\s+(?:sell|showcase|promote|market|advertise|collect|generate|book|manage|track|attract|get|increase|launch|help|allow|let|enable|present|display|share|grow|reach|handle|accept)\b[^.!?\n,]*|(?:goal|purpose|objective|aim)\b[^.!?\n]*|so (?:that )?[^.!?\n,]*)/i);
        if (h) return mk('confirmed', h.text.trim(), [ev(h)]);
        const b = m1(t, /\b(?:business|company|brand|startup|store|shop|restaurant|cafe|café|clinic|agency|bakery|gym|salon|school|ngo)\b/i);
        return b ? mk('unclear', '', [ev(b)], 'Context is given but not the goal.') : NOEV; } },
    { key: 'pages', label: 'Pages / screens', group: 'Scope', p: 1, types: ['web', 'app'], ask: 'Which pages or screens are needed (e.g. Home, About, Services, Contact)? How many in total?',
      run(t) {
        const num = m1(t, new RegExp('\\b' + N + '(?:\\s*-\\s*|\\s+)(?:page|pages|screens?)\\b', 'i')) || m1(t, /\b(?:single|one)[- ]page\b/i);
        const named = mAll(t, new RegExp(PAGES.source, 'ig'));
        const vag = m1(t, /\b(?:a few|several|some|many|various|multiple|a couple of|lots of)\s+(?:pages|screens)\b|\bmulti-?page\b/i);
        if (num || named.length >= 2) {
          const names = uniq(named.map(n => cap(n.text.toLowerCase().trim())));
          const ev1 = []; if (num) ev1.push(ev(num)); named.forEach(n => ev1.push(ev(n)));
          return mk('confirmed', [num ? num.text.trim() : '', names.length ? names.join(', ') : ''].filter(Boolean).join(' — '), ev1);
        }
        if (named.length === 1 || vag) return mk('unclear', named.length ? cap(named[0].text.toLowerCase()) : '', [ev(vag || named[0])], 'Not a full list of pages.');
        return NOEV; } },
    { key: 'features', label: 'Features / functionality', group: 'Scope', p: 1, types: ['web', 'app', 'other'], ask: 'What must it do? List each feature (forms, payments, login, booking, admin…).',
      run(t) { const hits = []; FEATURES.forEach(([re, label]) => { const h = m1(t, re); if (h) hits.push({ label, h }); });
        if (hits.length) return mk('confirmed', uniq(hits.map(x => x.label)).join(', '), hits.map(x => ev(x.h)));
        const h = m1(t, /\b(?:features?|functionality|functions|capabilities)\b/i);
        return h ? mk('unclear', '', [ev(h)], 'Features are mentioned but not listed.') : NOEV; } },
    { key: 'content', label: 'Content (text, images, logo)', group: 'Responsibilities', p: 2, types: ['web', 'app', 'other'], ask: 'Who provides the text, images, logo and other assets, and by when?',
      run(t) {
        const r = m1(t, /\b(?:i|we|client|you|me|my team|our team)\b[^.!?\n]{0,30}?\b(?:will\s+|can\s+|to\s+)?(?:provide|send|supply|share|give|write|create|prepare|have|handle|upload)\b[^.!?\n]{0,60}?\b(?:content|copy|text|images?|photos?|logo|videos?|assets?|material|branding)\b/i)
          || m1(t, /\b(?:content|copy|images?|photos?|logo|assets?)\b[^.!?\n]{0,25}\b(?:is|are|will be)\b[^.!?\n]{0,15}\b(?:ready|provided|supplied|available|ours|mine)\b/i);
        if (r) return mk('confirmed', r.text.trim(), [ev(r)]);
        const h = m1(t, /\b(?:content|copy|images?|photos?|text|assets?|logo)\b/i);
        return h ? mk('unclear', '', [ev(h)], 'Content is mentioned but not who provides it.') : NOEV; } },
    { key: 'deadline', label: 'Deadline', group: 'Logistics', p: 1, ask: 'What is the exact delivery date (or number of days from start)?',
      run(t) {
        const dm = [
          m1(t, new RegExp('\\b(?:by|before|until|on|due|deadline(?: is)?)\\s+(?:the\\s+)?(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?)?' + MONTH + '(?:\\s+\\d{1,2}(?:st|nd|rd|th)?)?(?:,?\\s*\\d{4})?', 'i')),
          m1(t, /\b\d{1,2}[\/.-]\d{1,2}(?:[\/.-]\d{2,4})?\b/),
          m1(t, new RegExp('\\b(?:in|within|over|for|takes?)\\s+' + N + '(?:\\s*(?:-|to)\\s*' + N + ')?\\s*(?:business\\s+)?(?:days?|weeks?|months?)\\b', 'i')),
          m1(t, new RegExp('\\b(?:by|before|until)\\s+' + WD + '\\b', 'i')),
          m1(t, new RegExp('\\b' + N + '\\s*(?:days?|weeks?)\\b', 'i'))
        ].filter(Boolean).sort((a, b) => a.start - b.start)[0];
        if (dm) return mk('confirmed', dm.text.trim(), [ev(dm)]);
        const v = m1(t, /\b(?:next (?:week|month)|this (?:week|month)|end of (?:the )?year|deadline|soon|asap|quickly|urgent(?:ly)?|immediately|as soon as possible|quick)\b/i);
        return v ? mk('unclear', '', [ev(v)], 'Timing is described in words, with no date.') : NOEV; } },
    { key: 'budget', label: 'Budget', group: 'Logistics', p: 1, ask: 'What is the budget or price range, and how will payment work?',
      run(t) { const h = m1(t, /[$₹€£]\s?\d[\d,.]*\s*(?:k|lakhs?|m)?|\b\d[\d,.]*\s?(?:k|usd|inr|rs\.?|rupees|dollars|eur|euros|lakhs?)\b/i);
        if (h) return mk('confirmed', h.text.trim(), [ev(h)]);
        const v = m1(t, /\b(?:budget|cheap|affordable|low[- ]cost|reasonable|inexpensive|free|pay(?:ment)?)\b/i);
        return v ? mk('unclear', '', [ev(v)], 'Money is mentioned but no amount is given.') : NOEV; } },
    { key: 'audience', label: 'Target audience', group: 'Scope', p: 2, ask: 'Who will use it (age, role, location, need)?',
      run(t) { const h = m1(t, AUD);
        if (h) return mk('confirmed', cap(h.text.toLowerCase()), [ev(h)]);
        const v = m1(t, /\b(?:niche|general public|everyone|anyone|all ages|people)\b/i);
        return v ? mk('unclear', '', [ev(v)], 'Audience is too broad to design for.') : NOEV; } },
    { key: 'design', label: 'Design direction & references', group: 'Design', p: 3, ask: 'Share 2–3 example sites/apps you like (and dislike), plus brand colours, logo and fonts if you have them.',
      run(t) {
        const hs = [m1(t, /\b(?:like|similar to|inspired by|reference|looks? like|copy)\s+(?:the\s+)?[A-Z][\w.-]+(?:\.[a-z]{2,})?/), m1(t, /https?:\/\/\S+|\b[\w-]+\.(?:com|io|in|co|org|app|net)\b/i), m1(t, COLOR),
          m1(t, /\b(?:figma|brand guidelines|style guide|brand colou?rs?|typography|fonts?|dark mode|mock-?ups?|wireframes?)\b/i)].filter(Boolean);
        if (hs.length) return mk('confirmed', hs.map(h => ev(h).text).join('; '), hs.map(ev));
        const v = m1(t, /\b(?:modern|clean|minimal(?:ist)?|sleek|stylish|fancy|cool|attractive|beautiful|pretty|trendy|elegant|professional|premium|fresh|creative|unique|design|look|style)\b/i);
        return v ? mk('unclear', '', [ev(v)], 'A style word is given but no reference or colour.') : NOEV; } },
    { key: 'platform', label: 'Platform & tech', group: 'Delivery', p: 2, types: ['web', 'app', 'other'], ask: 'Web, iOS, Android? Any required tech/CMS (WordPress, React…) or existing system to connect to?',
      run(t) { const h = m1(t, TECH);
        if (h) return mk('confirmed', h.text.trim(), [ev(h)]);
        const v = m1(t, /\b(?:web ?site|web app|mobile app|desktop app|app|online store|platform)\b/i);
        return v ? mk('unclear', '', [ev(v)], 'Kind of product is known, but not the technology or devices.') : NOEV; } },
    { key: 'hosting', label: 'Hosting & domain', group: 'Delivery', p: 3, types: ['web'], ask: 'Who owns/buys the domain and hosting, and who deploys?',
      run(t) { const own = m1(t, /\b(?:i|we|client)\b[^.!?\n]{0,20}\b(?:have|own|will buy|will provide|already (?:have|use))\b[^.!?\n]{0,30}\b(?:hosting|domain|server)\b/i);
        if (own) return mk('confirmed', own.text.trim(), [ev(own)]);
        const v = m1(t, /\b(?:hosting|domain|deploy(?:ed|ment)?|vercel|netlify|aws|godaddy|namecheap|ssl|server|go live)\b/i);
        return v ? mk('unclear', '', [ev(v)], 'Hosting is mentioned but not who owns or pays for it.') : NOEV; } },
    { key: 'dod', label: 'Definition of done', group: 'Delivery', p: 1, ask: 'What must be true for you to accept the work as finished?',
      run(t) { const h = m1(t, /\b(?:done when|complete when|accepted when|acceptance criteria|definition of done|success (?:is|means|criteria)|will be accepted|sign[- ]off|passes? (?:all )?tests?|handover|go(?:es)? live when|launch(?:ed)? when)\b[^.!?\n]*/i);
        if (h) return mk('confirmed', h.text.trim(), [ev(h)]);
        const v = m1(t, /\b(?:launch|go live|delivered?|finished|complete(?:d)?|ready)\b/i);
        return v ? mk('unclear', '', [ev(v)], 'Finish is hinted at but not defined.') : NOEV; } },
    { key: 'responsibilities', label: 'Who does what', group: 'Responsibilities', p: 2, ask: 'Who is responsible for what (content, approvals, feedback, deployment)? Who is the single approver?',
      run(t) { const hits = [];
        sentences(t).forEach(s => { const r = /\b(?:i|we|you|client|builder|designer|developer|my team|our team)\b[^.!?\n]{0,25}\b(?:will|shall|should|need(?:s)? to|must|are going to|have to)\b[^.!?\n]*/i.exec(s.text);
          if (r) { const st = s.start + r.index; hits.push({ start: st, end: st + r[0].length, text: r[0].trim() }); } });
        return hits.length ? mk('confirmed', hits.map(h => h.text).join(' · '), hits) : NOEV; } },
    { key: 'revisions', label: 'Revisions & support', group: 'Delivery', p: 3, ask: 'How many rounds of changes are included, and is there support after launch?',
      run(t) { const h = m1(t, new RegExp('\\b' + N + '\\s+(?:rounds?\\s+of\\s+)?(?:revisions?|changes|iterations|edits)\\b', 'i'));
        if (h) return mk('confirmed', h.text.trim(), [ev(h)]);
        const v = m1(t, /\b(?:revisions?|maintenance|support|updates?|after launch|warranty|changes)\b/i);
        return v ? mk('unclear', '', [ev(v)], 'Mentioned, but the number of rounds / duration is not set.') : NOEV; } },
    { key: 'formats', label: 'File formats & sizes', group: 'Delivery', p: 2, types: ['design'], ask: 'Which file formats and sizes (PNG, SVG, PDF, print size, social sizes) do you need?',
      run(t) { const h = m1(t, /\b(?:png|svg|jpe?g|pdf|psd|a[3-6]|\d+\s?x\s?\d+(?:\s?px)?|print(?:ed)?|instagram|banner|vector)\b/i); return h ? mk('confirmed', h.text.trim(), [ev(h)]) : NOEV; } },
    { key: 'concepts', label: 'Number of concepts', group: 'Scope', p: 2, types: ['design'], ask: 'How many initial concepts/options should be presented?',
      run(t) { const h = m1(t, new RegExp('\\b' + N + '\\s+(?:concepts?|options?|variations?|versions?|drafts?)\\b', 'i')); return h ? mk('confirmed', h.text.trim(), [ev(h)]) : NOEV; } }
  ];

  function sentences(t) { const out = []; const re = /[^.!?\n]+[.!?]?/g; let m; while ((m = re.exec(t))) { if (m[0].trim()) out.push({ text: m[0], start: m.index }); } return out; }

  function applies(cat, type) { return !cat.types || cat.types.includes(type); }

  function analyze(text) {
    text = String(text || '');
    const type = detectType(text);
    const vague = findVague(text);
    const items = [];
    CATS.forEach((c, i) => {
      if (!applies(c, type)) return;
      const r = c.run(text);
      const why = r.status === 'confirmed' ? 'Stated in the request.' : r.status === 'unclear' ? (r.note || 'Mentioned without a concrete detail.') : 'Not mentioned anywhere in the request.';
      items.push({ id: 'i_' + c.key, key: c.key, label: c.label, group: c.group, p: c.p, status: r.status, value: r.status === 'confirmed' ? r.value : '', evidence: r.evidence || [], quote: (r.evidence && r.evidence[0]) ? r.evidence[0].text : '', why, ask: c.ask, source: 'ai', order: i });
    });
    const facts = { dates: [], responsibilities: [], constraints: [] };
    const di = items.find(i => i.key === 'deadline'); if (di && di.status === 'confirmed') facts.dates = di.evidence.map(e => e.text);
    const ri = items.find(i => i.key === 'responsibilities'); if (ri) facts.responsibilities = ri.evidence.map(e => e.text);
    sentences(text).forEach(s => { if (/\b(?:must|only|without|don'?t|do not|cannot|can'?t|no more than|at most|at least|maximum|minimum|limit(?:ed)? to|never)\b/i.test(s.text)) facts.constraints.push(s.text.trim()); });
    return { type, items, vague, facts };
  }

  /* group vague occurrences by term (one card per term) */
  function groupVague(list) {
    const map = new Map();
    list.forEach(v => { const k = v.term; if (!map.has(k)) map.set(k, { id: 'v_' + k.replace(/\W+/g, '_'), term: k, cat: v.cat, why: v.why, q: v.q, count: 0, spans: [], def: '', dismissed: false }); const e = map.get(k); e.count++; e.spans.push([v.start, v.end]); });
    return [...map.values()];
  }

  /* per-character highlight map: vague words always win over item evidence */
  function highlight(text, items, vague) {
    const own = new Array(text.length).fill(null);
    items.filter(i => i.status !== 'missing').forEach(i => (i.evidence || []).forEach(e => { for (let k = e.start; k < e.end && k < text.length; k++) if (!own[k]) own[k] = { t: i.status, id: i.id }; }));
    (vague || []).forEach(v => v.spans.forEach(([s, e]) => { for (let k = s; k < e && k < text.length; k++) own[k] = { t: 'vague', id: v.id }; }));
    let html = '', i = 0;
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    while (i < text.length) {
      const o = own[i]; let j = i + 1;
      while (j < text.length && ((own[j] && o && own[j].t === o.t && own[j].id === o.id) || (!own[j] && !o))) j++;
      const seg = esc(text.slice(i, j));
      html += o ? `<mark class="hl hl-${o.t}" data-ref="${o.id}">${seg}</mark>` : seg;
      i = j;
    }
    return html.replace(/\n/g, '<br>');
  }

  /* prioritised question list: only for things that are NOT confirmed */
  function questions(items, vague) {
    const qs = [];
    items.forEach(i => {
      if (i.status === 'confirmed') return;
      const vg = (vague || []).find(v => v.cat === i.key && !v.def && !v.dismissed);
      let text = i.ask;
      if (vg) text = `You wrote “${vg.term}” — ${vg.q}`;
      else if (i.status === 'unclear' && i.quote) text = `You mentioned “${i.quote}”. ${i.ask}`;
      qs.push({ id: 'q_' + i.id, p: i.p, ref: i.id, label: i.label, status: i.status, text });
    });
    (vague || []).filter(v => !v.def && !v.dismissed && !items.some(i => i.key === v.cat && i.status !== 'confirmed')).forEach(v => qs.push({ id: 'q_' + v.id, p: v.cat === 'deadline' || v.cat === 'pages' ? 1 : 2, ref: v.id, label: 'Vague term', status: 'unclear', text: `You wrote “${v.term}” — ${v.q}` }));
    return qs.sort((a, b) => a.p - b.p);
  }

  /* roadmap: tasks come ONLY from confirmed items; anything else becomes a blocked task naming what is needed */
  function roadmap(items) {
    const by = k => items.find(i => i.key === k);
    const ok = k => by(k) && by(k).status === 'confirmed';
    const val = k => (by(k) && by(k).value) || '';
    const list = v => v.split(/,\s*|;\s*/).filter(Boolean);
    const T = (title, needs, ready) => ({ title, ready: !!ready, needs: ready ? [] : needs });
    const phases = [];
    const open = items.filter(i => i.status !== 'confirmed');
    phases.push({ name: 'Phase 1 · Kick-off & clarification', tasks: [T(open.length ? `Close ${open.length} open checklist item${open.length > 1 ? 's' : ''} with the client` : 'Confirm the brief with the client', ['Client answers'], !open.length), T('Agree who approves each stage', ['Who does what'], ok('responsibilities'))] });
    const des = [];
    des.push(T('Agree design direction and references' + (ok('design') ? ': ' + val('design') : ''), ['Design direction & references'], ok('design')));
    if (by('pages')) des.push(T('Wireframe pages' + (ok('pages') ? ': ' + val('pages') : ''), ['Pages / screens'], ok('pages')));
    if (by('formats')) des.push(T('Produce concepts' + (ok('concepts') ? ': ' + val('concepts') : ''), ['Number of concepts'], ok('concepts')));
    phases.push({ name: 'Phase 2 · Design', tasks: des });
    const build = [];
    if (by('pages')) build.push(T('Build pages' + (ok('pages') ? ': ' + val('pages') : ''), ['Pages / screens'], ok('pages')));
    if (by('features')) { if (ok('features')) list(val('features')).slice(0, 10).forEach(f => build.push(T('Implement: ' + f, [], true))); else build.push(T('Implement features', ['Features / functionality'], false)); }
    if (by('platform')) build.push(T('Set up stack' + (ok('platform') ? ': ' + val('platform') : ''), ['Platform & tech'], ok('platform')));
    if (by('content')) build.push(T('Collect and place content', ['Content owner'], ok('content')));
    if (!build.length) build.push(T('Produce the deliverable', ['Deliverables'], ok('deliverables')));
    phases.push({ name: 'Phase 3 · Build', tasks: build });
    phases.push({ name: 'Phase 4 · Review & launch', tasks: [T('Test against the definition of done' + (ok('dod') ? ': ' + val('dod') : ''), ['Definition of done'], ok('dod')), T('Revision rounds' + (ok('revisions') ? ': ' + val('revisions') : ''), ['Revisions & support'], ok('revisions')), ...(by('hosting') ? [T('Domain, hosting & deploy', ['Hosting & domain'], ok('hosting'))] : []), T('Deliver by ' + (ok('deadline') ? val('deadline') : 'date to be confirmed'), ['Deadline'], ok('deadline')), T('Handover', ['Definition of done'], ok('dod'))] });
    return phases;
  }

  g.BriefEngine = { analyze, groupVague, highlight, questions, roadmap, CATS, SAMPLES: null };
  g.BriefEngine.SAMPLES = [
    { name: 'Vague website', text: 'Build a modern website quickly. It should look clean and simple, with a few pages and some nice features etc.' },
    { name: 'Bakery site', text: 'I run a small bakery and need a website to showcase our cakes and take orders from customers. Pages: Home, Menu, About and Contact. I will provide the photos and logo. It needs an online booking form and Google Maps location. Budget is around ₹30,000 and I want it live by 20 March. Make it look modern. Hosting and domain: I already have a domain.' },
    { name: 'Fitness app', text: 'We want a simple fitness app for gym members. Should be fast and easy to use, with workout tracking, reminders and maybe some social stuff. ASAP please, budget is flexible. Something like Strava.' },
    { name: 'Logo design', text: 'Need a logo for my startup, something professional and unique. Blue and white colours. I need 3 concepts in SVG and PNG within 5 days. Up to 2 revisions.' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
