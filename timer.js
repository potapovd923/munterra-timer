document.addEventListener('dblclick',event=>{
  if(event.target.closest('#handles')) return;
  if(document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
});

// The original gold render forms the front face. Recessed slices add depth on turns.
const star=document.querySelector('.star');
const front=document.createElement('div');
front.className='facet';
front.append(star.firstElementChild);
star.append(front);
for(let z=1;z<=5;z++){
  const layer=front.cloneNode(true);
  layer.style.transform='translateZ(-'+z+'px)';
  star.append(layer);
}
const weather=document.querySelector('#weather');
const air=weather.getContext('2d');
const random=Math.random;
// Cache small, irregular clusters of snow crystals at several focus distances.
function makeFlake(blur){
  const tile=document.createElement('canvas');
  tile.width=tile.height=64;
  const brush=tile.getContext('2d');
  for(let n=0;n<18;n++){
    const angle=random()*Math.PI*2;
    const dist=Math.sqrt(random())*14;
    const x=32+Math.cos(angle)*dist,y=32+Math.sin(angle)*dist*.8;
    const radius=4+random()*5+blur;
    const g=brush.createRadialGradient(x,y,0,x,y,radius);
    g.addColorStop(0,'rgba(255,255,255,.95)');
    g.addColorStop(.4,'rgba(255,254,248,'+(.78/(1+blur*.3))+')');
    g.addColorStop(1,'rgba(255,255,255,0)');
    brush.fillStyle=g;
    brush.fillRect(x-radius,y-radius,2*radius,2*radius);
  }
  return tile;
}
const textures=[1,3,9].map(blur=>Array.from({length:6},()=>makeFlake(blur)));
const flakes=Array.from({length:205},()=>{
  const depth=random()**1.8;
  const bank=textures[depth>.91?2:depth>.65?1:0];
  return {x:random(),y:random(),depth,phase:random()*Math.PI*2,
    speed:(.033+depth*.092)*(.78+random()*.44),
    spin:(random()-.5)*1.8,
    size:(2.2+depth*7.7+(depth>.91?3:0))*(.8+random()*.4),
    texture:bank[Math.floor(random()*bank.length)]};
}).sort((a,b)=>a.depth-b.depth);
const scene=document.querySelector('#scene');
let w,h,scale;
function resize(){
  w=scene.clientWidth;h=scene.clientHeight;
  if(!w || !h) return;
  const dpi=Math.min(devicePixelRatio,2);
  weather.width=w*dpi;weather.height=h*dpi;
  air.scale(dpi,dpi);
  scale=Math.max(.65,Math.min(w/1280,h/720));
  // Scale each layer uniformly. Extra space changes the layout, not glyph proportions.
  const content=Math.min(w/1370,h/1080);
  const frame=Math.min(h/1080,w/1920)*(1+Math.max(0,1-w/h)*.57);
  const extra=Math.max(0,h-1080*content);
  const layout={
    width:w+'px',height:h+'px',content,frame,
    'frame-w':w/frame+'px','frame-h':h/frame+'px',
    'star-size':Math.min(w/920,h/1080),
    'star-y':(h/2-345*content-extra*.15)+'px',
    'year-y':(932+extra*.14/content)+'px'
  };
  for(const [name,value] of Object.entries(layout)) scene.style.setProperty('--'+name,value);
}
resize();
const boundsObserver=new ResizeObserver(()=>{
  if(w!==scene.clientWidth || h!==scene.clientHeight){
    resize();
    draw(performance.now()/1000);
  }
});
boundsObserver.observe(scene);
addEventListener('resize',resize);
function draw(t){
  air.clearRect(0,0,w,h);
  for(const f of flakes){
    const d=f.depth;
    const phase=t*(.55+d*.66)+f.phase;
    const x=((f.x+t*f.speed*.10)%1)*(w+180*scale)-90*scale+
      scale*((12+25*d)*Math.sin(phase)+24*Math.sin(.31*t));
    const y=((f.y+t*f.speed)%1)*(h+70*scale)-35*scale+scale*4*Math.cos(phase);
    const r=scale*f.size;
    const flutter=.81+.19*Math.cos(phase*1.8);
    const overTimer=Math.max(0,1-Math.pow(Math.abs(x/w-.5)/.37,6)-Math.pow(Math.abs(y/h-.51)/.2,6));
    air.globalAlpha=(.46+.38*d+.12*Math.sin(phase*1.7))*(d>.91?.55:1)*(1-.55*overTimer);
    air.save();
    air.translate(x,y);
    air.rotate(f.phase+t*f.spin);
    air.drawImage(f.texture,-r,-r*flutter,2*r,2*r*flutter);
    air.restore();
  }
}
let previous=-100;
function animate(ms){
  if(ms-previous>=1000/32){draw(ms/1000);previous=ms}
  requestAnimationFrame(animate);
}
draw(0);
if(!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(animate);
else addEventListener('resize',()=>draw(0));

