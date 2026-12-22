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
  const values = [Math.floor(left/3600), Math.floor(left/60)%60, left%60];
  values.forEach((v,i)=>{
    const s = String(v).padStart(2,'0');
    const field = fields[i];
    if(field.textContent===s) return;
    field.textContent=s;
    if(i===0) field.closest('section').className=s.length===4?'long':s.length===2?'short':'';
  });
  nextTick = setTimeout(tick, remaining - (left-1)*1000 + 2);
}

// HTTP Date is rounded to seconds. Keep accurate local clocks untouched.
// Only use a fresh, fast response from the site serving this timer.
let syncing = false;
async function syncClock(){
  if(!/^https?:$/.test(location.protocol) || syncing) return;
  syncing = true;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(), 4000);
  try{
    const url = new URL(location.href);
    const start = Date.now();
    url.searchParams.set('_clock',start);
    const response = await fetch(url,{method:'HEAD',cache:'no-store',mode:'same-origin',signal:controller.signal});
    const end = Date.now();
    const stamp = Date.parse(response.headers.get('Date'));
    if(!response.ok || !Number.isFinite(stamp) || Number(response.headers.get('Age'))>0 ||
       end-start>1500 || end<start) return;
    const estimate = stamp + 500 - (start+end)/2;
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
