import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,doc,collection,getDoc,setDoc,onSnapshot,writeBatch,increment} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const config={apiKey:'AIzaSyB6CpTUVs5f5Dq_FN33lcDaJLloxGqnSng',authDomain:'dalwan-177ef.firebaseapp.com',projectId:'dalwan-177ef',storageBucket:'dalwan-177ef.firebasestorage.app',messagingSenderId:'304740340518',appId:'1:304740340518:web:3b47969dbb49154528a7e7'};
const app=initializeApp(config),auth=getAuth(app),db=initializeFirestore(app,{localCache:persistentLocalCache()});
const ARR=['items','rolls','orders','pays','buys','spays','exps','returns'],PF=['stage','note','reqs','ready'];
let base={data:{},jobs:{},progress:{},users:{}},raw={},local,unsubs=[],owner=false,live=false;
const copy=x=>JSON.parse(JSON.stringify(x));
const fail=e=>alert('لم تكتمل المزامنة: '+(e.code||e.message));
const isWorker=()=>me?.role=='عامل';
const ready=o=>Object.fromEntries(o.lines.map((l,n)=>[n,!!l.ready]).filter(x=>x[1]));

/* الحالة المحلية ← مستندات */
function docs(){
 const out={data:{},jobs:{},progress:{},users:{}};
 S.orders.forEach(o=>{if(o.sent){const p={stage:o.stage||'',note:o.note||'',reqs:o.reqs||[],ready:ready(o)};
  if(isWorker()||base.progress[o.id]||p.stage||p.note||p.reqs.length)out.progress[o.id]=p}});
 if(isWorker())return out;
 ARR.forEach(k=>S[k].forEach(r=>{r._k||=r.id?String(r.id):Date.now()+'-'+Math.random().toString(36).slice(2,8);
  const v=copy(r);if(k=='orders'){PF.forEach(f=>delete v[f]);v.lines.forEach(l=>delete l.ready)}
  out.data[k+'_'+r._k]={k,v}}));
 out.data.meta={k:'meta',v:copy({shop:S.shop,open:S.open,cfg:S.cfg,lists:S.lists})};
 S.orders.filter(o=>o.sent).forEach(o=>out.jobs[o.id]=copy({id:o.id,name:o.name,phone:o.phone||'',address:o.address||'',kind:o.kind||'',due:o.due||'',time:o.time||'',status:o.status,invoiced:!!o.invoiced,
  wins:wins(o).map(w=>({room:w.room,style:w.style,model:w.model||'',w:w.w,h:w.h,d:{mult:w.d?.mult||''}})),
  lines:o.lines.map(l=>({item:0,name:lname(l),unit:lunit(l),qty:l.qty,price:l.price,win:l.win||'',note:l.note||'',svc:!!l.svc}))}));
 out.jobs._items={list:S.items.map(i=>({id:i.id,type:i.type,color:i.color}))};
 if(owner)S.staff.forEach(u=>{const{uid,...v}=u;out.users[uid]=copy(v)});
 return out;
}
function push(){
 if(!live)return;
 const now=docs(),ops=[];
 for(const c in now){
  if(isWorker()&&c!='progress')continue;
  for(const id in now[c]){const n=now[c][id],b=base[c][id];if(JSON.stringify(n)==JSON.stringify(b))continue;
   if(c=='data'&&(n.k=='items'||n.k=='rolls')&&b)ops.push(bt=>bt.set(doc(db,c,id),{k:n.k,v:{...n.v,qty:increment(n.v.qty-b.v.qty)}},{merge:true}));
   else ops.push(bt=>bt.set(doc(db,c,id),n));
   base[c][id]=n}
  if(c!='progress')for(const id in base[c])if(!(id in now[c])&&(c!='users'||(owner&&base[c][id].role!='مدير'))){ops.push(bt=>bt.delete(doc(db,c,id)));delete base[c][id]}
 }
 while(ops.length){const bt=writeBatch(db);ops.splice(0,400).forEach(f=>f(bt));bt.commit().catch(fail)}
}

