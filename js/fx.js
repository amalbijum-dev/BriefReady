(function(){
  var KEY='briefready.theme',root=document.documentElement,mem;
  function get(){try{return localStorage.getItem(KEY)}catch(e){return mem}}
  function set(v){mem=v;try{localStorage.setItem(KEY,v)}catch(e){}}
  var t=get()||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');root.setAttribute('data-theme',t);
  function ready(f){document.readyState!='loading'?f():document.addEventListener('DOMContentLoaded',f)}
  ready(function(){
    var $=function(s){return document.querySelector(s)},$$=function(s){return[].slice.call(document.querySelectorAll(s))};
    var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    // toggle
    var b=document.createElement('button');b.id='tt';b.setAttribute('aria-label','Toggle dark mode');
    b.innerHTML='<svg class="mo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="su" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
    document.body.append(b);
    b.onclick=function(e){var d=root.getAttribute('data-theme')!=='dark',n=d?'dark':'light';
      var apply=function(){root.setAttribute('data-theme',n);set(n)};
      if(document.startViewTransition&&!reduce){var x=e.clientX,y=e.clientY,r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
        document.startViewTransition(apply).ready.then(function(){root.animate({clipPath:['circle(0 at '+x+'px '+y+'px)','circle('+r+'px at '+x+'px '+y+'px)']},{duration:650,easing:'ease-in-out',pseudoElement:'::view-transition-new(root)'})})}
      else apply();
      if(window.gsap)gsap.fromTo(b,{rotate:-180,scale:.7},{rotate:0,scale:1,duration:.6,ease:'back.out(2)'})};
    if(!window.gsap||reduce)return;
    gsap.registerPlugin(ScrollTrigger);
    // scroll progress
    var sp=document.createElement('div');sp.id='sp';document.body.append(sp);
    gsap.to(sp,{scaleX:1,ease:'none',scrollTrigger:{trigger:document.documentElement,start:'top top',end:'bottom bottom',scrub:.2}});
    // cursor glow
    var cg=document.createElement('div');cg.id='cg';document.body.append(cg);
    var qx=gsap.quickTo(cg,'x',{duration:.6,ease:'power3'}),qy=gsap.quickTo(cg,'y',{duration:.6,ease:'power3'});
    addEventListener('mousemove',function(e){cg.style.opacity=1;qx(e.clientX);qy(e.clientY)});
    // marquee + stat band injected after hero
    var rule=$('.rule');if(rule){
      var items=['Quoted evidence','No silent guessing','Live roadmap','Progress tracking','Gemini-powered','Client & builder roles','Vague-term detection','Human confirmed'],h=items.concat(items).map(function(s){return'<span>'+s+'</span>'}).join('');
      var m=document.createElement('div');m.className='mq';m.innerHTML='<div>'+h+h+'</div>';
      var s=document.createElement('div');s.className='stat';
      s.innerHTML='<div><b data-c="0">0</b><span>Guessed requirements</span></div><div><b data-c="6">0</b><span>Steps, vague to verified</span></div><div><b data-c="100" data-s="%">0</b><span>Quoted from the request</span></div><div><b data-c="3">0</b><span>Status levels per detail</span></div>';
      rule.replaceWith(s);s.after(m);
      $$('.stat b').forEach(function(e){var o={v:0},n=+e.dataset.c;gsap.to(o,{v:n,duration:1.6,ease:'power2.out',scrollTrigger:{trigger:s,start:'top 85%'},onUpdate:function(){e.textContent=Math.round(o.v)+(e.dataset.s||'')}})});
      gsap.from('.stat>div',{opacity:0,y:30,stagger:.1,duration:.8,scrollTrigger:{trigger:s,start:'top 90%'}});
    }
    // hero parallax on mouse
    var hero=$('.hero');if(hero)hero.addEventListener('mousemove',function(e){var x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;gsap.to('.ghost',{x:x*60,y:y*40,duration:1,overwrite:'auto'});gsap.to('.hero h1',{x:x*-12,y:y*-8,duration:1})});
    // magnetic buttons
    $$('.btn').forEach(function(el){el.addEventListener('mousemove',function(e){var r=el.getBoundingClientRect();gsap.to(el,{x:(e.clientX-r.left-r.width/2)*.2,y:(e.clientY-r.top-r.height/2)*.3,duration:.3})});el.addEventListener('mouseleave',function(){gsap.to(el,{x:0,y:0,duration:.6,ease:'elastic.out(1,.4)'})})});
    // 3D tilt on feature cols & steps
    $$('.cols>div').forEach(function(el){el.addEventListener('mousemove',function(e){var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;gsap.to(el,{rotationY:x*8,rotationX:-y*8,transformPerspective:800,duration:.4})});el.addEventListener('mouseleave',function(){gsap.to(el,{rotationX:0,rotationY:0,duration:.6})})});
    // big numbers draw-in
    $$('.big').forEach(function(e){gsap.from(e,{scale:.6,opacity:0,transformOrigin:'0 50%',duration:.9,ease:'back.out(2)',scrollTrigger:{trigger:e,start:'top 90%'}})});
    // nav hide on scroll down
    var nav=$('#nav'),last=0;ScrollTrigger.create({onUpdate:function(s){if(!nav)return;nav.classList.toggle('st',scrollY>20);var d=s.direction;gsap.to(nav,{yPercent:d===1&&scrollY>300?-100:0,duration:.3,overwrite:'auto'})}});
  });
})();
