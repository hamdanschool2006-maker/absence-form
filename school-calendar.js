/* التقويم السنوي للعام الدراسي ٢٠٢٦/٢٠٢٧ — وزارة التعليم، سلطنة عُمان.
   ملف مشترك ومتطابق في بوابة المعلم وبوابة أولياء الأمور (school-calendar.js).
   أي تعديل في التواريخ يُكرَّر في المستودعين معًا.
   الاستعمال:
     HSCal.render(el, {aud:'teacher'|'parent'})  ← يرسم التقويم كاملًا داخل العنصر
     HSCal.banner(el, {aud, onOpen})             ← شريط تنبيه بأقرب مناسبة (يختفي إن لم يوجد شيء)
*/
(function(){
'use strict';

/* ===== البيانات (من التقويم الرسمي) ===== */
// t: النوع (يحدد اللون)، h: إجازة، aud: لمن (all|teacher)، ic: أيقونة صغيرة على اليوم
var EV=[
  {t:'hol',  s:'2026-08-02',e:'2026-08-26',n:'الإجازة الصيفية',h:1},
  {t:'occ',  s:'2026-08-27',n:'المولد النبوي الشريف',h:1,ic:'🕌'},
  {t:'staff',s:'2026-08-30',e:'2026-09-03',n:'دوام أعضاء الهيئة التعليمية',aud:'teacher'},
  {t:'dip',  s:'2026-08-31',e:'2026-09-23',n:'امتحانات الدور الثاني لدبلوم التعليم العام',aud:'teacher',noCell:1},
  {t:'start',s:'2026-09-06',n:'بدء الدراسة للطلاب — الفصل الدراسي الأول',ic:'🎒'},
  {t:'occ',  s:'2026-11-18',e:'2026-11-19',n:'إجازة اليوم الوطني لسلطنة عُمان',h:1,ic:'🇴🇲'},
  {t:'act',  s:'2026-12-01',n:'يوم الأنشطة التربوية'},
  {t:'exam', s:'2026-12-20',e:'2027-01-21',n:'امتحانات نهاية الفصل الدراسي الأول',x:'وأعمال التصحيح المصاحبة لها'},
  {t:'occ',  s:'2027-01-05',n:'إجازة الإسراء والمعراج',h:1,ic:'✨'},
  {t:'occ',  s:'2027-01-11',n:'إجازة يوم تولي جلالة السلطان مقاليد الحكم',h:1,ic:'🇴🇲'},
  {t:'end',  s:'2027-01-21',n:'نهاية الفصل الدراسي الأول',ic:'🏁'},
  {t:'hol',  s:'2027-01-24',e:'2027-01-28',n:'إجازة منتصف العام الدراسي',h:1},
  {t:'start',s:'2027-01-31',n:'بدء الفصل الدراسي الثاني',ic:'🎒'},
  {t:'occ',  s:'2027-02-24',n:'يوم المعلم العُماني',ic:'🎓'},
  {t:'tday', s:'2027-02-25',n:'إجازة يوم المعلم العُماني',h:1},
  {t:'fitr', s:'2027-03-08',e:'2027-03-11',n:'إجازة عيد الفطر المبارك',h:1,ap:1},
  {t:'adha', s:'2027-05-16',e:'2027-05-18',n:'إجازة عيد الأضحى المبارك',h:1,ap:1},
  {t:'exam', s:'2027-06-01',e:'2027-07-13',n:'امتحانات نهاية الفصل الدراسي الثاني',x:'وأعمال التصحيح المصاحبة لها'},
  {t:'occ',  s:'2027-06-06',n:'إجازة رأس السنة الهجرية',h:1,ic:'🌙',ap:1},
  {t:'end',  s:'2027-07-13',n:'نهاية العام الدراسي',ic:'🏁'},
  {t:'hol',  s:'2027-07-14',e:'2027-08-26',n:'الإجازة الصيفية',h:1},
  {t:'staff',s:'2027-08-29',e:'2027-09-02',n:'دوام أعضاء الهيئة التعليمية (العام القادم)',aud:'teacher'},
  {t:'start',s:'2027-09-05',n:'بدء العام الدراسي القادم ٢٠٢٧/٢٠٢٨',ic:'🎒'}
];
var TERMS=[
  {n:'الفصل الدراسي الأول', s:'2026-09-06',e:'2027-01-21',days:96, weeks:20},
  {n:'الفصل الدراسي الثاني',s:'2027-01-31',e:'2027-07-13',days:109,weeks:23}
];
var TOTAL_DAYS=205, TOTAL_WEEKS=43;
var FIRST={y:2026,m:7}, LAST={y:2027,m:8}; // أغسطس ٢٠٢٦ ← سبتمبر ٢٠٢٧ (الأشهر من ٠)

var COLORS={ // اسم النوع في المفتاح
  staff:'دوام الهيئة التعليمية', school:'يوم دراسي', wk:'إجازة نهاية الأسبوع',
  hol:'إجازة منتصف العام ونهايته', exam:'امتحانات نهاية الفصل', fitr:'عيد الفطر المبارك',
  adha:'عيد الأضحى المبارك', tday:'إجازة يوم المعلم', act:'يوم الأنشطة التربوية', occ:'مناسبة وطنية أو دينية'
};

/* ===== أدوات التاريخ ===== */
var MONTHS=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var WD=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
var WDS=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
function ar(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d];});}
function D(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2]);}
function key(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function today(){var o=window.HSCAL_TODAY?D(window.HSCAL_TODAY):new Date();return new Date(o.getFullYear(),o.getMonth(),o.getDate());}
function diff(a,b){return Math.round((b-a)/864e5);}
function isWk(d){var w=d.getDay();return w===5||w===6;}
function fmt(d,noWd){return (noWd?'':WD[d.getDay()]+' ')+ar(d.getDate())+' '+MONTHS[d.getMonth()]+(noWd?' '+ar(d.getFullYear()):'');}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function forAud(ev,aud){return !ev.aud||ev.aud===aud;}
function evEnd(ev){return D(ev.e||ev.s);}
function inEv(d,ev){return d>=D(ev.s)&&d<=evEnd(ev);}
function evsOn(d,aud){return EV.filter(function(ev){return forAud(ev,aud)&&inEv(d,ev);});}
function isHoliday(d){return EV.some(function(ev){return ev.h&&inEv(d,ev);});}
function termOf(d){for(var i=0;i<TERMS.length;i++)if(d>=D(TERMS[i].s)&&d<=D(TERMS[i].e))return i;return -1;}
function schoolDay(d){return termOf(d)>=0&&!isWk(d)&&!isHoliday(d);}
function countSchool(a,b){var n=0,d=new Date(a);while(d<=b){if(schoolDay(d))n++;d.setDate(d.getDate()+1);}return n;}
function inDays(n){
  if(n===0)return 'اليوم'; if(n===1)return 'غدًا'; if(n===2)return 'بعد يومين';
  if(n<=10)return 'بعد '+ar(n)+' أيام'; return 'بعد '+ar(n)+' يومًا';
}
function plDays(n){return n===1?'يوم':n===2?'يومان':n<=10?ar(n)+' أيام':ar(n)+' يومًا';}
// لون الخلية: أهم حدث في اليوم
var RANK={fitr:9,adha:9,tday:8,occ:7,act:6,hol:5,exam:4,staff:3};
function cellType(d,aud){
  if(isWk(d))return 'wk'; // نهاية الأسبوع بلونها دائمًا كما في التقويم الرسمي
  var best=null,r=0;
  evsOn(d,aud).forEach(function(ev){ if(ev.noCell)return; var x=RANK[ev.t]||0; if(x>r){r=x;best=ev;} });
  if(best&&best.t==='occ'&&!best.h)best=null; // يوم المعلم: يوم دراسي عليه أيقونة
  if(best)return best.t;
  if(isWk(d))return 'wk';
  return termOf(d)>=0?'school':'';
}

/* ===== التنبيهات ===== */
// أقرب الأحداث القادمة (بداياتها) + ما يجري اليوم
function upcoming(aud,from,limit){
  from=from||today();
  var list=EV.filter(function(ev){return forAud(ev,aud)&&evEnd(ev)>=from;})
    .map(function(ev){var s=D(ev.s);return {ev:ev,s:s,e:evEnd(ev),now:s<=from,dd:Math.max(0,diff(from,s))};})
    .sort(function(a,b){return a.s-b.s;});
  return limit?list.slice(0,limit):list;
}
function alerts(aud){
  var t=today(),out=[];
  // ما يجري اليوم
  evsOn(t,aud).forEach(function(ev){
    if(ev.t==='dip')return;
    var e=evEnd(ev),left=diff(t,e);
    var msg=ev.h?(/^إجازة/.test(ev.n)?'اليوم: ':'اليوم إجازة: ')+ev.n:(ev.e?'جارٍ الآن: '+ev.n:'اليوم: '+ev.n);
    if(ev.e&&left>0)msg+=' — '+(ev.h?'الدوام يعود ':'تنتهي ')+(ev.h?fmt(nextSchool(e)):fmt(e));
    out.push({id:ev.s+ev.t+'now'+key(t),lvl:ev.h?'hol':ev.t==='exam'?'exam':'ev',ic:ev.ic||ICON[ev.t]||'📌',msg:msg});
  });
  // القادم خلال أسبوعين (الامتحانات) أو ١٠ أيام (غيرها)
  upcoming(aud,t).forEach(function(u){
    if(u.now||u.ev.t==='dip')return;
    var lim=u.ev.t==='exam'?14:10; if(u.dd>lim)return;
    out.push({id:u.ev.s+u.ev.t,lvl:u.ev.t==='exam'?'exam':u.ev.h?'hol':'ev',ic:u.ev.ic||ICON[u.ev.t]||'📌',
      msg:inDays(u.dd)+': '+(u.ev.t==='exam'?'تبدأ ':'')+u.ev.n+' ('+fmt(u.s)+')',dd:u.dd});
  });
  // الأيام الدراسية المتبقية في الفصل
  var ti=termOf(t);
  if(ti>=0){var left=countSchool(t,D(TERMS[ti].e))-(schoolDay(t)?1:0);
    if(left>0&&left<=10)out.push({id:'left'+ti+key(t),lvl:'ev',ic:'⏳',msg:'باقي '+plDays(left)+' دراسية على نهاية '+TERMS[ti].n});}
  return out;
}
var ICON={hol:'🏖️',exam:'📝',staff:'🧑‍🏫',act:'🎨',fitr:'🌙',adha:'🐑',tday:'🎓',start:'🎒',end:'🏁',occ:'📌'};
function nextSchool(d){var x=new Date(d);for(var i=0;i<60;i++){x.setDate(x.getDate()+1);if(schoolDay(x)||termOf(x)<0&&!isWk(x)&&!isHoliday(x))return x;}return x;}

/* ===== التنسيق ===== */
var CSS=''+
'.hc{--hc-card:var(--card,var(--paper-raised,#f8f2e6));--hc-ink:var(--ink,#111);--hc-mut:var(--muted,var(--ink-soft,#6b6155));--hc-line:var(--border,var(--line,#d9c89f));--hc-acc:var(--maroon,var(--gold,#7d2d32));color:var(--hc-ink);font-family:inherit;text-align:right}'+
'.hc *{box-sizing:border-box}'+
'.hc-hero{position:relative;overflow:hidden;border-radius:26px;padding:20px 18px 18px;color:#fff;background:linear-gradient(140deg,rgba(0,0,0,0),rgba(0,0,0,.3)),var(--hc-acc);box-shadow:0 10px 26px rgba(80,30,30,.18)}'+
'.hc-hero:after{content:"";position:absolute;inset:auto -40px -70px auto;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.08)}'+
'.hc-yr{font-size:13px;opacity:.85;letter-spacing:.2px}'+
'.hc-now{font-family:"Amiri",serif;font-size:22px;font-weight:700;margin:2px 0 12px;line-height:1.4}'+
'.hc-cd{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.12);border-radius:18px;padding:12px 14px;position:relative;z-index:1}'+
'.hc-num{flex:none;min-width:64px;height:64px;border-radius:18px;background:#fff;color:var(--hc-acc);display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:26px;line-height:1}'+
'.hc-num small{font-size:11px;font-weight:600;margin-top:4px}'+
'.hc-cd b{display:block;font-size:16px;line-height:1.5}.hc-cd span{font-size:13px;opacity:.85}'+
'.hc-prog{margin-top:14px;position:relative;z-index:1}'+
'.hc-bar{height:9px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden}'+
'.hc-bar i{display:block;height:100%;border-radius:9px;background:#fff;transition:width .8s ease}'+
'.hc-pl{display:flex;justify-content:space-between;font-size:12.5px;opacity:.9;margin-top:6px}'+
'.hc-h{font-family:"Amiri",serif;font-size:20px;font-weight:700;margin:22px 4px 10px;display:flex;align-items:center;gap:8px}'+
'.hc-up{display:flex;flex-direction:column;gap:8px}'+
'.hc-it{display:flex;align-items:center;gap:12px;background:var(--hc-card);border-radius:18px;padding:11px 14px;box-shadow:0 4px 14px rgba(90,70,40,.06);border:1.5px solid transparent}'+
'.hc-it.on{border-color:var(--hc-acc)}'+
'.hc-dt{flex:none;width:48px;text-align:center;border-radius:13px;padding:5px 0;line-height:1.15}'+
'.hc-dt b{display:block;font-size:19px}.hc-dt small{font-size:11px;font-weight:600}'+
'.hc-it .tx{flex:1;min-width:0;font-size:15px;font-weight:600;line-height:1.45}'+
'.hc-it .tx small{display:block;font-weight:400;font-size:12.5px;color:var(--hc-mut)}'+
'.hc-chip{flex:none;font-size:12px;font-weight:700;padding:4px 10px;border-radius:20px;background:var(--hc-acc);color:#fff;white-space:nowrap}'+
'.hc-chip.far{background:transparent;color:var(--hc-mut);border:1.5px solid var(--hc-line)}'+
'.hc-more{display:block;margin:10px auto 0;background:none;border:0;color:var(--hc-acc);font:inherit;font-weight:700;font-size:14px;padding:8px 14px;cursor:pointer}'+
'.hc-mon{background:var(--hc-card);border-radius:24px;padding:14px 12px 16px;box-shadow:0 6px 18px rgba(90,70,40,.07)}'+
'.hc-nav{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}'+
'.hc-nav b{font-family:"Amiri",serif;font-size:21px}'+
'.hc-nav button{width:42px;height:42px;border-radius:14px;border:1.5px solid var(--hc-line);background:transparent;color:var(--hc-ink);font-size:20px;line-height:1;cursor:pointer}'+
'.hc-nav button:disabled{opacity:.3}'+
'.hc-g{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}'+
'.hc-wd{font-size:11.5px;text-align:center;color:var(--hc-mut);font-weight:600;padding-bottom:2px}'+
'.hc-d{position:relative;aspect-ratio:1/1;border-radius:11px;border:0;display:flex;align-items:center;justify-content:center;font:inherit;font-size:15px;font-weight:600;color:var(--hc-ink);background:transparent;padding:0;cursor:pointer}'+
'.hc-d.e{visibility:hidden}'+
'.hc-d .ic{position:absolute;top:-3px;left:-2px;font-size:11px;line-height:1}'+
'.hc-d.td{box-shadow:0 0 0 2.5px var(--hc-acc);font-weight:800}'+
'.hc-d.sel{outline:2px dashed var(--hc-ink);outline-offset:1px}'+
'.k-school{background:rgba(125,110,130,.16)}'+
'.k-wk{background:rgba(160,130,90,.10);color:var(--hc-mut)!important}'+
'.k-hol{background:rgba(222,196,40,.45)}'+
'.k-exam{background:rgba(110,150,225,.38)}'+
'.k-staff{background:rgba(232,140,60,.50)}'+
'.k-act{background:#55505a;color:#fff!important}'+
'.k-fitr{background:#1e1e1e;color:#fff!important}'+
'.k-adha{background:#2d4fb5;color:#fff!important}'+
'.k-tday{background:#a83b22;color:#fff!important}'+
'.k-occ{background:rgba(70,160,100,.38)}'+
'html[data-skin="night"] .hc-hero{background:linear-gradient(140deg,#24314b,#141d2f);color:var(--hc-ink);border:1px solid var(--hc-line)}'+
'html[data-skin="night"] .hc-num{background:var(--hc-acc);color:#1a1408}html[data-skin="night"] .hc-bar i{background:var(--hc-acc)}html[data-skin="night"] .hc-cd{background:rgba(255,255,255,.06)}'+
'html[data-skin="night"] .hc-chip:not(.far){color:#1a1408}'+
'html[data-skin="night"] .k-fitr{background:#000;box-shadow:inset 0 0 0 1px #556}'+
'.hc-info{min-height:46px;margin-top:12px;border-radius:14px;padding:10px 12px;background:rgba(125,110,130,.08);font-size:14px;line-height:1.6}'+
'.hc-info b{font-weight:700}'+
'.hc-leg{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:12px;font-size:12.5px;color:var(--hc-mut)}'+
'.hc-leg span{display:inline-flex;align-items:center;gap:5px}'+
'.hc-leg i{width:14px;height:14px;border-radius:5px;display:inline-block}'+
'.hc-terms{display:grid;grid-template-columns:1fr 1fr;gap:10px}'+
'.hc-tm{background:var(--hc-card);border-radius:20px;padding:14px 12px;text-align:center;box-shadow:0 4px 14px rgba(90,70,40,.06);border-top:4px solid var(--hc-acc)}'+
'.hc-tm.cur{box-shadow:0 0 0 2px var(--hc-acc),0 4px 14px rgba(90,70,40,.1)}'+
'.hc-tm b{display:block;font-family:"Amiri",serif;font-size:17px}'+
'.hc-tm small{display:block;font-size:12.5px;color:var(--hc-mut);margin:2px 0 8px}'+
'.hc-tm .st{display:flex;justify-content:center;gap:14px;font-size:13px}.hc-tm .st em{font-style:normal;display:block;font-size:20px;font-weight:800;color:var(--hc-acc)}'+
'.hc-tot{margin-top:10px;text-align:center;font-size:14px;background:var(--hc-card);border-radius:16px;padding:10px}'+
'.hc-note{margin-top:10px;font-size:12.5px;color:var(--hc-mut);text-align:center;line-height:1.7}'+
'.hcb{display:flex;align-items:center;gap:10px;border-radius:18px;padding:11px 12px 11px 8px;margin:0 0 14px;background:var(--card,var(--paper-raised,#f8f2e6));color:var(--ink,#111);border:1.5px solid var(--maroon,var(--gold,#7d2d32));box-shadow:0 6px 18px rgba(90,70,40,.08);text-align:right;animation:hcIn .45s ease both}'+
'.hcb.exam{border-color:#5c86d6}.hcb.hol{border-color:#c9a91c}'+
'.hcb .i{flex:none;width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:19px;background:rgba(125,110,130,.12)}'+
'.hcb .m{flex:1;min-width:0;font-size:14.5px;font-weight:600;line-height:1.5;cursor:pointer}'+
'.hcb .m small{display:block;font-weight:400;font-size:12px;color:var(--muted,var(--ink-soft,#6b6155))}'+
'.hcb .x{flex:none;width:34px;height:34px;border:0;border-radius:10px;background:transparent;color:var(--muted,var(--ink-soft,#6b6155));font-size:20px;line-height:1;cursor:pointer}'+
'@keyframes hcIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}'+
'@media (prefers-reduced-motion:reduce){.hcb{animation:none}.hc-bar i{transition:none}}'+
'@media print{.hcb{display:none}}';
function injectCss(){if(document.getElementById('hcCss'))return;var s=document.createElement('style');s.id='hcCss';s.textContent=CSS;document.head.appendChild(s);}

/* ===== الرسم ===== */
function hero(aud){
  var t=today(),ti=termOf(t),h='';
  var now;
  if(ti>=0){var wk=Math.floor(diff(D(TERMS[ti].s),t)/7)+1;now=TERMS[ti].n+' · الأسبوع '+ar(wk);}
  else if(t<D(TERMS[0].s))now='قبل بدء العام الدراسي';
  else if(t<D(TERMS[1].s))now='إجازة منتصف العام الدراسي';
  else now='انتهى العام الدراسي';
  var tod=evsOn(t,aud).filter(function(e){return e.t!=='dip';});
  if(tod.length)now+='<br><small style="font-size:15px;font-weight:400">اليوم: '+esc(tod[0].n)+'</small>';
  // العدّ التنازلي لأقرب حدث قادم (لا يجري الآن)
  var nx=upcoming(aud,t).filter(function(u){return !u.now&&u.ev.t!=='dip';})[0];
  var cd='';
  if(nx)cd='<div class="hc-cd"><div class="hc-num">'+(nx.dd===1?'غدًا':ar(nx.dd))+(nx.dd===1?'':'<small>'+(nx.dd<=10?'أيام':'يومًا')+'</small>')+'</div><div><b>'+esc(nx.ev.n)+'</b><span>'+fmt(nx.s)+(nx.ev.e?' – '+fmt(nx.e):'')+'</span></div></div>';
  var done=countSchool(D(TERMS[0].s),new Date(t.getTime()-864e5));
  var pct=Math.min(100,Math.round(done/TOTAL_DAYS*100));
  h+='<div class="hc-hero"><div class="hc-yr">التقويم السنوي · العام الدراسي ٢٠٢٦/٢٠٢٧م</div><div class="hc-now">'+now+'</div>'+cd+
     '<div class="hc-prog"><div class="hc-bar"><i style="width:0" data-w="'+pct+'"></i></div><div class="hc-pl"><span>مضى '+ar(done)+' من '+ar(TOTAL_DAYS)+' يومًا دراسيًا</span><span>'+ar(pct)+'٪</span></div></div></div>';
  return h;
}
function upList(aud,all){
  var t=today(),L=upcoming(aud,t).filter(function(u){return u.ev.t!=='dip'||aud==='teacher';});
  var show=all?L:L.slice(0,5);
  if(!L.length)return '<div class="hc-it"><div class="tx">لا توجد مناسبات قادمة في هذا العام الدراسي.</div></div>';
  return show.map(function(u){
    var chip=u.now?'جارٍ الآن':inDays(u.dd);
    return '<div class="hc-it'+(u.now?' on':'')+'"><div class="hc-dt k-'+(RANK[u.ev.t]||u.ev.t==='occ'?u.ev.t:'school')+'"><b>'+ar(u.s.getDate())+'</b><small>'+MONTHS[u.s.getMonth()]+'</small></div>'+
      '<div class="tx">'+(u.ev.ic?u.ev.ic+' ':'')+esc(u.ev.n)+'<small>'+fmt(u.s)+(u.ev.e?' ← '+fmt(u.e):'')+(u.ev.ap?' · موعد تقريبي':'')+'</small></div>'+
      '<span class="hc-chip'+(u.dd>14&&!u.now?' far':'')+'">'+chip+'</span></div>';
  }).join('')+(L.length>5?'<button class="hc-more" data-more>'+(all?'عرض أقل ▲':'عرض كل المناسبات ('+ar(L.length)+') ▼')+'</button>':'');
}
function month(st){
  var y=st.y,m=st.m,aud=st.aud,t=today();
  var first=new Date(y,m,1),n=new Date(y,m+1,0).getDate(),h='',used={};
  for(var i=0;i<7;i++)h+='<div class="hc-wd">'+WDS[i]+'</div>';
  for(i=0;i<first.getDay();i++)h+='<button class="hc-d e" tabindex="-1" aria-hidden="true"></button>';
  for(var d=1;d<=n;d++){
    var dt=new Date(y,m,d),k=cellType(dt,aud),evs=evsOn(dt,aud),ic='';
    evs.forEach(function(e){if(e.ic&&!ic)ic=e.ic;});
    if(k)used[k]=1;
    h+='<button class="hc-d'+(k?' k-'+k:'')+(+dt===+t?' td':'')+(st.sel===key(dt)?' sel':'')+'" data-d="'+key(dt)+'" aria-label="'+fmt(dt)+'">'+(ic?'<span class="ic">'+ic+'</span>':'')+ar(d)+'</button>';
  }
  var leg=Object.keys(COLORS).filter(function(k){return used[k];}).map(function(k){return '<span><i class="k-'+k+'"></i>'+COLORS[k]+'</span>';}).join('');
  var canP=y*12+m>FIRST.y*12+FIRST.m,canN=y*12+m<LAST.y*12+LAST.m;
  return '<div class="hc-nav"><button data-nav="-1" aria-label="الشهر السابق" '+(canP?'':'disabled')+'>›</button><b>'+MONTHS[m]+' '+ar(y)+'م</b><button data-nav="1" aria-label="الشهر التالي" '+(canN?'':'disabled')+'>‹</button></div>'+
    '<div class="hc-g">'+h+'</div><div class="hc-info" id="hcInfo">'+dayInfo(st.sel?D(st.sel):null,aud)+'</div><div class="hc-leg">'+leg+'</div>';
}
function dayInfo(d,aud){
  if(!d)return '<span style="color:var(--hc-mut)">اضغط على أي يوم لمعرفة تفاصيله.</span>';
  var evs=evsOn(d,aud),L=[];
  evs.forEach(function(e){L.push((e.ic||ICON[e.t]||'•')+' '+esc(e.n)+(e.x?' '+esc(e.x):'')+(e.ap?' <small>(موعد تقريبي)</small>':''));});
  if(!L.length)L.push(isWk(d)?'إجازة نهاية الأسبوع':schoolDay(d)?'يوم دراسي':'لا يوجد دوام');
  else if(schoolDay(d)&&!evs.some(function(e){return e.t==='exam'||e.t==='start'||e.t==='end';}))L.push('يوم دراسي');
  return '<b>'+fmt(d)+'</b><br>'+L.join('<br>');
}
function terms(){
  var ti=termOf(today());
  return '<div class="hc-terms">'+TERMS.map(function(T,i){
    return '<div class="hc-tm'+(i===ti?' cur':'')+'"><b>'+T.n+'</b><small>'+fmt(D(T.s),1)+' – '+fmt(D(T.e),1)+'</small><div class="st"><span><em>'+ar(T.days)+'</em>يومًا دراسيًا</span><span><em>'+ar(T.weeks)+'</em>أسبوعًا</span></div></div>';
  }).join('')+'</div><div class="hc-tot">إجمالي العام الدراسي: <b>'+ar(TOTAL_DAYS)+'</b> يومًا دراسيًا في <b>'+ar(TOTAL_WEEKS)+'</b> أسبوعًا</div>'+
  '<div class="hc-note">مواعيد الإجازات الرسمية لعام ٢٠٢٧م تقريبية، وتُحدَّد نهائيًا بحسب القرارات التي تصدر بشأنها.<br>المصدر: التقويم السنوي لوزارة التعليم للمدارس الحكومية والخاصة المطبقة لنظام التقويم الحكومي.</div>';
}
function render(el,opt){
  if(!el)return; injectCss(); opt=opt||{};
  var aud=opt.aud==='teacher'?'teacher':'parent',t=today();
  var y=t.getFullYear(),m=t.getMonth();
  if(y*12+m<FIRST.y*12+FIRST.m){y=FIRST.y;m=FIRST.m;} if(y*12+m>LAST.y*12+LAST.m){y=LAST.y;m=LAST.m;}
  var st={y:y,m:m,aud:aud,sel:(y===t.getFullYear()&&m===t.getMonth())?key(t):null,all:false};
  el.innerHTML='<div class="hc">'+hero(aud)+
    '<div class="hc-h">⏰ المناسبات القادمة</div><div class="hc-up" id="hcUp">'+upList(aud,false)+'</div>'+
    '<div class="hc-h">🗓️ أيام العام الدراسي</div><div class="hc-mon" id="hcMon">'+month(st)+'</div>'+
    '<div class="hc-h">📚 الفصلان الدراسيان</div>'+terms()+'</div>';
  var bar=el.querySelector('.hc-bar i'); if(bar)requestAnimationFrame(function(){setTimeout(function(){bar.style.width=bar.getAttribute('data-w')+'%';},60);});
  var mon=el.querySelector('#hcMon'),up=el.querySelector('#hcUp');
  mon.onclick=function(e){
    var b=e.target.closest('button'); if(!b)return;
    if(b.hasAttribute('data-nav')){var v=st.y*12+st.m+(+b.getAttribute('data-nav'));st.y=Math.floor(v/12);st.m=v%12;st.sel=null;mon.innerHTML=month(st);return;}
    if(b.getAttribute('data-d')){st.sel=b.getAttribute('data-d');mon.innerHTML=month(st);}
  };
  // السحب يمينًا ويسارًا لتغيير الشهر
  var sx=null;
  mon.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;},{passive:true});
  mon.addEventListener('touchend',function(e){if(sx===null)return;var dx=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(dx)<50)return;
    var b=mon.querySelector('[data-nav="'+(dx>0?'1':'-1')+'"]');if(b&&!b.disabled)b.click();},{passive:true});
  up.onclick=function(e){if(e.target.closest('[data-more]')){st.all=!st.all;up.innerHTML=upList(aud,st.all);}};
}

