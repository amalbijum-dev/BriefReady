gsap.registerPlugin(ScrollTrigger);
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* content */
const FEATS=[["💬","Builder–client chat","Discussion attached to the project and its details."],["✅","AI checklist","Generated from the request, quoting the client’s words."],["🚦","Status on every detail","Confirmed, unclear or missing."],["✏️","Editable checklist","Client and builder can edit items."],["🔔","Edit notifications","Builder is told when the client changes a detail."],["📊","Completion status","How much of the brief is confirmed."],["🗺️","Builder roadmap","AI plan built from the confirmed brief."],["➕","Builder extra items","Send additional questions to the client."],["🗂️","Multi-project dashboard","Manage several projects in one place."],["⏰","Pressure button","Remind the client to finish open items."],["🔍","Vague-term flagging","Simple, modern, niche → ask for a definition."]];
$('#fgrid').innerHTML=FEATS.map(f=>`<article class="glass card reveal"><div class="ic">${f[0]}</div><h3>${f[1]}</h3><p>${f[2]}</p></article>`).join('');
const WORDS=['No silent guessing','Status on every detail','Vague-term flagging','Quoted from the request','Humans confirm','Missing stays missing','Edit notifications','Auto roadmap'];
$('#track').innerHTML=[...WORDS,...WORDS].map(w=>`<span>${w}</span>`).join('');

/* headline: words rise out of a mask */
(function(){
  const h=$('#h1');const nodes=[...h.childNodes];h.textContent='';
  nodes.forEach(n=>{
    const cls=n.nodeType===1?n.className:'';
    n.textContent.trim().split(/\s+/).forEach(w=>{
      const o=document.createElement('span');o.style.cssText='display:inline-block;overflow:hidden;vertical-align:bottom;padding-bottom:.1em;margin-right:.25em';
      const i=document.createElement('span');i.className='mo-w '+cls;i.style.display='inline-block';i.textContent=w;o.append(i);h.append(o);
    });
  });
})();

if(!reduce){
  gsap.from('.mo-w',{yPercent:115,rotate:5,duration:.9,ease:'power4.out',stagger:.07});
  gsap.from('.nav',{y:-60,opacity:0,duration:.8,ease:'power3.out',delay:.2});
  gsap.from('.hero-in',{y:34,opacity:0,duration:.9,stagger:.12,ease:'power3.out',delay:.4});
  gsap.from('#mock .bub,#mock .mrow',{x:30,opacity:0,duration:.6,stagger:.18,delay:1,ease:'power2.out'});
  gsap.to('#mockBar',{width:'25%',duration:1.4,delay:2.2,ease:'power2.out'});
  gsap.to('#mock',{y:-10,duration:3.2,repeat:-1,yoyo:true,ease:'sine.inOut'});
  gsap.to('.track',{xPercent:-50,duration:40,ease:'none',repeat:-1});
  gsap.to('#bar',{scaleX:1,ease:'none',scrollTrigger:{scrub:.3,start:0,end:'max'}});
  $$('.reveal').forEach(el=>gsap.from(el,{y:50,opacity:0,duration:.8,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 90%'}}));
  gsap.from('.tl>div',{y:40,opacity:0,stagger:.1,duration:.7,scrollTrigger:{trigger:'#tl',start:'top 85%'}});
  gsap.from('.demo .panel',{y:50,opacity:0,duration:.8,scrollTrigger:{trigger:'.demo',start:'top 85%'}});
  /* workflow line fills & steps light up on scroll */
  const steps=$$('.st');
  ScrollTrigger.create({trigger:'#flow',start:'top 75%',end:'bottom 55%',scrub:.4,onUpdate:s=>{
    gsap.set('#fill',{width:(s.progress*90)+'%'});
    steps.forEach((el,i)=>el.classList.toggle('on',s.progress>=i/(steps.length-1)-.02));
  }});
  /* cursor glow */
  const cur=$('#cursor'),qx=gsap.quickTo(cur,'x',{duration:.5}),qy=gsap.quickTo(cur,'y',{duration:.5});
  addEventListener('pointermove',e=>{qx(e.clientX);qy(e.clientY)});
  /* 3D tilt */
  if(matchMedia('(hover:hover)').matches)$$('[data-tilt] .card').forEach(c=>{
    c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;
      gsap.to(c,{rotateY:px*10,rotateX:-py*10,transformPerspective:700,duration:.3});});
    c.addEventListener('pointerleave',()=>gsap.to(c,{rotateX:0,rotateY:0,duration:.6,ease:'power3.out'}));
  });
  /* magnetic buttons */
  $$('.btn:not(:disabled)').forEach(b=>{
    b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();gsap.to(b,{x:(e.clientX-r.left-r.width/2)*.2,y:(e.clientY-r.top-r.height/2)*.3,duration:.3});});
    b.addEventListener('pointerleave',()=>gsap.to(b,{x:0,y:0,duration:.5,ease:'elastic.out(1,.4)'}));
  });
}else{$$('.st').forEach(s=>s.classList.add('on'));$('#mockBar').style.width='25%';}
$$('[data-count]').forEach(el=>{const n=+el.dataset.count,o={v:0};
  ScrollTrigger.create({trigger:el,start:'top 95%',once:true,onEnter:()=>gsap.to(o,{v:n,duration:1.4,ease:'power2.out',onUpdate:()=>el.textContent=Math.round(o.v)})});});

