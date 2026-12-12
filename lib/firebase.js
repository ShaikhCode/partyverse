import {getApp,getApps,initializeApp} from 'firebase/app';
import {getAuth,onAuthStateChanged,signInAnonymously} from 'firebase/auth';
import {getFirestore} from 'firebase/firestore';
const config={apiKey:process.env.NEXT_PUBLIC_FIREBASE_API_KEY,authDomain:process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,projectId:process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,storageBucket:process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,messagingSenderId:process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,appId:process.env.NEXT_PUBLIC_FIREBASE_APP_ID};
export const configured=Boolean(config.apiKey&&config.projectId&&config.authDomain&&config.appId);
let session;
export function services(){if(!configured)throw new Error('Firebase web configuration is missing. Follow the README.');const app=getApps().length?getApp():initializeApp(config);return {auth:getAuth(app),db:getFirestore(app)};}
export async function userSession(){const {auth}=services();if(!session){session=(async()=>{await new Promise((resolve,reject)=>{const stop=onAuthStateChanged(auth,()=>{stop();resolve();},reject);});return auth.currentUser||(await signInAnonymously(auth)).user;})().catch(e=>{session=null;throw e;});}return session;}
export async function gameAction(action,code,data){const user=await userSession();const token=await user.getIdToken();const res=await fetch('/api/game',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({action,code,data})});let json;try{json=await res.json();}catch{throw new Error('The game server returned an invalid response.');}if(!res.ok)throw new Error(json.error||'Request failed.');return json;}
