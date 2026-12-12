import {randomInt} from 'node:crypto';
import {admin} from '../../../lib/admin.js';
import {applyAction,makeRoom,GameError,privateViews} from '../../../lib/engine.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codeGen=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('');
const send=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const ALLOWED=new Set(['create','join','settings','start','reset','transfer','kick','leave','advance','clue','question','answer','chat','vote','guess','night']);
function rate(old,action,now){const r=old||{};const minute=Math.floor(now/60000),hour=Math.floor(now/3600000);const count=r.minute===minute?r.count||0:0;const creates=r.hour===hour?r.creates||0:0;const joins=r.hour===hour?r.joins||0:0;if(count>=90||(action==='create'&&creates>=6)||(action==='join'&&joins>=30))throw new GameError('Too many requests. Try again later.',429);return {minute,count:count+1,hour,creates:creates+(action==='create'?1:0),joins:joins+(action==='join'?1:0),updatedAt:now};}
export async function POST(request){
 try{
  const contentType=request.headers.get('content-type')||'';if(!contentType.includes('application/json'))return send({error:'JSON required.'},415);
  if(Number(request.headers.get('content-length'))>4096)return send({error:'Request too large.'},413);
  const token=request.headers.get('authorization')?.match(/^Bearer (\S+)$/)?.[1];if(!token)return send({error:'Session required.'},401);
  const raw=await request.text();if(raw.length>4096)return send({error:'Request too large.'},413);let body;try{body=JSON.parse(raw);}catch{return send({error:'Invalid request.'},400);}
  if(!body||!ALLOWED.has(body.action)||typeof body.data!=='object'||!body.data||Array.isArray(body.data))return send({error:'Invalid action.'},400);
  const {action,data}=body;const {auth,db}=admin();let uid;try{uid=(await auth.verifyIdToken(token)).uid;}catch{return send({error:'Session expired. Refresh and retry.'},401);}
  const code=action==='create'?codeGen():typeof body.code==='string'?body.code.trim().toUpperCase():'';
  if(!/^[A-HJ-NP-Z2-9]{6}$/.test(code))return send({error:'Enter a valid six-character room code.'},400);
  const roomRef=db.collection('rooms').doc(code),secretRef=roomRef.collection('internal').doc('state'),rateRef=db.collection('rateLimits').doc(uid);
  const result=await db.runTransaction(async tx=>{
   const now=Date.now();const [rateSnap,roomSnap,secretSnap]=await Promise.all([tx.get(rateRef),tx.get(roomRef),tx.get(secretRef)]);
   const nextRate=rate(rateSnap.data(),action,now);
   let next;let before=null;
   // Commit rate limits even for rejected valid requests; no partial game writes.
   try{
    if(action==='create'){if(roomSnap.exists)throw new GameError('Room code collision. Try again.',409);next=makeRoom(code,uid,data.name,data.game,now);next.privateViews=privateViews(next.room,next.secret);}
    else{if(!roomSnap.exists||!secretSnap.exists)throw new GameError('Room not found or expired.',404);before=roomSnap.data();next=applyAction(before,secretSnap.data(),uid,action,data,now);}
   }catch(e){if(e instanceof GameError){tx.set(rateRef,nextRate);return {error:e.message,status:e.status};}throw e;}
   tx.set(rateRef,nextRate);
   // A non-resolving night action must not emit a public room update.
   const samePublic=before&&JSON.stringify({...before,updatedAt:0})===JSON.stringify({...next.room,updatedAt:0});
   if(!samePublic)tx.set(roomRef,next.room);
   if(!before||JSON.stringify(secretSnap.data())!==JSON.stringify(next.secret))tx.set(secretRef,next.secret);
   // Write private views only when contents change. Avoid N writes for every chat message.
   const prior=before?privateViews(before,secretSnap.data()):{};
   for(const [id,view] of Object.entries(next.privateViews))if(JSON.stringify(view)!==JSON.stringify(prior[id]))tx.set(roomRef.collection('private').doc(id),view);
   for(const id of Object.keys(prior))if(!Object.hasOwn(next.privateViews,id))tx.delete(roomRef.collection('private').doc(id));
   return {code};
  });
  return result.error?send({error:result.error},result.status):send(result);
 }catch(e){if(e instanceof GameError)return send({error:e.message},e.status);console.error('PartyVerse action failed:',e?.code||e?.name||'unknown');return send({error:'Game server unavailable. Check setup or retry shortly.'},503);}
}
