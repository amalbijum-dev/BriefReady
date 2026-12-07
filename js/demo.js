/* BriefReady demo: rule-based stand-in for the Gemini analysis. Never invents values. */
(function(){
const VAGUE={modern:"Which sites or styles count as modern? Share 2–3 references.",quickly:"Give a date or number of days.",quick:"Give a date or number of days.",simple:"How many pages/features is simple?",clean:"What does clean mean — colours, spacing, references?",niche:"Who exactly is the niche audience?",nice:"Define nice with an example.",good:"What makes it good — measurable?",professional:"Which brands feel professional to you?",attractive:"Share examples of attractive designs.",easy:"Easy for whom, to do what?",fast:"Target load time or delivery date?",asap:"Give a real date.",cool:"Share an example of cool.",minimal:"Which elements must stay or go?",unique:"Unique compared to what?",beautiful:"Share visual references."};

const CHECK=[
 {k:"Pages / screens",q:"Which pages or screens are needed (e.g. Home, About, Contact)?",re:/\b(\d+\s*(?:-|to)?\s*\d*\s*pages?|home|about|contact|pricing|blog|gallery|menu|landing|checkout|login|dashboard|screens?)\b/i},
 {k:"Features / functionality",q:"What must the product do (forms, payments, booking, login…)?",re:/\b(form|payment|pay|booking|book|login|sign ?up|cart|search|chat|notifications?|upload|admin|order|reminders?|track|dashboard)\b/i},
 {k:"Content (text, images, logo)",q:"Who provides the copy, images and logo?",re:/\b(content|copy|text|images?|photos?|logo|brand(?:ing)?|provide|supply|i will send)\b/i},
 {k:"Deadline",q:"What is the exact delivery date?",re:/\b(by\s+\w+\s*\d*|\d{1,2}\s*(?:days?|weeks?)|\d{1,2}[\/-]\d{1,2}|deadline|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s*\d{1,2})\b/i},
 {k:"Budget",q:"What is the budget or payment range?",re:/([$₹€£]\s?\d|\b\d+\s?(?:k|usd|inr|rs|rupees|dollars)\b|budget)/i},
 {k:"Target audience",q:"Who will use it?",re:/\b(audience|customers?|users?|students?|parents|clients?|visitors)\b/i},
 {k:"Design references",q:"Share example sites/apps you like and dislike.",re:/\b(like\s+\w+\.com|similar to|reference|inspired|figma|mockup|colou?rs?|palette|font)\b/i},
 {k:"Platform / tech",q:"Web, iOS, Android? Any required tech or hosting?",re:/\b(web(?:site)?|ios|android|react|wordpress|shopify|hosting|domain|mobile|app)\b/i},
 {k:"Definition of done",q:"What must be true for you to accept the work?",re:/\b(done when|accept(?:ed|ance)?|complete when|success|definition of done|criteria|must (?:work|pass))\b/i}
];

function sentenceWith(text,m){
  const parts=text.split(/(?<=[.!?\n])\s+/);
  const hit=parts.find(s=>s.toLowerCase().includes(m[0].toLowerCase()));
  return (hit||m[0]).trim();
}
function findVague(text){
  const out=[];
  Object.keys(VAGUE).forEach(w=>{ if(new RegExp("\\b"+w+"\\b","i").test(text)) out.push({w,why:VAGUE[w]}); });
  return out;
}
function analyse(text){
  const vague=findVague(text);
  const items=CHECK.map(c=>{
    const m=text.match(c.re);
    if(!m) return {key:c.k,ask:c.q,status:"missing",quote:null,answer:""};
    const quote=sentenceWith(text,m);
    const isVague=vague.some(v=>quote.toLowerCase().includes(v.w));
    const thin=/^(app|web|website|mobile)$/i.test(m[0].trim());
    return {key:c.k,ask:c.q,status:(isVague||thin)?"unclear":"confirmed",quote,answer:(isVague||thin)?"":m[0]};
  });
  return {items,vague};
}
window.BR={analyse,findVague,VAGUE};
})();
