(()=>{
  const controls=document.querySelector('#handles');
  const root=document.documentElement;
  const key='munterra.projection.v1';
  const empty={left:0,right:0,top:0,bottom:0};
  const opposite={left:'right',right:'left',top:'bottom',bottom:'top'};
  const horizontal=edge=>edge==='left'||edge==='right';
  const extent=edge=>horizontal(edge)?innerWidth:innerHeight;
  const direction=edge=>edge==='left'||edge==='top'?1:-1;
  let margins={...empty},drag,timeout;
  try{
    const stored=JSON.parse(localStorage.getItem(key));
    if(stored && Object.keys(empty).every(e=>Number.isFinite(stored[e]) && stored[e]>=0 && stored[e]+stored[opposite[e]]<=.801)){
      margins=stored;
    }
  }catch{}
  function save(){
    try{localStorage.setItem(key,JSON.stringify(margins))}catch{}
  }
  function apply(){
    for(const edge of Object.keys(empty)){
      const px=Math.round(margins[edge]*extent(edge))+'px';
      root.style.setProperty('--'+edge,px);
      root.style.setProperty('--'+edge+'-px',px);
    }
  }
  function reveal(){
    clearTimeout(timeout);
    root.classList.remove('idle');
    controls.classList.add('visible');
    if(!drag) timeout=setTimeout(()=>{
      controls.classList.remove('visible');
      root.classList.add('idle');
    },3000);
  }
  function adjust(edge,value){
    margins[edge]=Math.max(0,Math.min(.8-margins[opposite[edge]],value));
    apply();
  }
  const position=(event,edge)=>horizontal(edge)?event.clientX:event.clientY;
  controls.addEventListener('pointerdown',event=>{
    const button=event.target;
    const edge=button.dataset.edge;
    if(!edge || drag || event.button!==0) return;
    button.setPointerCapture(event.pointerId);
    drag={edge,id:event.pointerId,anchor:position(event,edge),initial:margins[edge]};
    reveal();
  });
  window.addEventListener('pointermove',event=>{
    reveal();
    if(drag && drag.id===event.pointerId){
      const {edge,anchor,initial}=drag;
      adjust(edge,initial+direction(edge)*(position(event,edge)-anchor)/extent(edge));
    }
  });
  function finish(event){
    if(!drag || event.pointerId!==drag.id) return;
    drag=null;
    save();
    reveal();
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture']) controls.addEventListener(name,finish);
  window.addEventListener('pointerdown',reveal);
  controls.addEventListener('focusin',reveal);
  window.addEventListener('keydown',event=>{
    if(drag || event.ctrlKey || event.metaKey || event.altKey) return;
    const edge=event.target.dataset?.edge;
    if(event.code==='KeyR'){
      margins={...empty};
      apply();
    }else if(edge){
      const keys=horizontal(edge)?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];
      if(!keys.includes(event.key)) return;
      const step=(event.key===keys[0]?-1:1)*(event.shiftKey?10:1);
      adjust(edge,margins[edge]+direction(edge)*step/extent(edge));
    }else return;
    event.preventDefault();
    save();
    reveal();
  });
  window.addEventListener('resize',apply);
  apply();
  root.classList.add('idle');
})();
