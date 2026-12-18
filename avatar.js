(() => {
const canvas=document.querySelector('canvas'), button=document.querySelector('button');
const gl=canvas.getContext('webgl2',{alpha:true,antialias:true}) || canvas.getContext('webgl',{alpha:true,antialias:true});
if(!gl || !window.THREE){
  const still=new Image(); still.src='avatar.png'; still.alt='Orange robot'; still.className='still'; still.style.cursor='default'; canvas.replaceWith(still);
  button.parentElement.textContent='Studio companion'; return;
}
const T=THREE, render=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
render.outputEncoding=T.sRGBEncoding;
const world=new T.Scene(), camera=new T.OrthographicCamera(-3.36,3.36,3,-3,.1,50);
camera.position.z=10;
const group=parent=>{const g=new T.Group();parent.add(g);return g};
const model=group(world), head=group(model);head.position.y=.41;
// Painted studio reflection panels, generated in memory to keep file:// safe.
const studio=document.createElement('canvas');studio.width=512;studio.height=256;
const ctx=studio.getContext('2d');ctx.fillStyle='#080808';ctx.fillRect(0,0,512,256);
ctx.filter='blur(6px)';ctx.fillStyle='#ffffff';ctx.fillRect(12,34,136,52);ctx.fillRect(315,18,156,71);ctx.fillRect(208,65,18,98);ctx.fillRect(36,182,430,14);
const env=new T.CanvasTexture(studio);env.mapping=T.EquirectangularReflectionMapping;env.encoding=T.sRGBEncoding;
function paint(color,reflectivity=.05){return new T.MeshPhongMaterial({color:new T.Color(color).convertSRGBToLinear(),envMap:env,combine:T.AddOperation,reflectivity,shininess:65,specular:0x252525})}
const orange=paint(0xff580b,.13), ink=paint(0x18191c), visor=paint(0x090b0f,.105), cream=paint(0xffedce,.11), metal=paint(0x555255,.28), lamp=new T.MeshBasicMaterial({color:0xfff6de});
function mesh(parent,geometry,material,x,y,z){const m=new T.Mesh(geometry,material);parent.add(m);m.position.set(x,y,z);return m}
// Project the six subdivided faces onto a smaller box plus a spherical bevel.
function box(parent,mat,x,y,z,w,h,d,r){
  const geom=new T.BoxGeometry(w,h,d,32,32,24), {position,normal}=geom.attributes;
  const max=new T.Vector3(w/2-r,h/2-r,d/2-r),min=max.clone().negate(),v=new T.Vector3();
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);const base=v.clone().clamp(min,max);v.sub(base).normalize();normal.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(base);position.setXYZ(i,v.x,v.y,v.z);
  }
  return mesh(parent,geom,mat,x,y,z);
}
function disk(parent,mat,x,y,z,r,h){return mesh(parent,new T.CylinderGeometry(r,r,h,64),mat,x,y,z)}
function ball(parent,mat,x,y,z,r){return mesh(parent,new T.SphereGeometry(r,40,32),mat,x,y,z)}
box(head,orange,0,0,0,3.88,2.67,2.35,.8);
box(head,ink,0,0,.81,3.55,2.31,1.02,.505);
box(head,visor,0,.005,.88,3.42,2.18,1,.495);
const eyes=[];
for(const side of [-1,1]){
  eyes.push(box(head,lamp,.67*side,.045,1.38,.285,.79,.19,.094));
  for(const [mat,x,r,h] of [[ink,1.94,.69,.21],[cream,2.09,.62,.16],[orange,2.2,.51,.14],[ink,2.285,.205,.05]])disk(head,mat,x*side,0,0,r,h).rotation.z=Math.PI/2;
  for(let i=-1;i<=1;i++)box(head,ink,side*1.944,.84,i*.21,.025,.18,.069,.012).rotation.z=side*.3;
  const arm=box(model,orange,side*1.17,-1.49,0,.56,1.05,.82,.276);arm.rotation.z=side*.39;
  ball(model,ink,side*.94,-1.32,0,.28);
}
const aerial=group(head);aerial.position.set(.74,1.28,-.12);aerial.rotation.z=-.22;
disk(aerial,ink,0,.04,0,.18,.16);disk(aerial,metal,0,.37,0,.05,.57);ball(aerial,orange,0,.7,0,.2);
disk(model,ink,0,-1,0,.6,.52);box(model,cream,0,-1.62,0,1.9,1.21,1.51,.49);
disk(model,ink,0,-2.21,0,.57,.16);disk(model,orange,0,-2.32,0,.43,.09);
box(model,ink,0,-1.66,.737,.8,.29,.09,.043);
for(let i=-1;i<=1;i++)ball(model,i===-1?orange:lamp,i*.19,-1.66,.79,.055);
world.add(new T.HemisphereLight(0xfffaff,0xffd2ae,.44));
function light(x,y,z,intensity){const l=new T.DirectionalLight(0xfff8ee,intensity);l.position.set(x,y,z);world.add(l)}
light(-4,7,4,1.03);light(3,4,-4,1.1);light(5,0,2,.21);
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,drag=null,yaw=0,spin=0,px=0,py=0,t=0,last=0,visible=true;
function draw(now){
  if(!paused)t+=Math.min(.05,(now-last)/1000);last=now;
  spin=paused?yaw:spin+(yaw-spin)*.16;
  model.rotation.set(.14+.035*Math.sin(t),-.43+spin+.09*Math.sin(.83*t),.095);
  model.position.y=-.075+.074*Math.sin(t*1.9);
  head.rotation.set(py*.12,px*.19,.035*Math.cos(1.3*t));
  for(const eye of eyes)eye.scale.y=Math.min(1,.1+Math.abs(t%4.7-3.5)*11);
  render.render(world,camera);
}
function frame(now){if(visible&&!paused)draw(now);requestAnimationFrame(frame)}
new IntersectionObserver(([entry])=>visible=entry.isIntersecting).observe(canvas);
new ResizeObserver(()=>{render.setPixelRatio(Math.min(devicePixelRatio,2));render.setSize(canvas.clientWidth,canvas.clientHeight,false);draw(performance.now())}).observe(canvas);
function label(){button.textContent=paused?'▶':'Ⅱ';button.setAttribute('aria-label',paused?'Play motion':'Pause motion')}
button.onclick=()=>{paused=!paused;label()};label();
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,yaw}};
canvas.onpointermove=e=>{if(drag){yaw=drag.yaw+(e.clientX-drag.x)*7/canvas.clientWidth;if(paused)draw(performance.now())}};
canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();yaw+=e.key==='ArrowRight'?.35:-.35;if(paused)draw(performance.now())}};
window.addEventListener('pointermove',e=>{if(!paused&&!drag){px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1}});
requestAnimationFrame(frame);
})();