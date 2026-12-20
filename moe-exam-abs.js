/* بوابة المعلم ← البوابة التعليمية: نقل غياب الطلاب عن الامتحانات (المرصود في بوابة المعلم: الامتحانات ← رصد الغياب)
   إلى صفحة «تسجيل حالات الغياب والغش» (ExamsUI/StudentAbsenceCheat.aspx).
   يُحمَّل تلقائيًا بإضافة Tampermonkey (moe-exam-abs.user.js). يعمل في متصفح الشخص المخوّل وبحسابه هو.
   طريقة العمل: يختار المستخدم في صفحة الوزارة الصف والاختبار والمادة والشعبة ويضغط «عرض»، ثم يضغط «تعليم الغائبين»
   في نافذة السكربت: كل غائب مرصود في بوابة المعلم يُختار له «غياب بدون عذر»، ومن عُلِّم سابقًا «غياب بدون عذر»
   وليس غائبًا في بوابة المعلم يُعاد «حاضر»، و«غياب بعذر» لا يُلمس. ثم يضغط المستخدم «حفظ» في صفحة الوزارة بنفسه.
   الطالب يُعرف برقمه المدرسي، وإن لم يوجد فبالاسم دون «بن/بنت». */
(function () {
  'use strict';
  if (window.top !== window.self) return;
  if (window.__hmExAbs) { window.__hmExAbs.show(); return; }
  var CFG = window.HM_MOE_CFG || {};
  var API = CFG.api || 'https://script.google.com/macros/s/AKfycbz40K2J9UpT7Qc6E3Nfhywqs3LdnX9wAHUZ64fo-kbF1Rp9seJIJ-2TUpUJbjLZo1-duw/exec';
  var TOK = 'hmExTok';
  var GRADES = ['السابع', 'الثامن', 'التاسع', 'العاشر'];
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var ar = function (n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); };
  var en = function (s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); }); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  var sget = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  var sset = function (k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} };
  var txt = function (el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
  function nz(s) {
    return en(s).replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, '').trim();
  }
  // الاسم للمقارنة: دون «بن» و«بنت» (الوزارة تكتب الاسم دونهما غالبًا)
  function nn(s) { return nz(String(s || '').replace(/(^|\s)(بن|بنت)(?=\s)/g, ' ')); }
  var idn = function (s) { return en(s).replace(/\D/g, '').replace(/^0+/, ''); };

  /* ---------- الواجهة ---------- */
  var css = '#hmEx{position:fixed;z-index:2147483000;top:12px;left:12px;width:420px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;' +
    'background:#fff;border:2px solid #7a1c22;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.25);font:15px/1.6 Tahoma,Arial,sans-serif;color:#222;direction:rtl;text-align:right}' +
    '#hmEx .hd{background:#7a1c22;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:bold}' +
    '#hmEx .hd button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer}' +
    '#hmEx .bd{padding:14px}#hmEx input{width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid #bbb;border-radius:8px;margin:3px 0 9px;font:inherit}' +
    '#hmEx .btn{display:block;width:100%;padding:10px;border:0;border-radius:10px;background:#7a1c22;color:#fff;font:bold 16px Tahoma,Arial;cursor:pointer;margin-top:10px}' +
    '#hmEx .btn[disabled]{opacity:.5;cursor:default}#hmEx .btn.g{background:#eee;color:#333}' +
    '#hmEx .s{border:1px solid #e5d9c3;border-radius:10px;padding:7px 10px;margin:6px 0;background:#fbf7ef}' +
    '#hmEx .ok{color:#1d7a3a}#hmEx .er{color:#b3261e}#hmEx .mu{color:#777;font-size:13px}#hmEx ul{margin:4px 0 0;padding-right:18px}' +
    '#hmExFab{position:fixed;z-index:2147482999;bottom:16px;left:16px;width:42px;height:42px;padding:0;background:#7a1c22;color:#fff;border:0;border-radius:50%;' +
    'font:20px/42px Tahoma,Arial,sans-serif;text-align:center;box-shadow:0 4px 12px rgba(122,28,34,.4);cursor:pointer}#hmExFab:hover{transform:scale(1.1)}' +
    'tr.hmExAbs td{background:#fde2e1 !important}tr.hmExBack td{background:#e3f4e6 !important}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var fab = document.createElement('button'); fab.id = 'hmExFab'; fab.type = 'button'; fab.textContent = '🚫'; fab.title = 'غياب الامتحانات من بوابة المعلم';
  document.body.appendChild(fab);
  var box = document.createElement('div'); box.id = 'hmEx'; box.style.display = 'none';
  box.innerHTML = '<div class="hd"><span>غياب الامتحانات: بوابة المعلم ← البوابة التعليمية</span><button type="button" title="إغلاق">×</button></div><div class="bd" id="hmExBd"></div>';
  document.body.appendChild(box);
  var bd = $('hmExBd');
  box.querySelector('.hd button').onclick = function () { box.style.display = 'none'; fab.style.display = ''; };
  function open() { box.style.display = ''; fab.style.display = 'none'; start(); }
  fab.onclick = open;
  window.__hmExAbs = { show: open };

  /* ---------- الاتصال ببوابة المعلم ---------- */
  function api(action, args, tries) {
    tries = tries === undefined ? 3 : tries;
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, args: args }) })
      .then(function (r) { return r.text(); }, function () { var e = new Error('تعذّر الاتصال ببوابة المعلم. تحقق من الإنترنت ثم أعد المحاولة.'); e.net = 1; throw e; })
      .then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { var x = new Error('رد غير متوقع من بوابة المعلم. أعد المحاولة بعد قليل.'); x.net = 1; throw x; } if (!j.ok) { var er = new Error(j.error || 'خطأ'); if (j.retry) er.net = 1; throw er; } if (typeof j.data === 'string' && /الخادم|يعمل/.test(j.data)) { var g = new Error('وصل رد غير متوقع من بوابة المعلم. أعد المحاولة بعد قليل.'); g.net = 1; throw g; } return j.data; })
      .catch(function (e) {
        if (!e.net || tries <= 0) throw e;
        return new Promise(function (ok) { setTimeout(ok, 1500 * (4 - tries)); }).then(function () { return api(action, args, tries - 1); });
      });
  }
  function tapi(action) {
    var args = [sget(TOK)].concat([].slice.call(arguments, 1));
    return api(action, args).catch(function (e) {
      if (/انتهت الجلسة|سجّل الدخول/.test(e.message)) { sset(TOK, null); loginView(e.message); }
      throw e;
    });
  }
  function loginView(msg) {
    bd.innerHTML = '<div>سجّل الدخول بحسابك في <b>بوابة المعلم</b> (وليس البوابة التعليمية):</div>' +
      (msg ? '<div class="er">' + esc(msg) + '</div>' : '') +
      '<input type="text" id="hmExCiv" placeholder="الرقم المدني" inputmode="numeric"><input type="password" id="hmExPw" placeholder="كلمة المرور">' +
      '<button class="btn" id="hmExLg">دخول</button><div class="mu">يلزم أن تكون لديك صلاحية «النقل التلقائي». يبقى الدخول في هذه النافذة فقط حتى إغلاق المتصفح.</div>';
    $('hmExLg').onclick = function () {
      var b = $('hmExLg'); b.disabled = true; b.textContent = 'جارٍ الدخول…';
      api('login', [$('hmExCiv').value.trim(), $('hmExPw').value, false]).then(function (r) {
        return api('moeMarksLogin', [r.token]).then(function () { sset(TOK, r.token); start(); });
      }).catch(function (e) { loginView(e.message); });
    };
    $('hmExPw').onkeydown = function (e) { if (e.key === 'Enter') $('hmExLg').click(); };
  }

  /* ---------- قراءة صفحة الوزارة ---------- */
  // عنوان القائمة: الخلية السابقة لخليتها في الصف نفسه (أو <label for>)
  function labelOf(sel) {
    if (sel.id) { var l = document.querySelector('label[for="' + sel.id + '"]'); if (l && txt(l)) return txt(l); }
    var el = sel;
    for (var k = 0; k < 4 && el; k++) {
      var p = el.previousElementSibling;
      while (p) {
        if (p.querySelector && p.querySelector('select')) break;
        var t = txt(p); if (t) return t;
        p = p.previousElementSibling;
      }
      el = el.parentElement;
    }
    return '';
  }
  function selText(s) { var o = s && s.options[s.selectedIndex]; return o ? o.text.trim() : ''; }
  function current() {
    var all = [].slice.call(document.querySelectorAll('select')).filter(function (s) { return !s.closest('#hmEx'); }), c = {};
    all.forEach(function (s) {
      var l = nz(labelOf(s)).replace(/[:：]/g, ''), v = selText(s);
      if (/^الصف$/.test(l)) c.gradeT = v;
      else if (/^الفصلالدراسي/.test(l)) c.termT = v;
      else if (/^الاختبار/.test(l)) c.examT = v;
      else if (/^المواد|^الماده/.test(l)) c.subjT = v;
      else if (/^الشعبه/.test(l)) c.secT = v;
    });
    GRADES.forEach(function (g) { if (c.gradeT && nz(c.gradeT).indexOf(nz(g)) > -1) c.grade = g; });
    var m = en(c.secT || '').match(/(\d+)\s*$/); if (m) c.section = String(Number(m[1]));
    c.final = !!c.examT && nz(c.examT).indexOf('نهايه') > -1;
    c.term = c.termT ? (nz(c.termT).indexOf('الثاني') > -1 ? '2' : '1') : '';
    return c;
  }
  // جدول الطلاب: الصف الذي فيه عنوان «غياب بدون عذر»، ثم لكل طالب: الرقم والاسم وخيارات الحالة الثلاثة
  function roster() {
    var heads = [].slice.call(document.querySelectorAll('tr')).filter(function (tr) {
      if (tr.closest('#hmEx')) return false;
      var cells = [].slice.call(tr.children);
      return cells.some(function (c) { return nz(txt(c)) === nz('غياب بدون عذر'); });
    });
    var h = heads[heads.length - 1];
    if (!h) return null;
    var cells = [].slice.call(h.children).map(function (c) { return nz(txt(c)); });
    var col = function (t) { return cells.indexOf(nz(t)); };
    var C = { id: col('الرقم المدرسي'), name: col('اسم الطالب'), pres: col('حاضر'), exc: col('غياب بعذر'), abs: col('غياب بدون عذر') };
    if (C.abs < 0 || C.pres < 0) return null;
    var out = [], tr = h.nextElementSibling;
    var rows = [].slice.call(h.parentElement.children).slice([].indexOf.call(h.parentElement.children, h) + 1);
    if (h.parentElement.tagName === 'THEAD') { var tb = h.closest('table').tBodies[0]; rows = tb ? [].slice.call(tb.rows) : []; }
    rows.forEach(function (r) {
      var td = r.children, radio = function (i) { return i > -1 && td[i] ? td[i].querySelector('input[type=radio]') : null; };
      var p = radio(C.pres), a = radio(C.abs);
      if (!p || !a) return;
      out.push({ tr: r, id: C.id > -1 && td[C.id] ? idn(txt(td[C.id])) : '', name: C.name > -1 && td[C.name] ? txt(td[C.name]) : '',
                 pres: p, exc: radio(C.exc), abs: a });
    });
    void tr;
    return out;
  }
  function saveBtn() {
    return [].slice.call(document.querySelectorAll('input[type=submit],input[type=button],button,a')).filter(function (b) {
      return !b.closest('#hmEx') && nz(b.value || txt(b)) === 'حفظ';
    })[0] || null;
  }
  function setRadio(r) {
    if (r.checked) return;
    r.checked = true;   // دون click حتى لا يُرسل إعادة تحميل الصفحة إن كانت الخيارات مربوطة بها
  }

  /* ---------- الخطوات ---------- */
  var STATE = 'hmExRun', DONE = 'hmExDone|';
  var lget = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lset = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function dLabel(d) { var p = String(d).split('-'); var dt = new Date(+p[0], +p[1] - 1, +p[2]); return DAYS[dt.getDay()] + ' ' + ar(+p[2]) + '/' + ar(+p[1]); }
  function keyOf(x) { return [x.d, x.subj, x.grade, x.sec].join('|'); }
  var DATA = null;
  function logout() { return '<div class="mu" style="margin-top:10px">مسجّل في بوابة المعلم — <a href="#" id="hmExOut">خروج</a></div>'; }
  function bindOut() { var o = $('hmExOut'); if (o) o.onclick = function (e) { e.preventDefault(); sset(TOK, null); loginView(); }; }
  function errView(msg, retry) {
    bd.innerHTML = '<div class="er">' + esc(msg) + '</div><button class="btn g" id="hmExRe">' + (retry ? 'إعادة المحاولة' : 'رجوع') + '</button>' + logout();
    $('hmExRe').onclick = function () { sset(STATE, null); start(); }; bindOut();
  }

  // الشاشة الأولى: الامتحانات المرصودة في بوابة المعلم، ولكل امتحان الشعب المرصودة. الضغط على شعبة يختارها في الصفحة
  function start() {
    if (!sget(TOK)) { loginView(); return; }
    bd.innerHTML = '<div class="mu">جارٍ جلب غياب الامتحانات المرصود في بوابة المعلم…</div>';
    tapi('getExamAbsLog', {}).then(function (d) { DATA = d; listView(); }).catch(function (e) { if (sget(TOK)) errView(e.message, true); });
  }
  function listView() {
    var ex = {};                                   // التاريخ|المادة ← {الصف ← {الشعبة ← عدد الغائبين}}
    Object.keys(DATA.status || {}).forEach(function (k) {
      var p = k.split('|'), e = p[0] + '|' + p[1];
      ((ex[e] = ex[e] || {})[p[2]] = ex[e][p[2]] || {})[p[3]] = DATA.status[k];
    });
    (DATA.list || []).forEach(function (x) {      // احتياطًا: غائب بلا حالة شعبة
      var e = x.d + '|' + x.subj, g = ((ex[e] = ex[e] || {})[x.grade] = ex[e][x.grade] || {});
      if (g[x.sec] == null) g[x.sec] = DATA.list.filter(function (y) { return keyOf(y) === keyOf(x); }).length;
    });
    var keys = Object.keys(ex).sort().reverse();
    if (!keys.length) { bd.innerHTML = '<div class="er">لم يُرصد أي غياب امتحانات في بوابة المعلم بعد.</div><button class="btn g" id="hmExRe">تحديث</button>' + logout(); $('hmExRe').onclick = start; bindOut(); return; }
    var cur = sget('hmExSel'); if (keys.indexOf(cur) < 0) cur = keys[0];
    var h = '<div>الامتحان:</div><select id="hmExE" style="width:100%;padding:7px;border-radius:8px;font:inherit;margin:3px 0 8px">' +
      keys.map(function (k) { var p = k.split('|'); return '<option value="' + esc(k) + '"' + (k === cur ? ' selected' : '') + '>' + esc(dLabel(p[0]) + ' — ' + p[1]) + '</option>'; }).join('') + '</select>';
    var gs = ex[cur], p0 = cur.split('|');
    GRADES.filter(function (g) { return gs[g]; }).forEach(function (g) {
      var secs = Object.keys(gs[g]).sort(function (a, b) { return a - b; });
      h += '<div class="s"><b>' + esc(g) + '</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px">' + secs.map(function (sc) {
        var n = gs[g][sc], k = [p0[0], p0[1], g, sc].join('|'), done = lget(DONE + k);
        return '<button type="button" class="hmExSec" data-k="' + esc(k) + '" style="border:1px solid ' + (done ? '#1d7a3a' : '#7a1c22') + ';background:' + (done ? '#e3f4e6' : '#fff') +
          ';border-radius:9px;padding:4px 9px;cursor:pointer;font:14px Tahoma,Arial">' + (done ? '✔ ' : '') + '<b>' + ar(sc) + '</b> <span style="color:' + (n ? '#b3261e' : '#777') + '">(' + (n ? ar(n) + ' غ' : 'لا غياب') + ')</span></button>';
      }).join('') + '</div></div>';
    });
    h += '<div class="mu">اضغط الشعبة: يختار السكربت الصف والفصل والمادة والاختبار والشعبة ويضغط «عرض»، ثم يعلّم الغائبين «غياب بدون عذر». بعدها اضغط «حفظ». الشعبة المحفوظة تظهر بالأخضر ✔.</div>' +
      '<button class="btn g" id="hmExRe">تحديث</button>' + logout();
    bd.innerHTML = h; bindOut();
    $('hmExRe').onclick = start;
    $('hmExE').onchange = function () { sset('hmExSel', this.value); listView(); };
    [].forEach.call(bd.querySelectorAll('.hmExSec'), function (b) { b.onclick = function () { go(b.getAttribute('data-k')); }; });
  }
  function go(k) {
    var p = k.split('|');
    var abs = (DATA.list || []).filter(function (x) { return keyOf(x) === k; }).map(function (x) { return { name: x.name, id: x.id }; });
    sset(STATE, JSON.stringify({ k: k, d: p[0], subj: p[1], grade: p[2], sec: p[3], abs: abs, n: 0, stage: 'sel', t: Date.now() }));
    drive();
  }

  /* ---------- اختيار القوائم في صفحة الوزارة (قد تُعاد تحميل الصفحة بعد كل اختيار؛ الحالة في sessionStorage فيُكمل بعد التحميل) ---------- */
  var ORDER = ['grade', 'term', 'subj', 'exam', 'sec'];
  var LBL = { grade: 'الصف', term: 'الفصل الدراسي', subj: 'المواد', exam: 'الاختبار', sec: 'الشعبة' };
  function findSel(kind) {
    var re = { grade: /^الصف$/, term: /^الفصلالدراسي/, subj: /^المواد|^الماده/, exam: /^الاختبار/, sec: /^الشعبه/ }[kind];
    return [].slice.call(document.querySelectorAll('select')).filter(function (s) { return !s.closest('#hmEx') && re.test(nz(labelOf(s)).replace(/[:：]/g, '')); })[0] || null;
  }
  function findOpt(s, kind, R) {
    var os = [].slice.call(s.options).filter(function (o) { return o.value !== '' && !/^-|اختر|الكل/.test(o.text.trim()); });
    if (kind === 'grade') return os.filter(function (o) { return nz(o.text).indexOf(nz(R.grade)) > -1; })[0];
    if (kind === 'term') return os.filter(function (o) { return /الاول/.test(nz(o.text)); })[0];
    if (kind === 'exam') return os.filter(function (o) { return /نهايه/.test(nz(o.text)); })[0];
    if (kind === 'sec') return os.filter(function (o) { var m = en(o.text).match(/(\d+)\s*$/); return m && String(+m[1]) === String(+R.sec); })[0];
    var sj = nz(R.subj).replace(/^ال/, '');
    return os.filter(function (o) { return nz(o.text).replace(/^ال/, '') === sj; })[0] ||
           os.filter(function (o) { var b = nz(o.text).replace(/^ال/, ''); return b.indexOf(sj) > -1 || sj.indexOf(b) > -1; })[0];
  }
  function busyPage() { try { var prm = window.Sys && Sys.WebForms && Sys.WebForms.PageRequestManager.getInstance(); return !!(prm && prm.get_isInAsyncPostBack()); } catch (e) { return false; } }
  function settle(min) {
    var t0 = Date.now();
    return new Promise(function (ok) { (function loop() { if (Date.now() - t0 > min && !busyPage() && document.readyState === 'complete') return ok(); if (Date.now() - t0 > 60000) return ok(); setTimeout(loop, 250); })(); });
  }
  function waitFor(fn, ms) {
    var t0 = Date.now();
    return new Promise(function (ok) { (function loop() { var v = fn(); if (v || Date.now() - t0 > ms) return ok(v); setTimeout(loop, 300); })(); });
  }
  function fire(el) { try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {} }
  function stateGet() { try { return JSON.parse(sget(STATE) || 'null'); } catch (e) { return null; } }
  function title(R) { return '<div class="s"><b>' + esc(R.grade) + ' ' + ar(R.sec) + '</b> — ' + esc(R.subj) + '<br><span class="mu">' + esc(dLabel(R.d)) + '</span></div>'; }
  function drive() {
    var R = stateGet(); if (!R) return start();
    if (Date.now() - R.t > 5 * 60000) { sset(STATE, null); return start(); }
    box.style.display = ''; fab.style.display = 'none';
    if (R.stage === 'shown') return waitFor(roster, 20000).then(function (r) { if (r && r.length) mark(R, r); else { sset(STATE, null); errView('ضُغط «عرض» ولم يظهر جدول الطلاب. تأكد من الاختيارات ثم أعد المحاولة.'); } });
    bd.innerHTML = title(R) + '<div class="mu" id="hmExSt">جارٍ اختيار القوائم في الصفحة… لا تضغط شيئًا.</div>';
    var st = function (t) { var e = $('hmExSt'); if (e) e.textContent = t; };
    var i = 0;
    function next() {
      if (++R.n > 30) throw new Error('تعذّر ضبط القوائم في صفحة الوزارة (تتغير الاختيارات بعد كل اختيار).');
      sset(STATE, JSON.stringify(R));
      if (i >= ORDER.length) {
        // تحقق نهائي: كل القوائم على المطلوب؟ وإلا نعيد الدورة
        var bad = ORDER.filter(function (k) { var s = findSel(k), o = s && findOpt(s, k, R); return !(s && o && s.value === o.value); });
        if (bad.length) { i = 0; return settle(800).then(next); }
        var b = [].slice.call(document.querySelectorAll('input[type=submit],input[type=button],input[type=image],button,a')).filter(function (x) { return !x.closest('#hmEx') && /^عرض$/.test(nz(x.value || x.alt || txt(x))); })[0];
        if (!b) throw new Error('لم أجد زر «عرض» في الصفحة.');
        R.stage = 'shown'; sset(STATE, JSON.stringify(R)); st('جارٍ العرض…');
        b.click();
        return settle(1500).then(drive);
      }
      var kind = ORDER[i];
      st('جارٍ اختيار «' + LBL[kind] + '»…');
      return waitFor(function () { var s = findSel(kind); return s && findOpt(s, kind, R) ? s : null; }, 15000).then(function (s) {
        if (!s) {
          var s2 = findSel(kind);
          throw new Error(!s2 ? 'لم أجد قائمة «' + LBL[kind] + '» في الصفحة.' : 'لا يوجد الخيار المطلوب في قائمة «' + LBL[kind] + '» (' + ({ grade: R.grade, term: 'الفصل الأول', subj: R.subj, exam: 'امتحان نهاية الفصل', sec: R.sec })[kind] + ').');
        }
        var o = findOpt(s, kind, R); i++;
        if (s.value === o.value) return next();
        s.value = o.value; fire(s);
        return settle(1200).then(next);   // إن أعادت الصفحة التحميل يكمل السكربت بعده من الحالة المحفوظة
      });
    }
    Promise.resolve().then(next).catch(function (e) { sset(STATE, null); errView(e.message); });
  }

  // بعد ظهور الجدول: تعليم الغائبين مباشرة
  function mark(R, rows) {
    sset(STATE, null);
    var byId = {}, byName = {};
    rows.forEach(function (s) { if (s.id) byId[s.id] = s; byName[nn(s.name)] = s; });
    var plan = [], miss = [];
    R.abs.forEach(function (x) { var s = (x.id && byId[idn(x.id)]) || byName[nn(x.name)]; if (s) { if (plan.indexOf(s) < 0) plan.push(s); } else miss.push(x); });
    var back = rows.filter(function (s) { return s.abs.checked && plan.indexOf(s) < 0; });
    var excused = plan.filter(function (s) { return s.exc && s.exc.checked; });
    plan.forEach(function (s) { if (excused.indexOf(s) < 0) { setRadio(s.abs); s.tr.classList.add('hmExAbs'); } });
    back.forEach(function (s) { setRadio(s.pres); s.tr.classList.add('hmExBack'); });
    var sb = saveBtn();
    if (sb && !sb.__hmEx) { sb.__hmEx = 1; sb.addEventListener('click', function () { lset(DONE + R.k, String(Date.now())); }); }
    var h = title(R) + '<div class="ok"><b>تم العرض والتعليم.</b></div>';
    h += R.abs.length ? '<div>«غياب بدون عذر» (بالأحمر): ' + ar(plan.length - excused.length) + '</div><ul>' + plan.map(function (s) { return '<li>' + esc(s.name) + (excused.indexOf(s) > -1 ? ' <span class="mu">(مُعلَّم بعذر — لم يُغيَّر)</span>' : '') + '</li>'; }).join('') + '</ul>'
                      : '<div class="ok">لا غائبين في هذه الشعبة: كل الطلاب «حاضر».</div>';
    if (miss.length) h += '<div class="er">لم أجدهم في الجدول (علّمهم يدويًا): ' + miss.map(function (x) { return esc(x.name); }).join('، ') + '</div>';
    if (back.length) h += '<div class="s">أُعيدوا «حاضر» (بالأخضر) لأنهم ليسوا غائبين في بوابة المعلم: ' + back.map(function (s) { return esc(s.name); }).join('، ') + '</div>';
    h += '<div style="margin-top:6px">راجع الجدول ثم اضغط <b>«حفظ»</b> في صفحة الوزارة.</div>' +
      (sb ? '<button class="btn" id="hmExSv">اذهب إلى زر «حفظ»</button>' : '') +
      '<button class="btn g" id="hmExBk">شعبة أخرى</button>' + logout();
    bd.innerHTML = h; bindOut();
    $('hmExBk').onclick = function () { DATA ? listView() : start(); };
    if (sb) $('hmExSv').onclick = function () { sb.scrollIntoView({ block: 'center' }); sb.style.outline = '3px solid #7a1c22'; };
    var first = plan[0] || back[0]; if (first) first.tr.scrollIntoView({ block: 'center' });
  }

  // تُفتح النافذة تلقائيًا عند فتح الصفحة، وتُكمل الاختيار إن كانت الصفحة أُعيد تحميلها أثناءه
  if (stateGet()) drive(); else open();
})();
