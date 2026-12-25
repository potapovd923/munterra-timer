/* One instant for all screens. A reload after midnight keeps the greeting. */
const target = Date.parse('2027-01-01T00:00:00+03:00');
document.querySelector('strong').textContent = '2027';
const fields = [...document.querySelectorAll('b')];
const title = document.querySelector('h1');
const countdownTitle = title.textContent;
let correction = 0;
let nextTick;
function tick(){
  clearTimeout(nextTick);
  const remaining = target - (Date.now() + correction);
  const left = Math.max(0, Math.ceil(remaining / 1000));
  document.body.classList.toggle('done', !left);
  if(!left){
    title.textContent = 'С Новым годом!';
    return;
  }
  title.textContent = countdownTitle;
  const values = [Math.floor(left/86400), Math.floor(left/3600)%24, Math.floor(left/60)%60, left%60];
  values.forEach((v,i)=>{
    const s = String(v).padStart(i===0?1:2,'0');
    const field = fields[i];
    if(field.textContent===s) return;
    field.textContent=s;
    if(i===0) field.closest('section').className=s.length===3?'long':s.length===2?'double':'';
  });
  nextTick = setTimeout(tick, remaining - (left-1)*1000 + 2);
}

// HTTP Date is rounded to seconds. Keep accurate local clocks untouched.
// Pages may cache the file while its edge supplies a fresh Date on every response.
async function sampleTime(signal){
  const url = new URL(location.href);
  const start = Date.now();
  url.searchParams.set('_clock',start);
  const response = await fetch(url,{method:'HEAD',cache:'no-store',mode:'same-origin',signal});
  const end = Date.now();
  const stamp = Date.parse(response.headers.get('Date'));
  if(!response.ok || !Number.isFinite(stamp) || end-start>1500 || end<start) return null;
  return {stamp, midpoint:(start+end)/2, cached:Number(response.headers.get('Age'))>0};
}
let syncing = false;
async function syncClock(){
  if(!/^https?:$/.test(location.protocol) || syncing) return;
  syncing = true;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(), 5000);
  try{
    let sample = await sampleTime(controller.signal);
    if(!sample) return;
    if(sample.cached){
      // Reject a frozen Date header, even if the cached content is otherwise valid.
      await new Promise(resolve=>setTimeout(resolve,1200));
      const next = await sampleTime(controller.signal);
      if(!next || next.stamp<=sample.stamp ||
         Math.abs((next.stamp-sample.stamp)-(next.midpoint-sample.midpoint))>1100) return;
      sample = next;
    }
    const estimate = sample.stamp + 500 - sample.midpoint;
    if(Math.abs(estimate) <= 1000) correction = 0;
    else if(Math.abs(estimate-correction)>1000) correction = estimate;
    tick();
  }catch{
    // Offline or unsupported HEAD: retain the last successful correction.
  }finally{
    clearTimeout(timeout);
    syncing = false;
  }
}
function refreshClock(){
  tick();
  syncClock();
}
refreshClock();
if(/^https?:$/.test(location.protocol)) setInterval(syncClock, 5*60*1000);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden) refreshClock();
});
window.addEventListener('pageshow', event=>{if(event.persisted) refreshClock()});