function toast(t){const e=$('#toast');e.textContent=t;gsap.killTweensOf(e);gsap.fromTo(e,{opacity:0,y:40},{opacity:1,y:0,duration:.4,onComplete:()=>gsap.to(e,{opacity:0,y:40,delay:2,duration:.4})});}

/* demo */
const SAMPLES=["Build a modern website quickly for my niche bakery. It should be simple and clean.",
"Website for my yoga studio, 5 pages: Home, About, Classes, Pricing, Contact. Needs online booking and a contact form. I will provide the logo, photos and copy. Target audience is working adults. Budget $800. Deadline 20 January. Done when booking works on mobile and I can approve all pages.",
"I need an app for tracking gym workouts, should be easy and fast. Maybe like Strava but nicer."];
$$('.samples button').forEach(b=>b.onclick=()=>{$('#req').value=SAMPLES[b.dataset.s];});
let items=[];const LBL={confirmed:'Confirmed',unclear:'Unclear',missing:'Missing'};

function render(anim){
  $('#list').innerHTML=items.map((it,i)=>`<li class="item ${it.status}" data-i="${i}">
   <div class="item-h"><span>${E(it.key)}</span><span class="badge">${LBL[it.status]}</span></div>
   <div class="quote">${it.quote?'From request: “'+E(it.quote)+'”':'Not stated in the request.'}</div>
   ${it.status!=='confirmed'?`<div class="ask">❓ ${E(it.ask)}</div>`:''}
   <input class="ans" placeholder="${it.status==='confirmed'?'Edit confirmed answer…':'Client answer…'}" value="${E(it.answer||'')}"></li>`).join('');
  $$('.ans').forEach(inp=>inp.addEventListener('change',e=>{
    const i=+e.target.closest('.item').dataset.i,v=e.target.value.trim(),it=items[i],prev=it.status;
    it.answer=v;it.status=v?'confirmed':'missing';
    if(v)note(`Client ${prev==='confirmed'?'edited':'answered'} “${it.key}” → “${v}”`);
    render();update();gsap.fromTo(`.item[data-i="${i}"]`,{scale:.97},{scale:1,duration:.5,ease:'elastic.out(1,.5)'});
  }));
  if(anim)gsap.from('.item',{x:-30,opacity:0,stagger:.07,duration:.5,ease:'power2.out'});
}
function update(){
  const c=items.filter(i=>i.status==='confirmed').length,p=Math.round(c/items.length*100),open=items.length-c;
  const o={v:parseInt($('#pct').textContent)||0};
  gsap.to(o,{v:p,duration:.8,onUpdate:()=>$('#pct').textContent=Math.round(o.v)+'%'});
  gsap.to('#ringFg',{strokeDashoffset:113.1*(1-p/100),duration:.8,ease:'power2.out'});
  $('#roadmapBtn').disabled=c<3;
  $('#hint').textContent=open?`${open} item${open>1?'s':''} still open — missing stays missing until a person answers.`:'All details confirmed. Ready to send to the builder.';
}
function note(t){const ul=$('#notes');if(ul.querySelector('.muted'))ul.innerHTML='';
  const li=document.createElement('li');li.textContent='🔔 '+t+' · '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});ul.prepend(li);gsap.from(li,{y:-15,opacity:0,duration:.4});}

