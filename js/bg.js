/* Drifting node network, pointer-reactive */
(function(){
const c=document.createElement('canvas');c.id='bg';c.setAttribute('aria-hidden','true');document.body.prepend(c);
const x=c.getContext('2d'),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W,H,N=[],mx=-999,my=-999;
function size(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0);
 N=Array.from({length:Math.round(Math.min(80,W*H/20000))},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.3,vy:(Math.random()-.5)*.3}));}
addEventListener('resize',size);addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});size();
function frame(){
 x.clearRect(0,0,W,H);
 for(const n of N){n.x+=n.vx;n.y+=n.vy;if(n.x<0||n.x>W)n.vx*=-1;if(n.y<0||n.y>H)n.vy*=-1;}
 for(let i=0;i<N.length;i++){const a=N[i];
  for(let j=i+1;j<N.length;j++){const b=N[j],d=Math.hypot(a.x-b.x,a.y-b.y);
   if(d<140){x.strokeStyle=`rgba(139,123,255,${.16*(1-d/140)})`;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();}}
  const dm=Math.hypot(a.x-mx,a.y-my);
  if(dm<180){x.strokeStyle=`rgba(55,224,192,${.4*(1-dm/180)})`;x.beginPath();x.moveTo(a.x,a.y);x.lineTo(mx,my);x.stroke();}
  x.fillStyle='rgba(180,170,255,.55)';x.beginPath();x.arc(a.x,a.y,1.5,0,7);x.fill();}
 if(!reduce)requestAnimationFrame(frame);
}
frame();
})();