/* المستندات ← الحالة المحلية */
function build(){
 const n={...fresh(),user:{email:me.email},staff:S.staff};
 const prog=o=>{const p=raw.progress?.[o.id];if(p){Object.assign(o,{stage:p.stage,note:p.note,reqs:copy(p.reqs)});o.lines.forEach((l,i)=>l.ready=!!p.ready[i])}return o};
 if(isWorker()){
  n.items=(raw.jobs._items?.list||[]).map(i=>({...i,qty:0}));
  n.orders=Object.entries(raw.jobs).filter(([id])=>id!='_items').map(([,o])=>prog({...copy(o),sent:true}));
 }else{
  for(const{k,v}of Object.values(raw.data)){if(k=='meta')Object.assign(n,copy(v));else n[k].push(copy(v))}
  ARR.forEach(k=>n[k].sort((a,b)=>String(a._k).localeCompare(String(b._k),'en',{numeric:true})));
  n.orders.forEach(prog);
 }
 S=n;migrate();
 base=copy({data:{},jobs:{},progress:{},users:{},...raw});
 for(const id in base.progress)base.progress[id]={stage:base.progress[id].stage,note:base.progress[id].note,reqs:base.progress[id].reqs,ready:base.progress[id].ready};
}
let dirty=false;
function refresh(){if(['INPUT','SELECT'].includes(document.activeElement?.tagName)){dirty=true;return}dirty=false;build();render()}
document.addEventListener('focusout',()=>setTimeout(()=>dirty&&refresh(),200));

function listen(uid){
 const names=isWorker()?['jobs','progress']:['data','jobs','progress','users'],got=new Set();
 names.forEach(c=>unsubs.push(onSnapshot(collection(db,c),{includeMetadataChanges:true},s=>{
  raw[c]=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
  if(c=='users')S.staff=s.docs.filter(d=>d.id!=uid).map(d=>({uid:d.id,...d.data()}));
  if(!s.metadata.fromCache||s.size)got.add(c);
  if(!live){if(got.size<names.length)return;live=true;
   if(owner&&!Object.keys(raw.data).length&&local&&(local.items.length||local.orders.length)){
    S={...local,user:{email:me.email},staff:S.staff};migrate();base={data:{},jobs:{},progress:{},users:copy(raw.users)};push();return render()}
   build();return render()}
  if(!s.metadata.hasPendingWrites)refresh();
 },fail)));
}
window.save=async()=>{try{push()}catch(e){fail(e)}render()};

window.cloud={
 async login(d){
  const email=d.email.trim().toLowerCase();
  if(!email||d.pw.length<6)return alert('أدخل البريد وكلمة مرور من 6 خانات على الأقل');
  try{await signInWithEmailAndPassword(auth,email,d.pw)}
  catch(e){
   if(e.code=='auth/network-request-failed')return alert('لا يوجد اتصال بالإنترنت');
   if(!confirm('البريد أو كلمة المرور غير صحيحة. إن كنت صاحب المحل وهذه أول مرة، اضغط موافق لإنشاء حساب المدير.'))return;
   try{await createUserWithEmailAndPassword(auth,email,d.pw)}catch(x){alert('تعذر إنشاء الحساب: '+x.code)}
  }
 },
 async addUser(d){
  if(!owner)return alert('المدير فقط يضيف المستخدمين');
  const second=getApps2(),a=getAuth(second);
  try{const c=await createUserWithEmailAndPassword(a,d.email.trim(),d.pw);
   await setDoc(doc(db,'users',c.user.uid),{email:d.email.trim().toLowerCase(),role:d.role,name:d.name,phone:d.phone});await signOut(a);alert('تمت إضافة المستخدم')}
  catch(e){alert('تعذر إضافة المستخدم: '+e.code)}
 },
 out(){if(confirm('للدخول مرة أخرى تحتاج إلى الإنترنت. متابعة؟'))signOut(auth)}
};
let second;const getApps2=()=>second||=initializeApp(config,'second');

await window.localReady;
local=S.items.length||S.orders.length?copy(S):null;
onAuthStateChanged(auth,async u=>{
 unsubs.forEach(f=>f());unsubs=[];raw={};live=false;base={data:{},jobs:{},progress:{},users:{}};
 if(!u){me=null;cur=null;tab='home';S=fresh();migrate();return render()}
 try{
  const own=doc(db,'config','owner');let o=await getDoc(own);
  if(!o.exists()){await setDoc(own,{uid:u.uid});await setDoc(doc(db,'users',u.uid),{email:u.email,role:'مدير',name:'المدير',phone:''});o=await getDoc(own)}
  owner=o.data().uid==u.uid;
  const p=await getDoc(doc(db,'users',u.uid));
  if(!p.exists()){if(owner)await setDoc(doc(db,'users',u.uid),{email:u.email,role:'مدير',name:'المدير',phone:''});else{alert('هذا الحساب غير مصرح له');return signOut(auth)}}
  me={email:u.email,role:owner?'مدير':p.data().role};
  S=fresh();migrate();if(isWorker())S.staff=[{email:u.email,...p.data(),perm:{...p.data().perm,measure:false}}];
  $('main').textContent='جارٍ تحميل البيانات…';$('nav').innerHTML='';listen(u.uid);
 }catch(e){fail(e)}
});