$('#analyse').onclick=()=>{
  const text=$('#req').value.trim();if(!text){toast('Paste a request first');return;}
  const r=BR.analyse(text);items=r.items;const v=$('#vague');
  if(r.vague.length){v.hidden=false;
    v.innerHTML='<b>⚠ Vague terms flagged — define before sending</b>'+r.vague.map(x=>`<span>${E(x.w)}</span>`).join('')+'<small>'+r.vague.map(x=>`“${E(x.w)}”: ${E(x.why)}`).join('<br>')+'</small>';
    gsap.from(v,{height:0,opacity:0,duration:.5});}else v.hidden=true;
  $('#checkPanel').hidden=false;$('#out').hidden=false;render(true);update();
  gsap.from('#checkPanel',{y:30,opacity:0,duration:.6});
  if(innerWidth<1000)$('#checkPanel').scrollIntoView({behavior:'smooth'});
};
$('#pressure').onclick=()=>{const open=items.filter(i=>i.status!=='confirmed').length;
  if(!open){toast('Nothing open — client is all done ✅');return;}
  toast(`Reminder sent to client: ${open} open item${open>1?'s':''}`);note(`Builder nudged the client (${open} open)`);};
$('#addQ').onclick=()=>{const q=prompt('Extra question for the client?');if(!q)return;
  items.push({key:'Builder question',ask:q,status:'missing',quote:null,answer:''});render();update();note('Builder added: “'+q+'”');};
$('#roadmapBtn').onclick=()=>{
  const ok=items.filter(i=>i.status==='confirmed'),open=items.filter(i=>i.status!=='confirmed'),g=k=>ok.find(i=>i.key===k);
  const steps=[['Kick-off & scope sign-off',`Confirmed so far: ${ok.map(i=>i.key).join(', ')}.`],
   g('Pages / screens')&&['Structure & wireframes',`Based on: “${g('Pages / screens').answer}”`],
   g('Design references')&&['Visual direction',`Based on: “${g('Design references').answer}”`],
   g('Features / functionality')&&['Build core features',`Based on: “${g('Features / functionality').answer}”`],
   g('Content (text, images, logo)')&&['Content integration',`Based on: “${g('Content (text, images, logo)').answer}”`],
   ['Review against definition of done',g('Definition of done')?`Based on: “${g('Definition of done').answer}”`:'⚠ Definition of done not yet confirmed — resolve first.'],
   g('Deadline')?['Delivery',`Target: “${g('Deadline').answer}”`]:['Delivery','⚠ No confirmed deadline — date left blank.']].filter(Boolean);
  $('#road').innerHTML=steps.map(s=>`<li><b>${E(s[0])}</b><small>${E(s[1])}</small></li>`).join('')+(open.length?`<li class="muted"><b>Blocked by ${open.length} open item(s):</b> ${open.map(i=>E(i.key)).join(', ')}</li>`:'');
  gsap.from('#road li',{x:30,opacity:0,stagger:.1,duration:.5});$('#out').scrollIntoView({behavior:'smooth',block:'center'});
};
