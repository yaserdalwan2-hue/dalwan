const STATUS=['قيد القياس','قيد التفصيل','جاهز','تم التسليم والتركيب'];
const fresh=()=>({app:'dalwan',seq:1,shop:'دلوان للستائر والمفروشات',open:0,user:null,staff:[],rolls:[],spays:[],returns:[],items:[],orders:[],pays:[],buys:[],exps:[],cfg:{...CFG},lists:{extras:Object.keys(EXTRA),
types:['أقمشة › شيفون','أقمشة › تعتيم','أقمشة › كتان','سكك ومواسير › سكة','إكسسوارات › حلقات','إكسسوارات › مسكات'],
colors:['بيج','أبيض','بني','رمادي'],rooms:['الصالون','غرفة النوم','المجلس'],styles:['حلقات','ويفي','كشكشة'],expenses:['إيجار','كهرباء','رواتب','نقل']}});
let db,S,tab='home',cur=null,pick={},who=null,me=null;
const CFG={rate:0,ring_m:2.5,zam_m:2,wave_m:2.75,turk_m:3,sew:300,sew_zam:150,lining:300,rod:300,chrome:750,wave:1250,turk2:350,turk3:450,corner:100,bracket:100,cap:100,ring:5,install:500,min:3.5,round:4,maxh:280};
const CFGN={rate:'سعر صرف الدولار (ل.س)',ring_m:'معامل الحلقات',zam_m:'معامل الزم',wave_m:'معامل الويفي',turk_m:'معامل التركي',sew:'خياطة المتر',sew_zam:'خياطة الزم',lining:'متر البطانة',rod:'متر البوري الجيد',chrome:'متر البوري الكروم',wave:'متر سكة الويفي',turk2:'متر التركية مسارين',turk3:'متر التركية 3 مسارات',corner:'الزاوية',bracket:'الحمالة',cap:'الطبة',ring:'الحلقة',install:'تركيب الشباك',min:'رفع القماش الواحد ابتداءً من (م)',round:'يرفع إلى (م)',maxh:'أقصى ارتفاع (سم)'};
const STY={'حلقات':['ring_m','sew'],'زم':['zam_m','sew_zam'],'ويفي':['wave_m','sew'],'تركي':['turk_m','sew']};
const RODS={'بوري جيد':'rod','بوري كروم':'chrome','سكة ويفي':'wave','تركية مسارين':'turk2','تركية 3 مسارات':'turk3'};
const EXTRA={'كوي':0,'زاوية':'corner','حمالة':'bracket','طبة':'cap','حلقة':'ring'};
const RG='بواري وسكك › ';
const nid=()=>Date.now()*100+Math.floor(Math.random()*100);
const oid=()=>{let d=+localStorage.dev;if(!d)d=localStorage.dev=100+Math.floor(Math.random()*900);return(Math.floor(Math.max(0,...S.orders.map(o=>o.id))/1000)+1)*1000+d};
const cf=k=>Math.round(S.cfg[k]*100);
const lname=l=>l.item?iname(item(l.item)):l.name;
const lunit=l=>l.item?item(l.item).unit:(l.unit||'');
const syp=(usd,rate)=>Math.round(usd*(rate||100)/100);
const sel=(n,l,opts,v)=>`<label>${l}<select name="${n}">${opts.map(([k,t])=>`<option value="${esc(k)}" ${k==v?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const same=a=>a.map(x=>[x,x]);
const PERM={calc:true,prices:true,measure:false,stage:true};
const PERMN={calc:'طريقة الحساب',prices:'أسعار البيع',measure:'إضافة شباك',stage:'مرحلة العمل وطلب المواد'};
const perm=()=>({...PERM,...S.staff.find(u=>u.email==me.email)?.perm});
const when=o=>`${o.kind||'تسليم'}: ${o.due||''} ${o.time||''}`;
const byDue=(a,b)=>((a.due||'')+(a.time||'')).localeCompare((b.due||'')+(b.time||''));
function alerts(list){const d=new Date();d.setDate(d.getDate()+1);const tm=d.toLocaleDateString('en-CA'),t=today();
 return list.filter(o=>o.due&&o.due<=tm&&o.status!=STATUS[3]).sort(byDue).map(o=>card(`🔔 <b>${o.due<t?'متأخر':o.due==t?'اليوم':'غداً'}</b> — ${esc(when(o))} — ${esc(o.name)}`)).join('')}
const whenFields=o=>sel('kind','نوع الموعد',same(['تركيب','تسليم']),o.kind||'تركيب')+input('due','التاريخ',o.due||today(),'date')+input('time','الساعة',o.time||'10:00','time');
function ics(o){const st=o.due.replace(/-/g,'')+'T'+(o.time||'10:00').replace(':','')+'00';
 const clean=x=>String(x||'').replace(/[\\;,\n]/g,' ');
 const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:dalwan','BEGIN:VEVENT',`UID:dalwan-${o.id}`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART:${st}`,'DURATION:PT1H',`SUMMARY:${clean(`${o.kind||'تسليم'} - ${o.name}`)}`,`LOCATION:${clean(o.address)}`,`DESCRIPTION:${clean(o.phone)}`,'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:dalwan','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
 const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));l.download=`dalwan-${o.id}.ics`;l.click()}
