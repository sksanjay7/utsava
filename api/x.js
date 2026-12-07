const crypto=require('crypto'),{PZ,canon}=require('./_puz.js');
const U=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL,K=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;
const ADMIN=process.env.ADMIN_PASS||'cryptix-admin',DUR=36e5,MAXSW=3;
const R=async(...c)=>{const x=await fetch(U,{method:'POST',headers:{Authorization:'Bearer '+K},body:JSON.stringify(c)}),j=await x.json();if(j.error)throw new Error(j.error);return j.result};
const J=s=>{try{return JSON.parse(s)}catch(e){return null}};
const getM=async()=>Object.assign({st:'running',lb:true,pAt:0,alog:[]},J(await R('GET','meta')));
const putM=m=>R('SET','meta',JSON.stringify(m));
const getT=async id=>J(await R('HGET','teams',String(id||'')));
const putT=t=>R('HSET','teams',t.id,JSON.stringify(t));
const allT=async()=>{const a=(await R('HGETALL','teams'))||[],o=[];for(let i=1;i<a.length;i+=2)o.push(J(a[i]));return o.filter(Boolean)};
const pub=t=>({id:t.id,name:t.name,college:t.college,dept:t.dept,idx:t.idx,score:t.score,start:t.start,done:t.done,dq:t.dq,pm:t.pm||0,reg:t.reg});
const blank=()=>({start:null,pm:0,idx:0,score:0,att:{},sol:{},log:[],done:null,sw:0,dq:false});
const hash=c=>crypto.createHash('sha256').update('cx27|'+c).digest('hex').slice(0,16);
module.exports=async(q,s)=>{try{
const b=typeof q.body=='string'?(J(q.body)||{}):(q.body||{}),a=b.a,now=Date.now(),m=await getM();
const out=o=>s.status(200).json({now,m:{st:m.st,lb:m.lb,pAt:m.pAt},...o});
const mine=async()=>{const t=await getT(b.id);return t&&String(b.nm||'').toLowerCase()===t.name.toLowerCase()?t:null};
const left=t=>DUR-(t.start?(t.done||(m.st=='paused'?m.pAt:now))-t.start-(t.pm||0):0);
if(a=='reg'){const f=b.f||{},ks=['n','l','m2','m3','c','d'];
 if(ks.some(k=>!String(f[k]||'').trim()))return out({err:'All fields are required.'});
 ks.forEach(k=>f[k]=String(f[k]).trim().slice(0,80));
 if(new Set([f.l,f.m2,f.m3].map(x=>x.toLowerCase())).size<3)return out({err:'Member names must be different.'});
 if((await allT()).some(x=>x.name.toLowerCase()==f.n.toLowerCase()))return out({err:'Team name already registered.'});
 const id='CRX-'+String(await R('INCR','cnt')).padStart(4,'0'),t={id,name:f.n,leader:f.l,m2:f.m2,m3:f.m3,college:f.c,dept:f.d,reg:now,...blank()};
 await putT(t);return out({me:t})}
if(a=='login'){const t=await getT(b.id);if(!t||t.name.toLowerCase()!==String(b.nm||'').trim().toLowerCase())return out({err:'Invalid Team ID or team name.'});return out({me:t})}
if(a=='sync'){const o={},t=b.id&&await mine();if(t)o.me=t;if(!b.lite)o.teams=(await allT()).map(pub);return out(o)}
if(a=='full'||a=='adm'){
 if(b.pw!==ADMIN)return s.status(401).json({err:'Wrong passcode.'});
 if(a=='adm'){const k=b.k,id=b.tid,lg=x=>{m.alog=(m.alog||[]).concat({ts:now,a:x}).slice(-100)};
  if(k=='st'&&['running','paused','ended'].includes(id)){const was=m.st;m.st=id;if(id=='paused')m.pAt=now;
   if(was=='paused'&&id=='running')for(const t of await allT())if(t.start&&!t.done){t.pm=(t.pm||0)+now-m.pAt;await putT(t)}
   lg('Competition set to '+id.toUpperCase())}
  else if(k=='lb'){m.lb=!m.lb;lg('Leaderboard visibility toggled')}
  else if(k=='dq'){const t=await getT(id);if(t){t.dq=!t.dq;await putT(t);lg('Disqualify/restore '+id)}}
  else if(k=='rs'){const t=await getT(id);if(t){Object.assign(t,blank());await putT(t);lg('Reset requested for '+id)}}
  else if(k=='cleardemo'){for(const t of await allT())if(/^CRX-D/.test(t.id))await R('HDEL','teams',t.id);lg('Demo teams deleted')}
  else if(k=='demo'){const n=(await allT()).length;for(let i=1;i<=8;i++){const id='CRX-D'+String(n+i).padStart(3,'0'),x=Math.floor(Math.random()*13);
   await putT({id,name:'Demo Team '+(n+i),leader:'A',m2:'B',m3:'C',college:'Demo College',dept:'CSE',reg:now,...blank(),start:now-Math.random()*9e5,idx:x,score:x*90,done:x>=12?now:null})}lg('Demo teams added')}
  await putM(m)}
 return out({teams:await allT(),alog:m.alog,full:1})}
const t=await mine();if(!t)return out({err:'Invalid team session. Please log in again.'});
if(a=='start'){if(m.st!='running'||t.dq)return out({err:'Not allowed.'});if(!t.start){t.start=now;await putT(t)}return out({me:t})}
if(a=='sub'){if(m.st!='running'||t.dq||t.done||!t.start||t.idx>=12||left(t)<=0)return out({err:'Submissions are closed.'});
 const p=PZ[t.idx],raw=String(b.raw||''),c=canon(p.in,raw);if(c==null)return out({err:'Invalid format for this puzzle.'});
 const ok=hash(c)===p.h;t.log.push({p:t.idx+1,a:raw.slice(0,40),ok,ts:now});
 if(ok){const w=t.att[t.idx]||0;t.score+=Math.max(0,100-10*w);t.sol[t.idx]=c;t.idx++;if(t.idx>=12)t.done=now}else t.att[t.idx]=(t.att[t.idx]||0)+1;
 await putT(t);return out({ok,me:t})}
if(a=='viol'){if(!t.start||t.done||t.dq||m.st!='running'||left(t)<=0)return out({me:t});
 t.sw=(t.sw||0)+1;t.log.push({p:t.idx+1,a:'TAB SWITCH #'+t.sw,ok:false,sw:1,ts:now});if(t.sw>=MAXSW)t.dq=true;await putT(t);return out({me:t})}
return out({err:'Bad request.'})
}catch(e){s.status(500).json({err:'Server error: '+e.message})}};
