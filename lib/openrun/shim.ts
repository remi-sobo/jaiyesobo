/**
 * The game was built to run as a Claude artifact, where window.claude gives it
 * saves and grading. This gives it the same two things from this site, so the
 * same game files run in both places.
 *
 * A save that doesn't go through is kept and sent again, so a dropped
 * connection never loses his progress. Plain browser JavaScript on purpose.
 */
export type ShimPlayer = { id: string; name: string; kind: string };
type ShimOpts = { api: string; lock: string; lockText: string; player: ShimPlayer | null };

// "<" is escaped so a name can never close the script tag it sits in.
const js = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

export const openrunShim = ({ api, lock, lockText, player }: ShimOpts) => `(()=>{
const API=${js(api)},LOCK=${js(lock)},ME=${js(player)},WHO=ME?{'x-openrun-player':ME.id}:{},wait={},busy={};
window.OPENRUN=ME&&{me:ME,async room(){const r=await fetch(API+'room',{cache:'no-store',headers:WHO});if(r.status===401)return null;if(!r.ok)throw Error('room');return r.json()}};
const bar=(t,link)=>{let b=document.getElementById('sitebar');if(!t){b&&b.remove();return}
 if(!b){b=document.createElement('div');b.id='sitebar';b.setAttribute('role','status');b.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:99999;background:#111;color:#fff;border:2px solid #e03a3e;border-radius:10px;padding:10px 14px;font:700 15px/1.3 Inter,sans-serif;text-align:center;max-width:90vw';document.body.append(b)}
 b.textContent=t+' ';if(link){const a=document.createElement('a');a.href=LOCK;a.textContent=${js(lockText)};a.style.color='#ff7a7d';b.append(a)}};
const put=async slot=>{if(busy[slot]||!(slot in wait))return;busy[slot]=1;const data=wait[slot],body=JSON.stringify({slot,data});
 try{const r=await fetch(API+'save',{method:'PUT',headers:{'content-type':'application/json',...WHO},body,keepalive:body.length<60000});
  if(r.ok||r.status===409||r.status===400||r.status===413){if(wait[slot]===data)delete wait[slot];bar(r.ok?'':r.status===409?'A newer game is saved from another device. Reload to get it.':'That save did not go through. Tell Dad.')}
  else if(r.status===401)bar('Your game is safe on this device. To save it online,',true)}
 catch(e){}busy[slot]=0};
setInterval(()=>{for(const s in wait)put(+s)},6000);
const db={doc:p=>{const slot=+p.slice(-1);return{
 async get(){const r=await fetch(API+'save',{cache:'no-store',headers:WHO});if(r.status===401)location.href=LOCK;if(!r.ok)throw Error('save');const d=(await r.json()).saves[slot];return{exists:!!d,data:()=>d}},
 async set(d){wait[slot]=d;await put(slot)},
 async delete(){wait[slot]=null;await put(slot)}}}};
const ask=async(prompt,json,signal)=>{let r;try{r=await fetch(API+'ask',{method:'POST',headers:{'content-type':'application/json',...WHO},body:JSON.stringify({prompt,json}),signal})}catch(e){throw{code:signal&&signal.aborted?'cancelled':'offline'}}
 if(r.status===401)throw{code:'session_expired'};if(r.status===429)throw{code:'rate_limited'};if(!r.ok)throw{code:'failed'};return r.json()};
const sample=async(p,o={})=>{const x=await ask(p,false,o.signal);if(o.onText)o.onText(x);return x};
const care=t=>{const d=document.createElement('div');d.setAttribute('role','alertdialog');d.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.8);display:grid;place-items:center;padding:20px';const c=document.createElement('div');c.style.cssText='background:#fff;color:#111;border-radius:14px;padding:24px;max-width:420px;font:600 19px/1.45 Inter,sans-serif';c.textContent=t;const b=document.createElement('button');b.textContent='OK';b.style.cssText='display:block;margin-top:18px;padding:12px 26px;font:700 17px Inter,sans-serif;border:0;border-radius:10px;background:#e03a3e;color:#fff';b.addEventListener('click',()=>d.remove());c.append(b);d.append(c);document.body.append(d);b.focus()};
sample.json=async(p,o={})=>{const x=await ask(p,true,o.signal);if(x.care)care(x.care);return x.value};
window.claude={use:async n=>n==='db'?db:n==='sample'&&(!ME||ME.kind==='jaiye')?sample:null};
})();`;

/** Jaiye's page behind his PIN, for before the players table exists. */
export const OPENRUN_SHIM = openrunShim({ api: "/api/me/openrun/", lock: "/me/lock?next=/me/openrun", lockText: "Enter PIN", player: null });
