// Run from a trusted local terminal. Dry run by default; pass --apply to delete.
import {initializeApp,cert} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
const raw=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if(!raw)throw Error('FIREBASE_SERVICE_ACCOUNT_JSON is required.');
const account=JSON.parse(raw);
if(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!==account.project_id)throw Error('Project IDs must match.');
const db=getFirestore(initializeApp({credential:cert(account)}));
const apply=process.argv.includes('--apply'),now=Date.now();
const rooms=await db.collection('rooms').where('expiresAt','<=',now).limit(100).get();
const rates=await db.collection('rateLimits').where('updatedAt','<=',now-7*86400e3).limit(200).get();
console.log(`${apply?'DELETE':'DRY RUN'} in ${account.project_id}: ${rooms.size} expired rooms and ${rates.size} old rate entries.`);
if(apply){for(const doc of rooms.docs){const fresh=await doc.ref.get();if(fresh.exists&&fresh.data().expiresAt<=now)await db.recursiveDelete(doc.ref);}for(const doc of rates.docs){await db.runTransaction(async tx=>{const snap=await tx.get(doc.ref);if(snap.exists&&snap.data().updatedAt<=now-7*86400e3)tx.delete(doc.ref);});}console.log('Cleanup complete. Repeat to process another batch.');}else console.log('No data deleted. Use --apply after reviewing.');
