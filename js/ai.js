/* Gemini integration. Key lives only in this browser (localStorage) and is sent only to Google.
   Safety net: any item the model marks confirmed/unclear MUST quote the request verbatim, else it is downgraded to "missing". */
(function (g) {
  'use strict';
  const K = 'briefready.gemini.key', M = 'briefready.gemini.model';
  const ls = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const MODELS = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];

  function prompt(text, cats) {
    return `You are a requirements analyst. Analyse the client request below. NEVER invent or assume any detail.
For each checklist key return: status ("confirmed" only if the request states a concrete value, "unclear" if mentioned but vague/incomplete, "missing" if absent), value (short, using only the client's facts; empty if not confirmed), quote (an EXACT verbatim substring of the request; empty if missing), why (one short reason), question (one short question for the client if not confirmed).
Also list vague terms found in the request: term (exact words), why, question.
Keys: ${cats.map(c => c.key + ' = ' + c.label).join('; ')}.
Return ONLY JSON: {"items":[{"key":"","status":"","value":"","quote":"","why":"","question":""}],"vague":[{"term":"","why":"","question":""}]}
REQUEST:
"""${text}"""`;
  }

  async function analyze(text, base) {
    const key = ls.get(K); if (!key) throw new Error('No Gemini key set');
    const model = ls.get(M) || MODELS[0];
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt(text, base.items) }] }], generationConfig: { temperature: 0.1, responseMimeType: 'application/json' } })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || 'Gemini request failed (' + r.status + ')');
    let raw = (((j.candidates || [])[0] || {}).content || {}).parts; raw = raw && raw.map(p => p.text || '').join('');
    if (!raw) throw new Error('Gemini returned no content');
    let data; try { data = JSON.parse(raw.replace(/^```json|```$/g, '').trim()); } catch (e) { throw new Error('Could not read Gemini response'); }
    const lower = text.toLowerCase(), items = base.items.map(i => ({ ...i }));
    let dropped = 0;
    (data.items || []).forEach(a => {
      const it = items.find(i => i.key === a.key); if (!it) return;
      let st = ['confirmed', 'unclear', 'missing'].includes(a.status) ? a.status : 'missing';
      let q = (a.quote || '').trim(), idx = q ? lower.indexOf(q.toLowerCase()) : -1;
      if (st !== 'missing' && idx < 0) { st = 'missing'; dropped++; }          // unverifiable quote → not accepted
      it.status = st; it.source = 'ai';
      if (st === 'missing') { it.value = ''; it.evidence = []; it.quote = ''; it.why = 'Not found in the request.'; }
      else { it.quote = text.substr(idx, q.length); it.evidence = [{ start: idx, end: idx + q.length, text: it.quote }]; it.value = st === 'confirmed' ? (a.value || it.quote) : ''; it.why = a.why || it.why; }
      if (a.question) it.ask = a.question;
    });
    const extra = [];
    (data.vague || []).forEach(v => { const t = (v.term || '').trim(), s = t ? lower.indexOf(t.toLowerCase()) : -1; if (s >= 0) extra.push({ term: t.toLowerCase(), start: s, end: s + t.length, cat: null, why: v.why || 'Vague wording.', q: v.question || 'Please define this.' }); });
    return { items, vagueExtra: extra, dropped, model };
  }
  g.BriefAI = { analyze, getKey: () => ls.get(K), setKey: v => ls.set(K, (v || '').trim()), getModel: () => ls.get(M) || MODELS[0], setModel: v => ls.set(M, v), MODELS, enabled: () => !!ls.get(K) };
})(window);