/* شريط التنبيه: أهم تنبيه واحد، يُخفى بـ× حتى يتغيّر التنبيه */
function banner(el,opt){
  if(!el)return; injectCss(); opt=opt||{};
  var aud=opt.aud==='teacher'?'teacher':'parent';
  var dis={};try{dis=JSON.parse(localStorage.getItem('hsCalDismiss')||'{}');}catch(e){}
  var L=alerts(aud).filter(function(a){return !dis[a.id];});
  if(!L.length){el.innerHTML='';el.hidden=true;return;}
  var a=L[0],more=L.length>1?'<small>و'+(L.length===2?'تنبيه آخر':ar(L.length-1)+' تنبيهات أخرى')+' · اضغط لفتح التقويم السنوي</small>':'<small>اضغط لفتح التقويم السنوي</small>';
  el.hidden=false;
  el.innerHTML='<div class="hcb '+a.lvl+'" role="status"><span class="i">'+a.ic+'</span><div class="m">'+esc(a.msg)+more+'</div><button class="x" aria-label="إخفاء التنبيه">×</button></div>';
  el.querySelector('.m').onclick=function(){if(opt.onOpen)opt.onOpen();};
  el.querySelector('.x').onclick=function(){
    dis[a.id]=1; var ks=Object.keys(dis); if(ks.length>60)ks.slice(0,ks.length-60).forEach(function(k){delete dis[k];});
    try{localStorage.setItem('hsCalDismiss',JSON.stringify(dis));}catch(e){}
    banner(el,opt);
  };
}

window.HSCal={render:render,banner:banner,alerts:alerts,events:EV,terms:TERMS,termOf:function(d){return termOf(d||today());}};
})();
