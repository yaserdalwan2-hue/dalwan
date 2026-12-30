const STATUS=['قيد القياس','قيد التفصيل','جاهز','تم التسليم والتركيب'];
const fresh=()=>({app:'dalwan',seq:1,shop:'دلوان للستائر والمفروشات',open:0,user:null,staff:[],rolls:[],spays:[],returns:[],items:[],orders:[],pays:[],buys:[],exps:[],lists:{
types:['أقمشة › شيفون','أقمشة › تعتيم','أقمشة › كتان','سكك ومواسير › سكة','إكسسوارات › حلقات','إكسسوارات › مسكات'],
colors:['بيج','أبيض','بني','رمادي'],rooms:['الصالون','غرفة النوم','المجلس'],styles:['حلقات','ويفي','كشكشة'],expenses:['إيجار','كهرباء','رواتب','نقل']}});
let db,S,tab='home',cur=null,pick={},who=null,me=null;
const STAGES=['استلمت','قص','خياطة','جاهز','خرج للتركيب','تم التركيب'];
const users=()=>S.user?[{...S.user,role:'مدير'},...S.staff]:[];
const $=q=>document.querySelector(q);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=v=>Math.round(parseFloat(String(v).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g,'.'))*100)||0;
const f=n=>(n/100).toLocaleString('en',{maximumFractionDigits:2});
const today=()=>new Date().toLocaleDateString('en-CA');
const sum=(a,g)=>a.reduce((t,x)=>t+g(x),0);
const item=id=>S.items.find(i=>i.id==id);
const iname=i=>`${i.type} — ${i.color}`;
const lineT=l=>Math.round(l.qty*l.price/100);
const rets=o=>S.returns.filter(x=>x.order==o.id);
const total=o=>sum(o.lines,lineT)+o.labor-sum(rets(o),x=>x.value);
const wins=o=>o.wins||(o.wins=[{room:o.room,style:o.style,w:o.w,h:o.h}]);
const rollOf=id=>S.rolls.find(x=>x.id==id);
const sups=()=>[...new Set(S.buys.map(b=>b.sup).filter(Boolean))];
const owed=n=>sum(S.buys.filter(b=>b.sup==n),b=>(b.total??b.paid)-b.paid)-sum(S.spays.filter(p=>p.sup==n),p=>p.amt);
const ckey=o=>o.name.trim()+' '+(o.phone||'');
async function hash(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']);
 return [...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},k,256))].join('.')}
const paid=o=>sum(S.pays.filter(p=>p.order==o.id),p=>p.amt);

const tx=(mode,fn)=>new Promise((ok,no)=>{const t=db.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)});
async function save(){try{await tx('readwrite',s=>s.put(S,'data'))}catch(e){alert('لم يتم الحفظ: '+e)}render()}