function wa(u,o){let p=String(u.phone||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');p=p.startsWith('00')?p.slice(2):p.startsWith('0')?'963'+p.slice(1):p;
 const msg=[when(o),`الزبون: ${o.name} ${o.phone||''}`,`العنوان: ${o.address||''}`,...wins(o).map((w,n)=>`شباك ${n+1}: ${w.room}، ${w.style}، ${w.model||''}، ${f(w.w)}×${f(w.h)} م`),...o.lines.filter(l=>!l.svc).map(l=>`- ${lname(l)}: ${f(l.qty)} ${lunit(l)} ${l.win||''}`)].join('\n');
 return `<a class="btn" target="_blank" href="https://wa.me/${p}?text=${encodeURIComponent(msg)}">واتساب: ${esc(u.name||u.email)}</a>`}
function calc(){
 const fabrics=[['','بدون اختيار من المخزون']];
 S.items.filter(i=>i.unit=='م'&&!i.type.startsWith(RG)).forEach(i=>{fabrics.push([i.id,`${iname(i)} (${f(i.qty)} م)`]);S.rolls.filter(x=>x.item==i.id&&x.qty>0).forEach(x=>fabrics.push([`${i.id}|${x.id}`,`${iname(i)} — توب ${x.no} (${f(x.qty)} م)`]))});
 return '<h2>إضافة شباك أو باب</h2>'+form('win',sel('kind','الفتحة',same(['شباك','باب']))+sel('room','الغرفة',same(S.lists.rooms))+sel('style','التفصيل',same(Object.keys(STY)),'حلقات')+input('mult','معامل الكشكشة',S.cfg.ring_m)+input('w','العرض (م)')+input('h','الارتفاع (م)')+sel('model','الموديل',same(['تول','ساتان','تول مع ساتان']))+sel('f1','قماش التول (أو القماش الواحد)',fabrics)+sel('f2','قماش الساتان (عند الموديلين)',fabrics)+sel('lining','البطانة',same(['بدون','مع بطانة']))+sel('pieces','القطع (عند قماش واحد)',same(['قطعة واحدة','قطعتان']))+sel('mount','زوايا / حمالات سقف',same(['زاوية','حمالة سقف','بدون']))+sel('rod','البوري / السكة',same([...Object.keys(RODS),IRON]))+input('iprice','بوري الحديد: سعر البيع (ل.س)')+input('icost','بوري الحديد: التكلفة (ل.س)')+sel('color','لون الإكسسوار',same(['ذهبي','بني','برونز','فضي']))+input('m1','أمتار التول يدوياً (اختياري)')+input('m2','أمتار الساتان يدوياً (اختياري)')+input('count','عدد الفتحات المتشابهة',1),'احسب وأضف');
}
function addWindow(o,d){
 const w=num(d.w),h=num(d.h),mult=num(d.mult)/100,both=d.model=='تول مع ساتان';
 if(w<=0||h<=0||mult<=0)return alert('أدخل العرض والارتفاع والمعامل');
 if(both&&w<200)return alert('الشباك أقل من 2 م: اختر قماشاً واحداً');
 if(h>S.cfg.maxh&&!confirm(`تنبيه: الارتفاع أكبر من ${S.cfg.maxh} سم، أخبر الزبون. متابعة؟`))return;
 const need=Math.round(w*mult),wave=d.style=='ويفي';
 const half=x=>{const f=Math.floor(x/50)*50;return x-f<=15?f:f+50},quarter=x=>Math.ceil(x/25)*25;
 let m1,m2=0;
 if(both){const total=half(need);
  m1=num(d.m1)||(wave?quarter(need/2+25):Math.max(cf('round'),Math.floor(total/100)*50));
  m2=num(d.m2)||(wave?m1:Math.max(0,total-m1))}
 else{m1=num(d.m1)||(wave?quarter(need+25):half(need));
  if(!num(d.m1)&&!wave&&m1>=cf('min')&&m1<cf('round')){m1=cf('round');alert(`تنبيه: رُفع القماش إلى ${f(m1)} م`)}}
 const door=d.kind=='باب',room=d.room+(door?' (باب)':'');
 const id=nid(),n=wins(o).length+1,win=`${n}. ${room}`,L=[];
 const add=(x)=>L.push({item:0,qty:100,price:0,unit:'',win,wid:id,...x});
 const fabric=(v,q,name)=>{if(!v)return add({name:name+' (أدخل السعر)',qty:q,unit:'م'});const[i,roll]=String(v).split('|').map(Number);add({item:i,roll:roll||0,qty:q,price:item(i).price})};
 fabric(d.f1,m1,d.model=='ساتان'?'ساتان':'تول');
 if(m2)fabric(d.f2,m2,'ساتان');
 if(d.lining=='مع بطانة')add({name:'بطانة',qty:m1,unit:'م',price:cf('lining')});
 add({name:'خياطة '+d.style,qty:m1+m2,unit:'م',price:cf(STY[d.style][1]),svc:true});
 const len=Math.max(2,Math.ceil(w/100)),rod=d.rod.startsWith('بوري');
 if(d.rod==IRON){if(!num(d.iprice))return alert('اكتب سعر بيع بوري الحديد');add({name:`${IRON} (${len} م)`,qty:100,unit:'قطعة',price:num(d.iprice),fix:num(d.icost)})}
 else{if(len*100>maxLen(d.rod))return alert(`لا يوجد «${d.rod}» أطول من ${maxLen(d.rod)/100} م، ولا نوصل`);
  const track=!rod,stock=S.items.find(i=>i.type==RG+d.rod&&(track||i.color==d.color)),name=d.rod+(track?'':` — ${d.color}`);
  if(!stock||!S.rolls.some(x=>x.item==stock.id&&x.qty>=len*100))alert(`تنبيه: لا توجد قطعة «${name}» بطول ${len} م في المخزون.`);
  add({...(stock?{item:stock.id}:{name,unit:'م'}),qty:len*100,price:cf(RODS[d.rod]),note:rod?`يشمل: طبّتان، ${len} حمالة${d.style=='حلقات'?'':`، ${len*7} حلقة`}`:''})}
 if(d.mount!='بدون')add({name:`${d.mount} — ${d.color}`,qty:len*100,unit:'قطعة',price:cf('corner')});
 add({name:'تركيب',price:cf('install'),svc:true});
 const count=Math.min(30,Math.max(1,Math.round(num(d.count)/100)||1));
 for(let k=0;k<count;k++){const wid=k?nid():id,label=`${wins(o).length+1}. ${room}`;
  wins(o).push({id:wid,room,style:d.style,model:d.model+(!both&&d.pieces=='قطعتان'?' (قطعتان)':'')+(d.lining=='مع بطانة'?' + بطانة':''),w,h,d});o.lines.push(...L.map(x=>({...x,wid,win:label})))}
 return true;
}
const IRON='بوري حديد تفصيل';
const maxLen=t=>t=='بوري جيد'?500:600;
const isPipe=i=>i&&i.type.startsWith(RG);
const canEdit=()=>me&&(me.role=='مدير'||!!me.perm?.edit);
function approve(o){
 const need={},left={},use=[];
 for(const l of o.lines){if(!l.item)continue;const i=item(l.item);need[l.item]=(need[l.item]||0)+l.qty;
  if(need[l.item]>i.qty)return 'الكمية غير كافية: '+iname(i);
  let roll=l.roll;
  if(isPipe(i)&&S.rolls.some(x=>x.item==i.id)){const c=S.rolls.filter(x=>x.item==i.id&&(left[x.id]??x.qty)>=l.qty).sort((a,b)=>(left[a.id]??a.qty)-(left[b.id]??b.qty))[0];
   if(!c)return 'لا توجد قطعة بطول كافٍ: '+iname(i);roll=c.id}
  if(roll){const x=rollOf(roll);left[roll]=(left[roll]??x?.qty??0)-l.qty;if(left[roll]<0)return 'الكمية المتبقية في التوب غير كافية'}
  use.push([l,roll])}
 o.lines.forEach(l=>{if(!l.item)l.cost=l.fix||0});
 use.forEach(([l,roll])=>{const i=item(l.item);l.roll=roll||0;l.cost=i.cost;i.qty-=l.qty;if(roll)rollOf(roll).qty-=l.qty});
 use.forEach(([l,roll])=>{const x=roll&&rollOf(roll),i=item(l.item);if(isPipe(i)&&x&&x.qty>0&&x.qty<100){l.waste=x.qty;i.qty-=x.qty;x.qty=0;l.cost=Math.round(i.cost*(l.qty+l.waste)/l.qty)}});
 o.invoiced=true;o.date||=today();
}
function unapprove(o){o.lines.forEach(l=>{if(!l.item)return;const q=l.qty+(l.waste||0),x=l.roll&&rollOf(l.roll);item(l.item).qty+=q;if(x)x.qty+=q;delete l.waste});o.invoiced=false}
function change(o,fn){if(!canEdit())return alert('ليست لديك صلاحية التعديل');if(rets(o).length)return alert('لا يعدّل طلب عليه مرتجع');
 const was=o.invoiced;if(was)unapprove(o);fn();if(was){const e=approve(o);if(e)alert(e+' — بقي الطلب غير معتمد')}save()}
let editW=null;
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

const migrate=()=>{S.cfg={...CFG,...S.cfg};S.lists={...fresh().lists,...S.lists};
 const merge=(k,a)=>S.lists[k]=[...new Set([...S.lists[k],...a])];merge('types',Object.keys(RODS).map(x=>RG+x));merge('colors',['ذهبي','بني','برونز','فضي'])};
const tx=(mode,fn)=>new Promise((ok,no)=>{const t=db.transaction('s',mode),r=fn(t.objectStore('s'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)});
async function save(){try{await tx('readwrite',s=>s.put(S,'data'))}catch(e){alert('لم يتم الحفظ: '+e)}render()}

const input=(n,l,v='',t='text')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${t=='text'&&!['name','name2','phone','shop','sup','no','address','note'].includes(n)?'inputmode="decimal"':''}></label>`;
const chips=(n,list)=>`<div class="chips">${list.map((x,i)=>`<label><input type="radio" name="${n}" value="${esc(x)}" ${i?'':'checked'}><span>${esc(x.replace(/^\d+: /,''))}</span></label>`).join('')}</div>`;
const form=(act,body,btn)=>`<form data-f="${act}">${body}<button class="p">${btn}</button></form>`;
const card=h=>`<div class="card">${h}</div>`;
const btn=(a,v,t,c='')=>`<button type="button" class="${c}" data-a="${a}" data-v="${esc(v)}">${esc(t)}</button>`;

function picker(){
 const uniq=a=>[...new Set(a)];
 const cats=uniq(S.items.map(i=>i.type.split(' › ')[0]));
 const types=uniq(S.items.map(i=>i.type).filter(t=>t.split(' › ')[0]==pick.c));
 const cols=S.items.filter(i=>i.type==pick.t);
 const row=(a,l,sel)=>`<div class="chips">${l.map(([v,t])=>btn(a,v,t,v==sel?'on':'')).join('')}</div>`;
 return `<h2>مادة من المخزون</h2>${S.items.length?row('cat',cats.map(c=>[c,c]),pick.c)+row('type',types.map(t=>[t,t.split(' › ')[1]||t]),pick.t)+row('item',cols.map(i=>[i.id,`${i.color} (${f(i.qty)} ${i.unit})`]),pick.i):'<p>أضف الأصناف من «المخزون» أولاً.</p>'}${pick.i?form('line','النافذة'+chips('win',['عام',...wins(S.orders.find(x=>x.id==cur)).map((w,n)=>`${n+1}. ${w.room}`)])+(S.rolls.some(x=>x.item==pick.i&&x.qty>0)?'التوب'+chips('roll',['بدون توب',...S.rolls.filter(x=>x.item==pick.i&&x.qty>0).map(x=>`${x.id}: ${x.no} (${f(x.qty)} م)`)]):'')+input('qty','الكمية')+input('price','سعر الوحدة',item(pick.i).price/100),'أضف المادة'):''}`;
}

const views={
home(){const inv=S.orders.filter(o=>o.invoiced);
 const cash=S.open+sum(S.pays,p=>p.amt)-sum(S.buys,b=>syp(b.paid,b.rate))-sum(S.spays,p=>syp(p.amt,p.rate))-sum(S.exps,e=>e.amt);
 const profit=sum(inv,o=>total(o)-sum(o.lines,l=>Math.round(l.qty*l.cost/100))+sum(rets(o),x=>x.cost))-sum(S.exps,e=>e.amt);
 const day=sum(S.pays.filter(p=>p.date==today()),p=>p.amt)-sum(S.buys.filter(p=>p.date==today()),p=>syp(p.paid,p.rate))-sum(S.spays.filter(p=>p.date==today()),p=>syp(p.amt,p.rate))-sum(S.exps.filter(p=>p.date==today()),p=>p.amt);
 return alerts(S.orders)+[['رصيد الصندوق',cash],['حركة اليوم',day],['المتبقي على الزبائن',sum(inv,o=>total(o)-paid(o))],['المستحق للموردين ($)',sum(sups(),owed)],['صافي الربح (الكل)',profit]].map(([a,b])=>card(`${a}<h2>${f(b)}</h2>`)).join('');},
orders(){
 if(!cur)return form('order',input('name','اسم الزبون')+input('phone','الهاتف','','tel')+input('address','عنوان الزبون')+whenFields({}),'إنشاء طلب')+S.orders.slice().reverse().map(o=>btn('open',o.id,`${o.id}. ${o.name} — ${o.status} — ${o.due||''} — ${f(total(o))}`)).join('');
 const o=S.orders.find(x=>x.id==cur),t=total(o),p=paid(o);
 return `<div class="no">${btn('open','','رجوع')}</div>`+card(`<h2>${o.invoiced?'فاتورة':'طلب'} رقم ${o.id}</h2>${esc(S.shop)}<br>الزبون: ${esc(o.name)} — ${esc(o.phone)}<br>${wins(o).map((w,n)=>`الشباك ${n+1}: ${esc(w.room)}، ${esc(w.style)}، ${esc(w.model||"")}، ${f(w.w)} × ${f(w.h)} م<br>`).join('')}${esc(when(o))}`)+
 card(o.lines.map((l,n)=>`<p>${l.win?esc(l.win)+' — ':''}${esc(lname(l))}${l.roll?' (توب '+esc(rollOf(l.roll)?.no)+')':''}: ${l.price?`${f(l.qty)} × ${f(l.price)} = ${f(lineT(l))}`:l.gift?'هدية':`${f(l.qty)} ${lunit(l)} — دون سعر`} ${o.invoiced?'':btn('edit',n,'تعديل','no')+btn('delline',n,'حذف','no')}</p>`).join('')+`${rets(o).map(x=>`<p>مرتجع: ${esc(lname(o.lines[x.line]))} ${f(x.qty)} = -${f(x.value)}</p>`).join('')}${o.labor?`<p>أجرة سابقة: ${f(o.labor)}</p>`:''}<h2>الإجمالي ${f(t)}</h2>المدفوع ${f(p)} — المتبقي ${f(t-p)}`)+
 `<div class="no">${o.invoiced?'':wins(o).map((w,n)=>w.d?btn('copy',w.id,`نسخ الشباك ${n+1}`):'').join('')}${card(form('when',whenFields(o),'حفظ الموعد')+btn('ics','','أضف إلى تقويم الجوال')+S.staff.filter(u=>u.role=='عامل').map(u=>wa(u,o)).join(''))}${o.sent?card(`مرحلة العاملين: <b>${o.stage||'لم يستلموا بعد'}</b><br>${esc(o.note||'')}`):btn('send','','إرسال للخياطة','p')}${(o.reqs||[]).map((q,n)=>q.state=='بانتظار الموافقة'?card(`طلب إضافي: ${esc(iname(item(q.item)))} × ${f(q.qty)} ${btn('yes',n,'موافقة','p')} ${btn('no',n,'رفض')}`):'').join('')}<div class="chips">${STATUS.map(s=>btn('status',s,s,s==o.status?'on':'')).join('')}</div>${o.invoiced?(o.lines.length?'<h2>مرتجع</h2>'+form('ret',chips('line',o.lines.map((l,n)=>`${n+1}. ${lname(l)}`))+input('qty','الكمية المرتجعة')+input('back','المبلغ المعاد نقداً (0 إن لم تدفع)'),'تسجيل المرتجع'):'')+(rets(o).length?'':btn('cancel','','إلغاء اعتماد الفاتورة')):calc()+picker()+'<h2>بند إضافي</h2>'+form('extra',sel('name','البند',same(S.lists.extras))+input('name2','أو بند جديد')+input('qty','الكمية',1)+input('price','السعر (فارغ = هدية، والإكسسوار بسعره)'),'أضف البند')+btn('approve','','اعتماد الفاتورة وخصم المخزون','p')}${form('pay',input('amt','دفعة / عربون'),'تسجيل الدفعة')}${btn('print','','طباعة أو حفظ PDF')}</div>`;},
stock(){return (S.items.length?S.items.map(i=>card(`${esc(iname(i))}<br><b>${f(i.qty)} ${i.unit}</b> — التكلفة ${f(i.cost)} — البيع ${f(i.price)}${S.rolls.filter(x=>x.item==i.id&&x.qty>0).map(x=>`<br>توب ${esc(x.no)}: ${f(x.qty)} م`).join('')}`)).join(''):'')+
 '<h2>شراء / إدخال بضاعة</h2>'+form('buy','النوع'+chips('type',S.lists.types)+'اللون'+chips('color',S.lists.colors)+'الوحدة'+chips('unit',['م','قطعة'])+input('qty','الكمية (للبواري والسكك: عدد القطع)')+input('plen','طول القطعة بالمتر (للبواري والسكك)')+input('cost','تكلفة الوحدة أو القطعة ($)')+input('price','سعر البيع (ل.س)')+input('no','رقم التوب (اختياري، للأقمشة)')+input('sup','المورد')+chips('how',['دفعت نقداً','آجل','رصيد افتتاحي'])+input('paid','المدفوع الآن بالدولار (للآجل)'),'إدخال')},
accounts(){
 if(who){const[k,n]=[who[0],who.slice(2)];let rows=[];
  if(k=='c')S.orders.filter(o=>ckey(o)==n).forEach(o=>{if(o.invoiced){rows.push([o.date||'',`فاتورة ${o.id}`,total(o)+sum(rets(o),x=>x.value)]);rets(o).forEach(x=>rows.push([x.date,`مرتجع ${o.id}`,-x.value]))}S.pays.filter(p=>p.order==o.id).forEach(p=>rows.push([p.date,p.amt<0?'مبلغ معاد':'دفعة',-p.amt]))});
  else{S.buys.filter(b=>b.sup==n).forEach(b=>rows.push([b.date,'شراء',b.total??b.paid],[b.date,'مدفوع عند الشراء',-b.paid]));S.spays.filter(p=>p.sup==n).forEach(p=>rows.push([p.date,'دفعة',-p.amt]))}
  let bal=0;const mine=k=='c'?S.orders.filter(o=>ckey(o)==n):[];
  const info=mine.length?card(`الهاتف: ${esc(mine[0].phone)}<br>العنوان: ${esc(mine.at(-1).address)}<br>المتبقي: <b>${f(sum(mine.filter(o=>o.invoiced),o=>total(o)-paid(o)))} ل.س</b>`)+mine.map(o=>card(`<b>طلب ${o.id}</b> — ${esc(o.status)} ${esc(o.stage||'')}<br>التسليم: ${esc(o.due)}<br>${esc(o.note||'')}`+wins(o).map((w,i)=>`<br>شباك ${i+1}: ${esc(w.room)}، ${esc(w.style)}، ${esc(w.model||'')}، ${f(w.w)} × ${f(w.h)} م`).join('')+o.lines.map(l=>`<br>• ${esc(lname(l))}: ${f(l.qty)} ${esc(lunit(l))} — ${l.price?f(lineT(l)):l.gift?'هدية':'دون سعر'}`).join('')+`<br><b>الإجمالي ${f(total(o))} — المدفوع ${f(paid(o))} — المتبقي ${f(total(o)-paid(o))}</b>`)).join(''):'';
  return `<div class="no">${btn('who','','رجوع')}</div><h2>${k=='c'?'الزبون':'المورد ($)'}: ${esc(n)}</h2>`+info+'<h2>كشف الحساب</h2>'+rows.filter(x=>x[2]).sort((a,b)=>a[0].localeCompare(b[0])).map(x=>card(`${x[0]} ${x[1]}: ${f(x[2])}<br><b>الرصيد ${f(bal+=x[2])}</b>`)).join('')+`<div class="no">${k=='s'?form('spay',input('amt','دفعة للمورد ($)'),'تسجيل الدفعة'):''}${btn('print','','طباعة أو حفظ PDF')}</div>`}
 return '<h2>الزبائن</h2>'+[...new Set(S.orders.map(ckey))].map(n=>btn('who','c:'+n,n)).join('')+'<h2>الموردون</h2>'+sups().map(n=>btn('who','s:'+n,`${n} — المستحق ${f(owed(n))} $`)).join('')},
money(){return '<h2>مصروف جديد</h2>'+form('exp',chips('kind',S.lists.expenses)+input('amt','المبلغ'),'تسجيل')+S.exps.slice(-20).reverse().map(e=>card(`${e.date} — ${esc(e.kind)}: ${f(e.amt)}`)).join('')},
more(){const names={types:'الأنواع (قسم › نوع)',colors:'الألوان',rooms:'الغرف',extras:'البنود الإضافية',expenses:'المصروفات'};
 return form('cfg',Object.entries(CFGN).map(([k,n])=>input(k,n,S.cfg[k])).join(''),'حفظ الأسعار والقواعد')+form('shop',input('shop','اسم المحل',S.shop)+input('open','رصيد الصندوق الافتتاحي',S.open/100),'حفظ')+Object.entries(names).map(([k,n])=>card(`<h2>${n}</h2><div class="chips">${S.lists[k].map((x,i)=>btn('dellist',k+':'+i,x+' ✕')).join('')}</div>`+form('add:'+k,input('name','جديد'),'إضافة'))).join('')+(me.role=='مدير'?card('<h2>المستخدمون</h2>'+S.staff.map((u,n)=>card(`<b>${esc(u.name||u.email)}</b> (${u.role}) ${esc(u.phone||'')}<div class="chips">`+btn('phone',n,'رقم واتساب')+(u.role!='عامل'?btn('perm',n+':edit',(u.perm?.edit?'✓ ':'✕ ')+'صلاحية التعديل',u.perm?.edit?'on':''):'')+(u.role=='عامل'?Object.entries(PERMN).map(([k,t])=>{const on={...PERM,...u.perm}[k];return btn('perm',n+':'+k,(on?'✓ ':'✕ ')+t,on?'on':'')}).join(''):'')+btn('deluser',n,'حذف')+'</div>')).join('')+form('user',input('name','اسم المستخدم')+input('phone','رقم واتساب','','tel')+input('email','بريد المستخدم','','email')+input('pw','كلمة المرور','','password')+chips('role',['عامل','مدخل بيانات']),'إضافة مستخدم')):'')+btn('backup','','تنزيل نسخة احتياطية','p')+btn('lock','','قفل التطبيق')+(me.role=='مدير'?'<label>استعادة نسخة<input type="file" accept=".json" id="restore"></label>':'')}
};
function worker(){
 const p=perm(),list=S.orders.filter(o=>o.sent).sort(byDue),o=list.find(x=>x.id==cur);
 if(!o)return alerts(list)+'<h2>طلبات العمل</h2>'+(list.map(o=>btn('open',o.id,`${o.id}. ${o.name} — ${o.stage||'جديد'} — ${when(o)}`)).join('')||'<p>لا توجد طلبات مرسلة.</p>');
 return btn('open','','رجوع')+card(`<h2>طلب ${o.id}: ${esc(o.name)}</h2>${esc(o.phone)}<br>${esc(o.address)}<br>${esc(when(o))}<br>`+wins(o).map((w,n)=>`الشباك ${n+1}: ${esc(w.room)}، ${esc(w.style)}، ${esc(w.model||"")}، ${f(w.w)} × ${f(w.h)} م<br>`).join(''))+btn('ics','','أضف إلى تقويم الجوال')+
 (p.calc||p.prices?'<h2>الحساب</h2>'+card(wins(o).map((w,n)=>p.calc&&w.d?`شباك ${n+1}: ${f(w.w)} × ${f(num(w.d.mult))}<br>`:'').join('')+o.lines.map(l=>`<p>${esc(l.win||'')} ${esc(lname(l))}: ${p.calc?`${f(l.qty)} ${esc(lunit(l))}`:''} ${p.prices?`× ${f(l.price)} = ${f(lineT(l))} ل.س`:''}</p>`).join('')+(p.prices?`<b>المجموع ${f(sum(o.lines,lineT))} ل.س</b>`:'')):'')+
 (p.measure&&!o.invoiced?calc():'')+
 '<h2>المستلزمات (اضغط عند التجهيز)</h2>'+o.lines.map((l,n)=>l.svc?'':btn('ready',n,`${l.ready?'✓ ':''}${lname(l)} — ${f(l.qty)} ${lunit(l)}${l.note?' — '+l.note:''}${l.win?' — '+l.win:''}`,l.ready?'p':'')).join('')+
 (p.stage?'<h2>مرحلة العمل</h2><div class="chips">'+STAGES.map(x=>btn('stage',x,x,x==o.stage?'on':'')).join('')+'</div>':'')+
 form('note',input('note','ملاحظة أو مشكلة',o.note||''),'حفظ الملاحظة')+
 (p.stage&&S.items.length?'<h2>طلب مادة إضافية</h2>'+form('req',chips('item',S.items.map(i=>`${i.id}: ${iname(i)}`))+input('qty','الكمية'),'إرسال للمدير'):'')+
 (o.reqs||[]).map(q=>card(`${esc(iname(item(q.item)))} × ${f(q.qty)} — ${q.state}`)).join('');}
/* ترتيب الشاشات */
const views0stock=views.stock;
const stat=(a,b)=>card(`${a}<h2>${b}</h2>`);
const meter=(t,v,max,txt)=>`<div>${esc(t)} <small>${txt}</small><div class="bar"><i style="width:${max>0?Math.min(100,Math.max(2,v/max*100)):0}%"></i></div></div>`;
const orderCard=o=>`<button type="button" class="card oc" data-a="open" data-v="${o.id}"><b>${esc(o.name)}</b><span>${esc(when(o))}</span><span>${wins(o).length} فتحة — المتبقي ${f(total(o)-paid(o))}</span></button>`;
const moneyHome=views.home;
views.home=()=>{const inv=S.orders.filter(o=>o.invoiced),months=[...Array(6)].map((_,k)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+k);const key=d.toLocaleDateString('en-CA').slice(0,7);return[key,sum(inv.filter(o=>(o.date||'').startsWith(key)),total)]});
 const top=Math.max(1,...months.map(m=>m[1])),fab={};
 inv.forEach(o=>o.lines.forEach(l=>{const i=l.item&&item(l.item);if(i&&i.unit=='م'&&!i.type.startsWith(RG)){const n=i.type.split(' › ').pop();fab[n]=(fab[n]||0)+l.qty}}));
 const all=sum(Object.values(fab),x=>x);
 return `<div class="grid">${stat('الطلبات الحالية',S.orders.filter(o=>o.status!=STATUS[3]).length)}${stat('مبيعات الشهر',f(months[5][1]))}${stat('جاهز للتركيب',S.orders.filter(o=>o.status==STATUS[2]).length)}${stat('الأتواب المتوفرة',S.rolls.filter(x=>x.qty>0&&!isPipe(item(x.item))).length)}</div>`+
 moneyHome()+card('<h2>المبيعات الشهرية</h2>'+months.map(([k,v])=>meter(k,v,top,f(v))).join(''))+
 card('<h2>توزيع الأقمشة المباعة</h2>'+(Object.entries(fab).map(([n,q])=>meter(n,q,all,f(q)+' م')).join('')||'لا توجد مبيعات بعد'))+
 '<h2>أحدث الطلبات</h2>'+S.orders.slice(-5).reverse().map(orderCard).join('')};
const oldOrders=views.orders;
views.orders=()=>{
 if(!cur)return `<details class="card"><summary>+ أمر قياس وتفصيل جديد</summary>${form('order',input('name','اسم الزبون')+input('phone','الهاتف','','tel')+input('address','عنوان الزبون')+whenFields({}),'إنشاء طلب')}</details>`+
  STATUS.map(st=>{const list=S.orders.filter(o=>o.status==st).sort(byDue);return `<h2 class="col">${st} (${list.length})</h2>`+list.map(orderCard).join('')}).join('');
 const o=S.orders.find(x=>x.id==cur),g={'الأقمشة والبطانة':0,'البواري والسكك والإكسسوارات':0,'الخياطة':0,'التركيب':0,'بنود أخرى':0};let meters=0;
 o.lines.forEach(l=>{const n=lname(l),i=l.item&&item(l.item);let k='بنود أخرى';
  if(n.startsWith('خياطة'))k='الخياطة';else if(n=='تركيب')k='التركيب';
  else if((i&&i.type.startsWith(RG))||/^(بوري|سكة|تركية|زاوية|حمالة|طبة|حلقة)/.test(n))k='البواري والسكك والإكسسوارات';
  else if((i&&i.unit=='م')||n.startsWith('بطانة')||l.unit=='م'){k='الأقمشة والبطانة';meters+=l.qty}
  g[k]+=lineT(l)});
 const tools=canEdit()?card('<h2>تعديل الطلب</h2>'+form('cust',input('name','اسم الزبون',o.name)+input('phone','الهاتف',o.phone,'tel')+input('address','العنوان',o.address),'حفظ بيانات الزبون')+
  wins(o).map((w,n)=>`<div class="chips">${w.d?btn('wedit',w.id,`تعديل شباك ${n+1}`):''}${w.id?btn('wdel',w.id,`حذف شباك ${n+1}`):''}</div>`).join('')+
  (o.invoiced?o.lines.map((l,n)=>`<div class="chips">${esc(lname(l))} ${btn('edit',n,'تعديل')}${btn('delline',n,'حذف')}</div>`).join(''):'')+
  S.pays.map((p,k)=>p.order==o.id?btn('pedit',k,`تعديل دفعة ${f(p.amt)} — ${p.date}`):'').join('')+btn('odel','','حذف الطلب')):'';
 return oldOrders()+tools+card(`<h2>ملخص التكاليف</h2>إجمالي الأمتار: ${f(meters)} م`+Object.entries(g).filter(x=>x[1]).map(([k,v])=>`<div class="sum"><span>${k}</span><b>${f(v)}</b></div>`).join('')+`<div class="sum total"><span>الإجمالي النهائي (ل.س)</span><b>${f(total(o))}</b></div>`)};
views.stock=()=>{const buy=views0stock(),cut=buy.indexOf('<h2>شراء');
 return '<input id="find" placeholder="ابحث برقم التوب أو القماش أو اللون">'+
 '<h2>الأتواب</h2>'+(S.rolls.filter(x=>!isPipe(item(x.item))).map(x=>{const i=item(x.item),init=x.init||x.qty,st=x.qty<=0?'منتهٍ':x.qty<init*.2?'شبه منتهٍ':'متوفر';return `<div class="card stk">${meter(`توب ${x.no} — ${iname(i)}`,x.qty,init,`${f(x.qty)} من ${f(init)} م — ${st}`)}</div>`}).join('')||'<p>لا توجد أتواب.</p>')+
 '<h2>قطع البواري والسكك</h2>'+Object.entries(S.rolls.filter(x=>isPipe(item(x.item))&&x.qty>0).reduce((m,x)=>{const k=`${iname(item(x.item))} — ${f(x.qty)} م`;m[k]=(m[k]||0)+1;return m},{})).map(([k,n])=>`<div class="card stk">${esc(k)}: <b>${n} قطعة</b></div>`).join('')+
 (canEdit()?'<h2>المشتريات</h2>'+S.buys.map((b,k)=>`<div class="card stk">${b.date} — ${esc(iname(item(b.item)))} — ${f(b.qty)} — ${f(b.total)} $ ${esc(b.sup)}<div class="chips">${btn('bedit',k,'تعديل')}${btn('bdel',k,'حذف')}</div></div>`).reverse().join(''):'')+'<h2>الأصناف</h2>'+S.items.map(i=>`<div class="card stk">${esc(iname(i))}<br><b>${f(i.qty)} ${i.unit}</b> — التكلفة ${f(i.cost)} — البيع ${f(i.price)}</div>`).join('')+buy.slice(cut)};
function render(){
 if(!me){$('main').innerHTML=`<h2>تسجيل الدخول</h2>`+form('login',input('email','البريد الإلكتروني','','email')+input('pw','كلمة المرور','','password'),'دخول');$('nav').innerHTML='';return}
 if(me.role=='عامل'){$('main').innerHTML=worker();$('nav').innerHTML=btn('open','','طلبات العمل','on')+btn('lock','','خروج');return}
 $('main').innerHTML=views[tab]();
 $('nav').innerHTML=Object.entries({home:'الرئيسية',orders:'الطلبات',stock:'المخزون',accounts:'الحسابات',money:'المصروفات',more:'المزيد'}).map(([k,v])=>btn('tab',k,v,k==tab?'on':'')).join('');
}

document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a]');if(!b)return;
 const a=b.dataset.a,v=b.dataset.v,o=S.orders.find(x=>x.id==cur);
 if(a=='tab'){tab=v;cur=null;pick={};who=null}
 else if(a=='who')who=v;
 else if(a=='lock'){return window.cloud?.out()}
 else if(a=='__lock'){me=null;cur=null;tab='home';pick={};who=null;sessionStorage.removeItem('in')}
 else if(a=='send'){o.sent=true;return save()}
 else if(a=='ready'){o.lines[v].ready=!o.lines[v].ready;return save()}
 else if(a=='stage'){o.stage=v;o.status=STATUS[v=='تم التركيب'?3:v=='جاهز'||v=='خرج للتركيب'?2:1];return save()}
 else if(a=='phone'){const x=prompt('رقم واتساب',S.staff[v].phone||'');if(x===null)return;S.staff[v].phone=x;return save()}
 else if(a=='perm'){const[n,k]=v.split(':'),u=S.staff[n];u.perm={...PERM,...u.perm};u.perm[k]=!u.perm[k];return save()}
 else if(a=='ics'){if(!o.due)return alert('حدد التاريخ أولاً');return ics(o)}
 else if(a=='copy'){const d=wins(o).find(w=>w.id==v).d,fm=$('form[data-f=win]');for(const k in d)if(k!='count'&&fm[k])fm[k].value=d[k];return fm.scrollIntoView()}
 else if(a=='deluser'){if(!confirm('حذف المستخدم؟'))return;S.staff.splice(v,1);return save()}
 else if(a=='no'){o.reqs[v].state='مرفوض';return save()}
 else if(a=='yes'){const q=o.reqs[v],it=item(q.item);
  if(o.invoiced&&it.qty<q.qty)return alert('الكمية غير كافية');
  const price=confirm('تحميل ثمنها على الزبون؟ (إلغاء = مجاناً)')?it.price:0;
  o.lines.push({item:q.item,qty:q.qty,price,cost:it.cost,win:''});if(o.invoiced)it.qty-=q.qty;q.state='تمت الموافقة';return save()}
 else if(a=='open'){cur=+v||null;pick={};editW=null}
 else if(a=='cat')pick={c:v};
 else if(a=='type')pick={c:pick.c,t:v};
 else if(a=='item')pick.i=+v;
 else if(a=='print')return print();
 else if(a=='backup'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));l.download=`dalwan-${today()}.json`;l.click();return}
 else if(a=='status'){o.status=v;return save()}
 else if(a=='delline'){if(!confirm('حذف البند؟'))return;return change(o,()=>{const[l]=o.lines.splice(v,1);if(l.wid&&!o.lines.some(x=>x.wid==l.wid))o.wins=wins(o).filter(w=>w.id!=l.wid)})}
 else if(a=='edit'){const l=o.lines[v],q=prompt('الكمية',l.qty/100);if(q===null)return;const p=prompt('سعر الوحدة (ل.س)',l.price/100);if(p===null)return;if(num(q)<=0)return alert('كمية غير صحيحة');return change(o,()=>{l.qty=num(q);l.price=Math.max(0,num(p));l.gift=l.gift&&!l.price})}
 else if(a=='wedit'){editW={o:cur,id:+v};render();const d=wins(o).find(w=>w.id==v).d,fm=$('form[data-f=win]');if(!fm){editW=null;return alert('ألغِ اعتماد الفاتورة أولاً')}for(const k in d)if(fm[k])fm[k].value=d[k];fm.querySelector('button.p').textContent='حفظ تعديل الشباك';return fm.scrollIntoView()}
 else if(a=='wdel'){if(!confirm('حذف الشباك وكل بنوده؟'))return;return change(o,()=>{o.lines=o.lines.filter(l=>l.wid!=v);o.wins=wins(o).filter(w=>w.id!=v)})}
 else if(a=='pedit'){const p=S.pays[v],x=prompt('المبلغ (0 لحذف الدفعة)',p.amt/100);if(x===null||!canEdit())return;if(num(x))p.amt=num(x);else S.pays.splice(v,1);return save()}
 else if(a=='odel'){if(!canEdit())return;if(S.pays.some(p=>p.order==cur)||rets(o).length)return alert('احذف دفعات الطلب أولاً، ولا يحذف طلب عليه مرتجع');if(!confirm('حذف الطلب نهائياً؟'))return;if(o.invoiced)unapprove(o);S.orders.splice(S.orders.indexOf(o),1);cur=null;return save()}
 else if(a=='bedit'||a=='bdel'){if(!canEdit())return;const b=S.buys[v],i=item(b.item),unit=b.unit??Math.round(syp(b.total,b.rate)*100/b.qty);
  if(a=='bdel'){const rs=(b.rolls||[]).map(rollOf);if(rs.some(x=>!x||x.qty!=x.init)||i.qty<b.qty)return alert('استُعمل من هذه البضاعة، فلا يمكن حذفها');if(!confirm('حذف عملية الشراء؟'))return;
   if(i.qty>b.qty&&unit)i.cost=Math.max(0,Math.round((i.qty*i.cost-b.qty*unit)/(i.qty-b.qty)));i.qty-=b.qty;S.rolls=S.rolls.filter(x=>!(b.rolls||[]).includes(x.id));S.buys.splice(v,1);return save()}
  const t=prompt('قيمة الشراء الكاملة ($) — 0 للرصيد الافتتاحي',b.total/100);if(t===null)return;const p=prompt('المدفوع ($)',b.paid/100);if(p===null)return;const n=prompt('المورد',b.sup);if(n===null)return;
  if(num(p)>num(t)||num(t)<0||num(p)<0)return alert('المدفوع أكبر من القيمة');
  if(num(t)!=b.total){const nu=Math.round(syp(num(t),b.rate)*100/b.qty);if(num(t)&&i.qty>0)i.cost=Math.max(0,Math.round(i.cost+(nu-unit)*Math.min(b.qty,i.qty)/i.qty));if(num(t))b.unit=nu}
  b.total=num(t);b.paid=num(p);b.sup=n.trim();return save()}
 else if(a=='approve'){
  if(!confirm('اعتماد الفاتورة؟'))return;const e=approve(o);if(e)return alert(e);return save()}
 else if(a=='cancel'){if(!canEdit())return alert('ليست لديك صلاحية التعديل');if(!confirm('إلغاء الاعتماد وإرجاع المواد للمخزون؟'))return;unapprove(o);return save()}
 else if(a=='dellist'){const[k,i]=v.split(':');if(!confirm('حذف الخيار؟'))return;S.lists[k].splice(i,1);return save()}
 render();
});
document.addEventListener('input',e=>{if(e.target.id=='find')document.querySelectorAll('.stk').forEach(c=>c.hidden=!c.textContent.includes(e.target.value.trim()))});
document.addEventListener('submit',async e=>{
 e.preventDefault();
 const a=e.target.dataset.f,d=Object.fromEntries(new FormData(e.target)),o=S.orders.find(x=>x.id==cur);
 if(a=='login'||a=='user'){if(!window.cloud)return alert('تأكد من الإنترنت ثم أعد فتح التطبيق');return a=='login'?cloud.login(d):cloud.addUser(d)}
 if(a=='__old'){const email=d.email.trim().toLowerCase();
  if(!email||d.pw.length<6)return alert('أدخل البريد وكلمة مرور من 6 خانات على الأقل');
  if(a=='login'&&S.user){const u=users().find(u=>u.email==email);
   if(!u||await hash(d.pw,u.salt)!=u.hash)return alert('البريد أو كلمة المرور غير صحيحة');me=u}
  else{if(users().some(u=>u.email==email))return alert('البريد مستخدم');const salt=crypto.randomUUID(),u={email,salt,hash:await hash(d.pw,salt)};
   if(a=='user'){S.staff.push({...u,role:d.role,name:d.name,phone:d.phone});return save()}
   S.user=u;me={...u,role:'مدير'}}
  sessionStorage.setItem('in',email);cur=null;migrate();return save()}
 if(a=='note'){o.note=d.note;return save()}
 if(a=='req'){const q=num(d.qty);if(q<=0)return alert('أدخل الكمية');(o.reqs||=[]).push({item:parseInt(d.item),qty:q,state:'بانتظار الموافقة'});return save()}
 const need=v=>{if(v<=0)alert('أدخل رقماً أكبر من صفر');return v>0};
 if(a=='order'){if(!d.name.trim())return alert('أدخل اسم الزبون');cur=oid();S.orders.push({...d,id:cur,wins:[],status:STATUS[0],lines:[],labor:0})}
 else if(a=='line'){const q=num(d.qty);if(!need(q))return;o.lines.push({item:pick.i,qty:q,price:num(d.price),win:d.win,roll:parseInt(d.roll)||0});pick={}}
 else if(a=='cust'){if(!d.name.trim())return;return change(o,()=>Object.assign(o,{name:d.name,phone:d.phone,address:d.address}))}
 else if(a=='win'&&editW?.o==cur){const{id}=editW;editW=null;return change(o,()=>{const L=o.lines,W=wins(o);o.lines=L.filter(l=>l.wid!=id);o.wins=W.filter(w=>w.id!=id);if(!addWindow(o,{...d,count:'1'})){o.lines=L;o.wins=W}})}
 else if(a=='win'){if(!addWindow(o,d))return}
 else if(a=='when'){o.kind=d.kind;o.due=d.due;o.time=d.time}
 else if(a=='extra'){const name=d.name2.trim()||d.name,q=num(d.qty);if(!need(q))return;const k=EXTRA[name];const price=d.price.trim()?num(d.price):k?cf(k):0;
  if(!S.lists.extras.includes(name))S.lists.extras.push(name);o.lines.push({item:0,name,unit:'',qty:q,price,gift:!price,win:''})}
 else if(a=='ret'){const n=parseInt(d.line)-1,l=o.lines[n],q=num(d.qty),back=num(d.back);if(!need(q))return;
  if(q>l.qty-sum(rets(o).filter(x=>x.line==n),x=>x.qty))return alert('الكمية أكبر من المباع');
  if(back<0||back>paid(o))return alert('المبلغ المعاد أكبر من المدفوع');
  if(l.item)item(l.item).qty+=q;if(l.roll)rollOf(l.roll).qty+=q;
  S.returns.push({order:cur,line:n,qty:q,value:Math.round(q*l.price/100),cost:Math.round(q*(l.cost||0)/100),date:today()});
  if(back)S.pays.push({order:cur,amt:-back,date:today()})}
 else if(a=='spay'){const m=num(d.amt);if(!need(m))return;S.spays.push({sup:who.slice(2),amt:m,rate:cf('rate')||100,date:today()})}
 else if(a=='labor')o.labor=num(d.labor);
 else if(a=='pay'){const m=num(d.amt);if(!need(m))return;S.pays.push({order:cur,amt:m,date:today()})}
 else if(a=='buy'){const pipe=d.type.startsWith(RG),kind=d.type.slice(RG.length),plen=num(d.plen),n=num(d.qty)/100;
  if(pipe){if(!Number.isInteger(n)||n<1||n>500||plen<=0||plen>maxLen(kind))return alert(`اكتب عدد القطع، وطول القطعة حتى ${maxLen(kind)/100} م`);d.unit='م';if(!kind.startsWith('بوري'))d.color='بدون لون'}
  const q=pipe?n*plen:num(d.qty),c=num(d.cost),tot=Math.round((pipe?n*100:q)*c/100),credit=d.how=='آجل',now=credit?num(d.paid):d.how=='دفعت نقداً'?tot:0;if(!need(q))return;
  if(credit&&!d.sup.trim())return alert('أدخل اسم المورد');
  const rate=cf('rate');if(!rate)return alert('أدخل سعر الصرف أولاً من «المزيد»');
  if(now<0||now>tot)return alert('المدفوع أكبر من قيمة الشراء');
  let i=S.items.find(x=>x.type==d.type&&x.color==d.color);
  if(!i)S.items.push(i={id:nid(),type:d.type,color:d.color,unit:d.unit,qty:0,cost:0,price:0});
  const unit=pipe?Math.round(syp(c,rate)*100/plen):syp(c,rate);i.cost=Math.round((i.qty*i.cost+q*unit)/(i.qty+q));i.qty+=q;i.price=num(d.price)||i.price;
  const made=[];
  if(pipe)for(let k=0;k<n;k++){const x={id:nid(),item:i.id,no:`ق${k+1}`,qty:plen,init:plen};S.rolls.push(x);made.push(x.id)}
  else if(d.no.trim()&&i.unit=='م'){const x={id:nid(),item:i.id,no:d.no.trim(),qty:q,init:q};S.rolls.push(x);made.push(x.id)}
  S.buys.push({item:i.id,qty:q,sup:d.sup.trim(),total:d.how=='رصيد افتتاحي'?0:tot,paid:now,rate,unit,rolls:made,date:today()})}
 else if(a=='exp'){const m=num(d.amt);if(!need(m))return;S.exps.push({kind:d.kind,amt:m,date:today()})}
 else if(a=='cfg'){for(const k in CFG)S.cfg[k]=Math.max(0,num(d[k])/100);alert('تم الحفظ')}
 else if(a=='shop'){S.shop=d.shop;S.open=num(d.open)}
 else if(a.startsWith('add:')){const n=d.name.trim();if(!n)return;S.lists[a.slice(4)].push(n)}
 save();
});
document.addEventListener('change',async e=>{
 if(e.target.name=='kind'){const fm=e.target.form,o=S.orders.find(x=>x.id==cur);fm.model.value=e.target.value=='باب'&&wins(o).some(w=>(w.model||'').includes('ساتان'))?'ساتان':'تول'}
 if(e.target.name=='style'){const fm=e.target.form,st=e.target.value;fm.mult.value=S.cfg[STY[st][0]];fm.mount.value=st=='حلقات'||st=='زم'?'زاوية':'بدون';fm.rod.value=st=='ويفي'?'سكة ويفي':st=='تركي'?'تركية مسارين':'بوري جيد'}
 if(e.target.id!='restore')return;
 try{const x=JSON.parse(await e.target.files[0].text());
  if(x.app!='dalwan'||!['items','orders','pays','buys','exps'].every(k=>Array.isArray(x[k]))||!x.lists)throw 0;
  if(confirm('ستُستبدل البيانات الحالية. متابعة؟')){S={...fresh(),...x,user:S.user};migrate();save()}
 }catch{alert('الملف ليس نسخة احتياطية من دلوان')}
});

let localDone;window.localReady=new Promise(f=>localDone=f);
const req=indexedDB.open('dalwan',1);
req.onupgradeneeded=()=>req.result.createObjectStore('s');
req.onsuccess=async()=>{db=req.result;S={...fresh(),...await tx('readonly',s=>s.get('data'))};migrate();localDone();render();navigator.storage?.persist?.()};
req.onerror=()=>$('main').textContent='تعذّر فتح قاعدة البيانات';
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