const input=(n,l,v='',t='text')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${t=='text'&&!['name','phone','shop','sup','no','address','note'].includes(n)?'inputmode="decimal"':''}></label>`;
const chips=(n,list)=>`<div class="chips">${list.map((x,i)=>`<label><input type="radio" name="${n}" value="${esc(x)}" ${i?'':'checked'}><span>${esc(x)}</span></label>`).join('')}</div>`;
const form=(act,body,btn)=>`<form data-f="${act}">${body}<button class="p">${btn}</button></form>`;
const card=h=>`<div class="card">${h}</div>`;
const btn=(a,v,t,c='')=>`<button type="button" class="${c}" data-a="${a}" data-v="${esc(v)}">${esc(t)}</button>`;

function picker(){
 const uniq=a=>[...new Set(a)];
 const cats=uniq(S.items.map(i=>i.type.split(' › ')[0]));
 const types=uniq(S.items.map(i=>i.type).filter(t=>t.split(' › ')[0]==pick.c));
 const cols=S.items.filter(i=>i.type==pick.t);
 const row=(a,l,sel)=>`<div class="chips">${l.map(([v,t])=>btn(a,v,t,v==sel?'on':'')).join('')}</div>`;
 return `<h2>إضافة مادة</h2>${S.items.length?row('cat',cats.map(c=>[c,c]),pick.c)+row('type',types.map(t=>[t,t.split(' › ')[1]||t]),pick.t)+row('item',cols.map(i=>[i.id,`${i.color} (${f(i.qty)} ${i.unit})`]),pick.i):'<p>أضف الأصناف من «المخزون» أولاً.</p>'}${pick.i?form('line','النافذة'+chips('win',wins(S.orders.find(x=>x.id==cur)).map((w,n)=>`${n+1}. ${w.room}`))+(S.rolls.some(x=>x.item==pick.i&&x.qty>0)?'التوب'+chips('roll',['بدون توب',...S.rolls.filter(x=>x.item==pick.i&&x.qty>0).map(x=>`${x.id}: ${x.no} (${f(x.qty)} م)`)]):'')+input('qty','الكمية')+input('price','سعر الوحدة',item(pick.i).price/100),'أضف المادة'):''}`;
}

const views={
home(){const inv=S.orders.filter(o=>o.invoiced);
 const cash=S.open+sum(S.pays,p=>p.amt)-sum(S.buys,b=>b.paid)-sum(S.spays,p=>p.amt)-sum(S.exps,e=>e.amt);
 const profit=sum(inv,o=>total(o)-sum(o.lines,l=>Math.round(l.qty*l.cost/100))+sum(rets(o),x=>x.cost))-sum(S.exps,e=>e.amt);
 const day=sum(S.pays.filter(p=>p.date==today()),p=>p.amt)-sum(S.buys.filter(p=>p.date==today()),p=>p.paid)-sum(S.spays.filter(p=>p.date==today()),p=>p.amt)-sum(S.exps.filter(p=>p.date==today()),p=>p.amt);
 return [['رصيد الصندوق',cash],['حركة اليوم',day],['المتبقي على الزبائن',sum(inv,o=>total(o)-paid(o))],['المستحق للموردين',sum(sups(),owed)],['صافي الربح (الكل)',profit]].map(([a,b])=>card(`${a}<h2>${f(b)}</h2>`)).join('');},
orders(){
 if(!cur)return form('order',input('name','اسم الزبون')+input('phone','الهاتف','','tel')+input('address','عنوان الزبون')+'الغرفة'+chips('room',S.lists.rooms)+'نوع التفصيل'+chips('style',S.lists.styles)+input('w','العرض (م)')+input('h','الارتفاع (م)')+input('due','تاريخ التسليم',today(),'date'),'إنشاء طلب')+S.orders.slice().reverse().map(o=>btn('open',o.id,`${o.id}. ${o.name} — ${o.status} — ${f(total(o))}`)).join('');
 const o=S.orders.find(x=>x.id==cur),t=total(o),p=paid(o);
 return `<div class="no">${btn('open','','رجوع')}</div>`+card(`<h2>${o.invoiced?'فاتورة':'طلب'} رقم ${o.id}</h2>${esc(S.shop)}<br>الزبون: ${esc(o.name)} — ${esc(o.phone)}<br>${wins(o).map((w,n)=>`النافذة ${n+1}: ${esc(w.room)}، ${esc(w.style)}، ${f(w.w)} × ${f(w.h)} م<br>`).join('')}التسليم: ${esc(o.due)}`)+
 card(o.lines.map((l,n)=>`<p>${l.win?esc(l.win)+' — ':''}${esc(iname(item(l.item)))}${l.roll?' (توب '+esc(rollOf(l.roll)?.no)+')':''}: ${f(l.qty)} × ${f(l.price)} = ${f(lineT(l))} ${o.invoiced?'':btn('delline',n,'حذف','no')}</p>`).join('')+`${rets(o).map(x=>`<p>مرتجع: ${esc(iname(item(o.lines[x.line].item)))} ${f(x.qty)} = -${f(x.value)}</p>`).join('')}<p>التفصيل والتركيب: ${f(o.labor)}</p><h2>الإجمالي ${f(t)}</h2>المدفوع ${f(p)} — المتبقي ${f(t-p)}`)+
 `<div class="no">${o.sent?card(`مرحلة العاملين: <b>${o.stage||'لم يستلموا بعد'}</b><br>${esc(o.note||'')}`):btn('send','','إرسال للخياطة','p')}${(o.reqs||[]).map((q,n)=>q.state=='بانتظار الموافقة'?card(`طلب إضافي: ${esc(iname(item(q.item)))} × ${f(q.qty)} ${btn('yes',n,'موافقة','p')} ${btn('no',n,'رفض')}`):'').join('')}<div class="chips">${STATUS.map(s=>btn('status',s,s,s==o.status?'on':'')).join('')}</div>${o.invoiced?(o.lines.length?'<h2>مرتجع</h2>'+form('ret',chips('line',o.lines.map((l,n)=>`${n+1}. ${iname(item(l.item))}`))+input('qty','الكمية المرتجعة')+input('back','المبلغ المعاد نقداً (0 إن لم تدفع)'),'تسجيل المرتجع'):'')+(rets(o).length?'':btn('cancel','','إلغاء اعتماد الفاتورة')):'<h2>نافذة إضافية</h2>'+form('win','الغرفة'+chips('room',S.lists.rooms)+'التفصيل'+chips('style',S.lists.styles)+input('w','العرض (م)')+input('h','الارتفاع (م)'),'أضف النافذة')+picker()+form('labor',input('labor','أجرة التفصيل والتركيب',o.labor/100),'حفظ الأجرة')+btn('approve','','اعتماد الفاتورة وخصم المخزون','p')}${form('pay',input('amt','دفعة / عربون'),'تسجيل الدفعة')}${btn('print','','طباعة أو حفظ PDF')}</div>`;},
stock(){return (S.items.length?S.items.map(i=>card(`${esc(iname(i))}<br><b>${f(i.qty)} ${i.unit}</b> — التكلفة ${f(i.cost)} — البيع ${f(i.price)}${S.rolls.filter(x=>x.item==i.id&&x.qty>0).map(x=>`<br>توب ${esc(x.no)}: ${f(x.qty)} م`).join('')}`)).join(''):'')+
 '<h2>شراء / إدخال بضاعة</h2>'+form('buy','النوع'+chips('type',S.lists.types)+'اللون'+chips('color',S.lists.colors)+'الوحدة'+chips('unit',['م','قطعة'])+input('qty','الكمية')+input('cost','تكلفة الوحدة')+input('price','سعر البيع')+input('no','رقم التوب (اختياري، للأقمشة)')+input('sup','المورد')+chips('how',['دفعت نقداً','آجل','رصيد افتتاحي'])+input('paid','المدفوع الآن (للآجل)'),'إدخال')},
accounts(){
 if(who){const[k,n]=[who[0],who.slice(2)];let rows=[];
  if(k=='c')S.orders.filter(o=>ckey(o)==n).forEach(o=>{if(o.invoiced){rows.push([o.date||'',`فاتورة ${o.id}`,total(o)+sum(rets(o),x=>x.value)]);rets(o).forEach(x=>rows.push([x.date,`مرتجع ${o.id}`,-x.value]))}S.pays.filter(p=>p.order==o.id).forEach(p=>rows.push([p.date,p.amt<0?'مبلغ معاد':'دفعة',-p.amt]))});
  else{S.buys.filter(b=>b.sup==n).forEach(b=>rows.push([b.date,'شراء',b.total??b.paid],[b.date,'مدفوع عند الشراء',-b.paid]));S.spays.filter(p=>p.sup==n).forEach(p=>rows.push([p.date,'دفعة',-p.amt]))}
  let bal=0;return `<div class="no">${btn('who','','رجوع')}</div><h2>كشف حساب: ${esc(n)}</h2>`+rows.filter(x=>x[2]).sort((a,b)=>a[0].localeCompare(b[0])).map(x=>card(`${x[0]} ${x[1]}: ${f(x[2])}<br><b>الرصيد ${f(bal+=x[2])}</b>`)).join('')+`<div class="no">${k=='s'?form('spay',input('amt','دفعة للمورد'),'تسجيل الدفعة'):''}${btn('print','','طباعة أو حفظ PDF')}</div>`}
 return '<h2>الزبائن</h2>'+[...new Set(S.orders.map(ckey))].map(n=>btn('who','c:'+n,n)).join('')+'<h2>الموردون</h2>'+sups().map(n=>btn('who','s:'+n,`${n} — المستحق ${f(owed(n))}`)).join('')},
money(){return '<h2>مصروف جديد</h2>'+form('exp',chips('kind',S.lists.expenses)+input('amt','المبلغ'),'تسجيل')+S.exps.slice(-20).reverse().map(e=>card(`${e.date} — ${esc(e.kind)}: ${f(e.amt)}`)).join('')},
more(){const names={types:'الأنواع (قسم › نوع)',colors:'الألوان',rooms:'الغرف',styles:'التفصيل',expenses:'المصروفات'};
 return form('shop',input('shop','اسم المحل',S.shop)+input('open','رصيد الصندوق الافتتاحي',S.open/100),'حفظ')+Object.entries(names).map(([k,n])=>card(`<h2>${n}</h2><div class="chips">${S.lists[k].map((x,i)=>btn('dellist',k+':'+i,x+' ✕')).join('')}</div>`+form('add:'+k,input('name','جديد'),'إضافة'))).join('')+(me.role=='مدير'?card('<h2>المستخدمون</h2>'+S.staff.map((u,n)=>btn('deluser',n,`${u.email} (${u.role}) ✕`)).join('')+form('user',input('email','بريد المستخدم','','email')+input('pw','كلمة المرور','','password')+chips('role',['عامل','مدخل بيانات']),'إضافة مستخدم')):'')+btn('backup','','تنزيل نسخة احتياطية','p')+btn('lock','','قفل التطبيق')+(me.role=='مدير'?'<label>استعادة نسخة<input type="file" accept=".json" id="restore"></label>':'')}
};
function worker(){
 const list=S.orders.filter(o=>o.sent),o=list.find(x=>x.id==cur);
 if(!o)return '<h2>طلبات العمل</h2>'+(list.map(o=>btn('open',o.id,`${o.id}. ${o.name} — ${o.stage||'جديد'} — ${o.due}`)).join('')||'<p>لا توجد طلبات مرسلة.</p>');
 return btn('open','','رجوع')+card(`<h2>طلب ${o.id}: ${esc(o.name)}</h2>${esc(o.phone)}<br>${esc(o.address)}<br>التسليم: ${esc(o.due)}<br>`+wins(o).map((w,n)=>`النافذة ${n+1}: ${esc(w.room)}، ${esc(w.style)}، ${f(w.w)} × ${f(w.h)} م<br>`).join(''))+
 '<h2>المستلزمات (اضغط عند التجهيز)</h2>'+o.lines.map((l,n)=>btn('ready',n,`${l.ready?'✓ ':''}${iname(item(l.item))} — ${f(l.qty)} ${item(l.item).unit}${l.win?' — '+l.win:''}`,l.ready?'p':'')).join('')+
 '<h2>مرحلة العمل</h2><div class="chips">'+STAGES.map(x=>btn('stage',x,x,x==o.stage?'on':'')).join('')+'</div>'+
 form('note',input('note','ملاحظة أو مشكلة',o.note||''),'حفظ الملاحظة')+
 (S.items.length?'<h2>طلب مادة إضافية</h2>'+form('req',chips('item',S.items.map(i=>`${i.id}: ${iname(i)}`))+input('qty','الكمية'),'إرسال للمدير'):'')+
 (o.reqs||[]).map(q=>card(`${esc(iname(item(q.item)))} × ${f(q.qty)} — ${q.state}`)).join('');}
function render(){
 if(!me){$('main').innerHTML=`<h2>${S.user?'تسجيل الدخول':'أنشئ حساب المدير'}</h2>`+form('login',input('email','البريد الإلكتروني','','email')+input('pw','كلمة المرور','','password'),'دخول');$('nav').innerHTML='';return}
 if(me.role=='عامل'){$('main').innerHTML=worker();$('nav').innerHTML=btn('open','','طلبات العمل','on')+btn('lock','','خروج');return}
 $('main').innerHTML=views[tab]();
 $('nav').innerHTML=Object.entries({home:'الرئيسية',orders:'الطلبات',stock:'المخزون',accounts:'الحسابات',money:'المصروفات',more:'المزيد'}).map(([k,v])=>btn('tab',k,v,k==tab?'on':'')).join('');
}

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;
 const a=b.dataset.a,v=b.dataset.v,o=S.orders.find(x=>x.id==cur);
 if(a=='tab'){tab=v;cur=null;pick={};who=null}
 else if(a=='who')who=v;
 else if(a=='lock'){me=null;cur=null;tab='home';pick={};who=null;sessionStorage.removeItem('in')}
 else if(a=='send'){o.sent=true;return save()}
 else if(a=='ready'){o.lines[v].ready=!o.lines[v].ready;return save()}
 else if(a=='stage'){o.stage=v;o.status=STATUS[v=='تم التركيب'?3:v=='جاهز'||v=='خرج للتركيب'?2:1];return save()}
 else if(a=='deluser'){if(!confirm('حذف المستخدم؟'))return;S.staff.splice(v,1);return save()}
 else if(a=='no'){o.reqs[v].state='مرفوض';return save()}
 else if(a=='yes'){const q=o.reqs[v],it=item(q.item);
  if(o.invoiced&&it.qty<q.qty)return alert('الكمية غير كافية');
  const price=confirm('تحميل ثمنها على الزبون؟ (إلغاء = مجاناً)')?it.price:0;
  o.lines.push({item:q.item,qty:q.qty,price,cost:it.cost,win:''});if(o.invoiced)it.qty-=q.qty;q.state='تمت الموافقة';return save()}
 else if(a=='open'){cur=+v||null;pick={}}
 else if(a=='cat')pick={c:v};
 else if(a=='type')pick={c:pick.c,t:v};
 else if(a=='item')pick.i=+v;
 else if(a=='print')return print();
 else if(a=='backup'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));l.download=`dalwan-${today()}.json`;l.click();return}
 else if(a=='status'){o.status=v;return save()}
 else if(a=='delline'){o.lines.splice(v,1);return save()}
 else if(a=='approve'){
  const need={};o.lines.forEach(l=>need[l.item]=(need[l.item]||0)+l.qty);
  const short=Object.keys(need).find(id=>item(id).qty<need[id]);
  const rn={};o.lines.forEach(l=>l.roll&&(rn[l.roll]=(rn[l.roll]||0)+l.qty));
  if(Object.keys(rn).some(id=>rollOf(id).qty<rn[id]))return alert('الكمية المتبقية في التوب غير كافية');
  if(short)return alert('الكمية غير كافية: '+iname(item(short)));
  if(!confirm('اعتماد الفاتورة؟'))return;
  o.lines.forEach(l=>{l.cost=item(l.item).cost;item(l.item).qty-=l.qty;if(l.roll)rollOf(l.roll).qty-=l.qty});o.invoiced=true;o.date=today();return save()}
 else if(a=='cancel'){if(!confirm('إلغاء الاعتماد وإرجاع المواد للمخزون؟'))return;o.lines.forEach(l=>{item(l.item).qty+=l.qty;if(l.roll)rollOf(l.roll).qty+=l.qty});o.invoiced=false;return save()}
 else if(a=='dellist'){const[k,i]=v.split(':');if(!confirm('حذف الخيار؟'))return;S.lists[k].splice(i,1);return save()}
 render();
});
document.addEventListener('submit',async e=>{
 e.preventDefault();
 const a=e.target.dataset.f,d=Object.fromEntries(new FormData(e.target)),o=S.orders.find(x=>x.id==cur);
 if(a=='login'||a=='user'){const email=d.email.trim().toLowerCase();
  if(!email||d.pw.length<6)return alert('أدخل البريد وكلمة مرور من 6 خانات على الأقل');
  if(a=='login'&&S.user){const u=users().find(u=>u.email==email);
   if(!u||await hash(d.pw,u.salt)!=u.hash)return alert('البريد أو كلمة المرور غير صحيحة');me=u}
  else{if(users().some(u=>u.email==email))return alert('البريد مستخدم');const salt=crypto.randomUUID(),u={email,salt,hash:await hash(d.pw,salt)};
   if(a=='user'){S.staff.push({...u,role:d.role});return save()}
   S.user=u;me={...u,role:'مدير'}}
  sessionStorage.setItem('in',email);cur=null;return save()}
 if(a=='note'){o.note=d.note;return save()}
 if(a=='req'){const q=num(d.qty);if(q<=0)return alert('أدخل الكمية');(o.reqs||=[]).push({item:parseInt(d.item),qty:q,state:'بانتظار الموافقة'});return save()}
 const need=v=>{if(v<=0)alert('أدخل رقماً أكبر من صفر');return v>0};
 if(a=='order'){if(!d.name.trim())return alert('أدخل اسم الزبون');cur=S.seq++;S.orders.push({...d,id:cur,w:num(d.w),h:num(d.h),status:STATUS[0],lines:[],labor:0})}
 else if(a=='line'){const q=num(d.qty);if(!need(q))return;o.lines.push({item:pick.i,qty:q,price:num(d.price),win:d.win,roll:parseInt(d.roll)||0});pick={}}
 else if(a=='win')wins(o).push({room:d.room,style:d.style,w:num(d.w),h:num(d.h)});
 else if(a=='ret'){const n=parseInt(d.line)-1,l=o.lines[n],q=num(d.qty),back=num(d.back);if(!need(q))return;
  if(q>l.qty-sum(rets(o).filter(x=>x.line==n),x=>x.qty))return alert('الكمية أكبر من المباع');
  if(back<0||back>paid(o))return alert('المبلغ المعاد أكبر من المدفوع');
  item(l.item).qty+=q;if(l.roll)rollOf(l.roll).qty+=q;
  S.returns.push({order:cur,line:n,qty:q,value:Math.round(q*l.price/100),cost:Math.round(q*l.cost/100),date:today()});
  if(back)S.pays.push({order:cur,amt:-back,date:today()})}
 else if(a=='spay'){const m=num(d.amt);if(!need(m))return;S.spays.push({sup:who.slice(2),amt:m,date:today()})}
 else if(a=='labor')o.labor=num(d.labor);
 else if(a=='pay'){const m=num(d.amt);if(!need(m))return;S.pays.push({order:cur,amt:m,date:today()})}
 else if(a=='buy'){const q=num(d.qty),c=num(d.cost),tot=Math.round(q*c/100),credit=d.how=='آجل',now=credit?num(d.paid):d.how=='دفعت نقداً'?tot:0;if(!need(q))return;
  if(credit&&!d.sup.trim())return alert('أدخل اسم المورد');
  if(now<0||now>tot)return alert('المدفوع أكبر من قيمة الشراء');
  let i=S.items.find(x=>x.type==d.type&&x.color==d.color);
  if(!i)S.items.push(i={id:S.seq++,type:d.type,color:d.color,unit:d.unit,qty:0,cost:0,price:0});
  i.cost=Math.round((i.qty*i.cost+q*c)/(i.qty+q));i.qty+=q;i.price=num(d.price)||i.price;
  if(d.no.trim()&&i.unit=='م')S.rolls.push({id:S.seq++,item:i.id,no:d.no.trim(),qty:q});
  S.buys.push({item:i.id,qty:q,sup:d.sup.trim(),total:d.how=='رصيد افتتاحي'?0:tot,paid:now,date:today()})}
 else if(a=='exp'){const m=num(d.amt);if(!need(m))return;S.exps.push({kind:d.kind,amt:m,date:today()})}
 else if(a=='shop'){S.shop=d.shop;S.open=num(d.open)}
 else if(a.startsWith('add:')){const n=d.name.trim();if(!n)return;S.lists[a.slice(4)].push(n)}
 save();
});
document.addEventListener('change',async e=>{
 if(e.target.id!='restore')return;
 try{const x=JSON.parse(await e.target.files[0].text());
  if(x.app!='dalwan'||!['items','orders','pays','buys','exps'].every(k=>Array.isArray(x[k]))||!x.lists)throw 0;
  if(confirm('ستُستبدل البيانات الحالية. متابعة؟')){S={...fresh(),...x,user:S.user};save()}
 }catch{alert('الملف ليس نسخة احتياطية من دلوان')}
});

const req=indexedDB.open('dalwan',1);
req.onupgradeneeded=()=>req.result.createObjectStore('s');
req.onsuccess=async()=>{db=req.result;S={...fresh(),...await tx('readonly',s=>s.get('data'))};me=users().find(u=>u.email==sessionStorage.getItem('in'))||null;render();navigator.storage?.persist?.()};
req.onerror=()=>$('main').textContent='تعذّر فتح قاعدة البيانات';
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
