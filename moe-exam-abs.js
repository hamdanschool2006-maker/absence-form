/* بوابة المعلم ← البوابة التعليمية: نقل غياب الطلاب عن الامتحانات (المرصود في بوابة المعلم: الامتحانات ← رصد الغياب)
   إلى صفحة «تسجيل حالات الغياب والغش» (ExamsUI/StudentAbsenceCheat.aspx).
   يُحمَّل تلقائيًا بإضافة Tampermonkey (moe-exam-abs.user.js). يعمل في متصفح الشخص المخوّل وبحسابه هو.
   طريقة العمل: تظهر النافذة عند فتح الصفحة، فيختار المستخدم الامتحان (التاريخ — المادة) والصف، ويضغط «إدخال الغياب وحفظه»،
   فيفتح السكربت الصفحة نفسها في إطار مخفي، ولكل شعبة رُصدت في بوابة المعلم: يختار الصف ← الفصل الأول ← المادة ← امتحان نهاية الفصل
   ← الشعبة ← «عرض»، ويضع «غياب بدون عذر» للغائبين، ويعيد «حاضر» لمن عُلِّم بدون عذر وليس غائبًا (و«غياب بعذر» لا يُلمس)،
   ثم «حفظ»، ثم يعيد العرض ويتحقق.
   الطالب يُعرف برقمه المدرسي، وإن لم يوجد فبالاسم دون «بن/بنت». */
(function () {
  'use strict';
  if (window.top !== window.self) return;
  if (window.__hmExAbs) { window.__hmExAbs.show(); return; }
  var CFG = window.HM_MOE_CFG || {};
  var API = CFG.api || 'https://script.google.com/macros/s/AKfycbypcbfpTOgvWsYWgVaOwmBcmT-gltaM8bt_kIJ4DYbxccvJkzZRjaY2gYIT1q2cg7jEnw/exec';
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
    '#hmEx .bd{padding:14px}#hmEx input[type=text],#hmEx input[type=password]{width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid #bbb;border-radius:8px;margin:3px 0 9px;font:inherit}' +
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
  var opened = false;
  function open() { box.style.display = ''; fab.style.display = 'none'; if (!opened || !busy) { opened = true; start(); } }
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

  /* ---------- قراءة صفحة الوزارة (في المستند d: الصفحة أو الإطار المخفي) ---------- */
  function labelOf(sel) {
    var d = sel.ownerDocument;
    if (sel.id) { var l = d.querySelector('label[for="' + sel.id + '"]'); if (l && txt(l)) return txt(l); }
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
  // جدول الطلاب: الصف الذي فيه عنوان «غياب بدون عذر»، ولكل طالب: الرقم والاسم وخيارات الحالة
  function roster(d) {
    var heads = [].slice.call(d.querySelectorAll('tr')).filter(function (tr) {
      return [].some.call(tr.children, function (c) { return nz(txt(c)) === nz('غياب بدون عذر'); });
    });
    var h = heads[heads.length - 1];
    if (!h) return null;
    var cells = [].slice.call(h.children).map(function (c) { return nz(txt(c)); });
    var col = function (t) { return cells.indexOf(nz(t)); };
    var C = { id: col('الرقم المدرسي'), name: col('اسم الطالب'), pres: col('حاضر'), exc: col('غياب بعذر'), abs: col('غياب بدون عذر') };
    if (C.abs < 0 || C.pres < 0) return null;
    var rows = [].slice.call(h.parentElement.children).slice([].indexOf.call(h.parentElement.children, h) + 1);
    if (h.parentElement.tagName === 'THEAD') { var tb = h.closest('table').tBodies[0]; rows = tb ? [].slice.call(tb.rows) : []; }
    var out = [];
    rows.forEach(function (r) {
      var td = r.children, radio = function (i) { return i > -1 && td[i] ? td[i].querySelector('input[type=radio]') : null; };
      var p = radio(C.pres), a = radio(C.abs);
      if (!p || !a) return;
      out.push({ tr: r, id: C.id > -1 && td[C.id] ? idn(txt(td[C.id])) : '', name: C.name > -1 && td[C.name] ? txt(td[C.name]) : '', pres: p, exc: radio(C.exc), abs: a });
    });
    return out;
  }
  // الأزرار في صفحة الوزارة قد تكون صورًا بلا نص: يُبحث بالنص أولًا، ثم بالمعرّف/الصورة، ثم بالموضع
  // (زر «عرض» = أول زر بعد قائمة الشعبة، و«حفظ» = أول زر بعد جدول الطلاب). الروابط لا تُضغط إلا إذا كان نصها مطابقًا
  var BAD = /cancel|clear|reset|print|export|excel|logout|lang|english|الغاء|طباعه|خروج/i;
  function findBtn(d, re) {
    var isSave = /حفظ/.test(String(re));
    var all = [].slice.call(d.querySelectorAll('input[type=submit],input[type=button],input[type=image],button,a')).filter(function (b) { return !b.closest('#hmEx'); });
    var label = function (b) {
      var im = b.tagName === 'A' || b.tagName === 'BUTTON' ? b.querySelector('img') : null;
      return nz(b.value || b.title || b.alt || txt(b) || (im && (im.alt || im.title)) || '');
    };
    var hit = all.filter(function (b) { return re.test(label(b)); })[0];
    if (hit) return hit;
    var ins = all.filter(function (b) { return b.tagName !== 'A'; });
    var key = function (b) { return [b.id, b.name, b.getAttribute('src'), b.getAttribute('onclick'), label(b)].join(' '); };
    var en = isSave ? /save/i : /show|view|display|search|retrieve/i;
    hit = ins.filter(function (b) { return en.test(key(b)) && !BAD.test(key(b)); })[0];
    if (hit) return hit;
    var R = roster(d), anchor = isSave ? (R && R.length ? R[R.length - 1].tr.closest('table') : null) : (findSel(d, 'sec') || findSel(d, 'exam'));
    if (!anchor) return null;
    return ins.filter(function (b) {
      return (anchor.compareDocumentPosition(b) & 4) && !anchor.contains(b) && !BAD.test(key(b)) && (isSave || !(R && R.length && R[0].tr.closest('table').contains(b)));
    })[0] || null;
  }
  function btnList(d) {
    return [].slice.call(d.querySelectorAll('input[type=submit],input[type=button],input[type=image],button')).map(function (b) {
      return (b.id || b.name || '?') + (b.value ? '=' + b.value : '') + (b.src ? '[' + String(b.src).split('/').pop() + ']' : '');
    }).join('، ') || 'لا شيء';
  }
  function setRadio(r) { if (!r.checked) r.checked = true; }   // دون click حتى لا تُرسل الصفحة طلبًا عند كل خيار
  function bodyText(d) { return d.body ? txt(d.body) : ''; }

  /* ---------- الإطار المخفي: الصفحة الحقيقية كما يضغطها المستخدم ---------- */
  var IFR = null, ALERTS = [];
  var sleep = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
  function frame() {
    if (IFR) return IFR;
    IFR = document.createElement('iframe');
    // sandbox: يمنع صفحة الإطار من نقل الصفحة الأصلية أو إظهار نوافذ تنبيه
    IFR.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
    IFR.style.cssText = 'position:fixed;left:-4000px;top:0;width:1200px;height:900px;border:0;visibility:hidden';
    document.body.appendChild(IFR);
    return IFR;
  }
  function tame(w) {
    try { w.alert = function (m) { ALERTS.push(String(m)); }; w.confirm = function (m) { ALERTS.push(String(m)); return true; }; w.showModalDialog = function () { return true; }; } catch (e) {}
  }
  // ينفّذ action ثم ينتظر هدوء الصفحة: إعادة تحميل كاملة، أو تحديث جزئي (UpdatePanel)، أو لا شيء
  function step(action, minWait, needLoad) {
    var f = frame(), nav = false, loaded = false, t0 = Date.now(), tl = 0;
    var onl = function () { loaded = true; tl = Date.now(); try { tame(f.contentWindow); } catch (e) {} };
    f.addEventListener('load', onl);
    try { tame(f.contentWindow); f.contentWindow.addEventListener('beforeunload', function () { nav = true; }); } catch (e) {}
    try { action(f); } catch (e) { f.removeEventListener('load', onl); return Promise.reject(e); }
    return new Promise(function (res, rej) {
      (function loop() {
        var w = f.contentWindow, d = null, busyP = false;
        try { d = f.contentDocument; } catch (e) { f.removeEventListener('load', onl); rej(new Error('تعذّر قراءة صفحة البوابة التعليمية.')); return; }
        try { var prm = w.Sys && w.Sys.WebForms && w.Sys.WebForms.PageRequestManager.getInstance(); busyP = !!(prm && prm.get_isInAsyncPostBack()); } catch (e) {}
        var ready = d && d.readyState === 'complete' && d.body;
        var done = (nav || needLoad) ? (loaded && ready && Date.now() - tl > 700) : (ready && !busyP && Date.now() - t0 > (minWait || 1200));
        if (done) {
          f.removeEventListener('load', onl);
          if (!d.querySelector('select')) { rej(new Error('لم تظهر صفحة تسجيل الغياب (ربما انتهت جلسة البوابة التعليمية). ' + (d.title || ''))); return; }
          res(d); return;
        }
        if (Date.now() - t0 > 90000) { f.removeEventListener('load', onl); rej(new Error('انتهت مهلة انتظار البوابة التعليمية (٩٠ ثانية).')); return; }
        setTimeout(loop, 250);
      })();
    });
  }
  function fire(el) { var W = el.ownerDocument.defaultView; try { el.dispatchEvent(new W.Event('change', { bubbles: true })); } catch (e) {} }

  var ORDER = ['grade', 'term', 'subj', 'exam', 'sec'];
  var LBL = { grade: 'الصف', term: 'الفصل الدراسي', subj: 'المواد', exam: 'الاختبار', sec: 'الشعبة' };
  function findSel(d, kind) {
    var re = { grade: /^الصف$/, term: /^الفصلالدراسي/, subj: /^المواد|^الماده/, exam: /^الاختبار/, sec: /^الشعبه/ }[kind];
    return [].slice.call(d.querySelectorAll('select')).filter(function (s) { return re.test(nz(labelOf(s)).replace(/[:：]/g, '')); })[0] || null;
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
  var WANT = function (R, k) { return ({ grade: R.grade, term: 'الفصل الأول', subj: R.subj, exam: 'امتحان نهاية الفصل', sec: R.sec })[k]; };
  // يختار القوائم بالترتيب (قد تُملأ القائمة التالية بعد اختيار السابقة) ثم «عرض»، ويعيد الدورة إن رجعت قائمة إلى خيار آخر
  function openItem(R) {
    var i = 0, pass = 0;
    function next() {
      var d = IFR.contentDocument;
      if (i >= ORDER.length) {
        var bad = ORDER.filter(function (k) { var s = findSel(d, k), o = s && findOpt(s, k, R); return !(s && o && s.value === o.value); });
        if (bad.length) {
          if (pass++ < 3) { i = 0; return sleep(800).then(next); }
          throw new Error('تغيّرت قائمة «' + LBL[bad[0]] + '» في الصفحة قبل العرض.');
        }
        var b = findBtn(d, /^عرض$/); if (!b) throw new Error('لم أجد زر «عرض» في الصفحة. الأزرار الموجودة: ' + btnList(d));
        return step(function () { b.click(); }, 1500).then(function () {
          return (function poll(t0) {
            var r = roster(IFR.contentDocument);
            if (r && r.length) return r;
            if (Date.now() - t0 > 15000) throw new Error('ضُغط «عرض» ولم يظهر جدول الطلاب.');
            return sleep(400).then(function () { return poll(t0); });
          })(Date.now());
        });
      }
      var kind = ORDER[i];
      return (function poll(t0) {
        var s = findSel(IFR.contentDocument, kind), o = s && findOpt(s, kind, R);
        if (o) return Promise.resolve({ s: s, o: o });
        if (Date.now() - t0 > 12000) {
          if (!s) throw new Error('لم أجد قائمة «' + LBL[kind] + '» في الصفحة.');
          throw new Error('لا يوجد «' + WANT(R, kind) + '» في قائمة «' + LBL[kind] + '».');
        }
        return sleep(300).then(function () { return poll(t0); });
      })(Date.now()).then(function (x) {
        i++;
        if (x.s.value === x.o.value) return next();
        return step(function () { x.s.value = x.o.value; fire(x.s); }).then(next);
      });
    }
    return Promise.resolve().then(next);
  }
  // يطابق الغائبين بجدول الصفحة: ما يجب تغييره (دون تغيير)
  function plan(rows, abs) {
    var byId = {}, byName = {};
    rows.forEach(function (s) { if (s.id) byId[s.id] = s; byName[nn(s.name)] = s; });
    var hit = [], miss = [];
    abs.forEach(function (x) { var s = (x.id && byId[idn(x.id)]) || byName[nn(x.name)]; if (s) { if (hit.indexOf(s) < 0) hit.push(s); } else miss.push(x); });
    var exc = hit.filter(function (s) { return s.exc && s.exc.checked; });
    var put = hit.filter(function (s) { return exc.indexOf(s) < 0; });
    var back = rows.filter(function (s) { return s.abs.checked && hit.indexOf(s) < 0; });
    var need = put.filter(function (s) { return !s.abs.checked; }).map(function (s) { return { s: s, r: s.abs }; })
      .concat(back.map(function (s) { return { s: s, r: s.pres }; }));
    return { put: put, exc: exc, back: back, miss: miss, need: need };
  }
  // يضغط كل خيار يلزم تغييره (نقرة حقيقية حتى تسجّل الصفحة التغيير)، ويعيد قراءة الجدول بعد كل نقرة لأن الصفحة قد تُحدَّث
  function applyLive(abs) {
    var first = null, n = 0;
    function loop() {
      var rows = roster(IFR.contentDocument);
      if (!rows || !rows.length) throw new Error('اختفى جدول الطلاب أثناء التعليم.');
      var p = plan(rows, abs); if (!first) first = p;
      if (!p.need.length) return first;
      if (++n > 80) throw new Error('تعذّر ضبط خيارات الطلاب في الصفحة.');
      var r = p.need[0].r;
      return step(function () { r.click(); if (!r.checked) { r.checked = true; fire(r); } }, 250).then(loop);
    }
    return Promise.resolve().then(loop);
  }
  // بعد «حفظ»: إن ظهرت نافذة تأكيد خاصة بالصفحة (نعم/لا) يُضغط «نعم»، ثم «موافق» لرسالة النتيجة إن وُجدت
  function okDialogs(round) {
    var d = IFR.contentDocument;
    var b = [].slice.call(d.querySelectorAll('input[type=button],input[type=submit],button,a,span,div')).filter(function (x) {
      if (x.offsetParent === null) return false;
      var t = nz(x.value || txt(x));
      return (t === 'نعم' || t === 'موافق' || t === 'تاكيد' || t === 'ok' || t === 'OK') && !x.querySelector('input,button,a');
    })[0];
    if (!b || round > 3) return Promise.resolve(d);
    var t = txt(b.closest('table,div') || b);
    if (t) ALERTS.push(t.slice(0, 160));
    return step(function () { b.click(); }, 1500).then(function () { return okDialogs(round + 1); });
  }
  function desc(b) { return b ? (b.id || b.name || b.tagName) + (b.value ? '=' + b.value : '') : '—'; }

  /* ---------- النافذة ---------- */
  var DONE = 'hmExDone|';
  var lget = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var lset = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  var DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  function dLabel(d) { var p = String(d).split('-'); var dt = new Date(+p[0], +p[1] - 1, +p[2]); return DAYS[dt.getDay()] + ' ' + ar(+p[2]) + '/' + ar(+p[1]); }
  function keyOf(x) { return [x.d, x.subj, x.grade, x.sec].join('|'); }
  var DATA = null, busy = false;
  function logout() { return '<div class="mu" style="margin-top:10px">مسجّل في بوابة المعلم — <a href="#" id="hmExOut">خروج</a></div>'; }
  function bindOut() { var o = $('hmExOut'); if (o) o.onclick = function (e) { e.preventDefault(); sset(TOK, null); loginView(); }; }
  window.addEventListener('beforeunload', function (e) { if (busy) { e.preventDefault(); e.returnValue = ''; } });

  function start() {
    if (busy) return;
    if (!sget(TOK)) { loginView(); return; }
    bd.innerHTML = '<div class="mu">جارٍ جلب غياب الامتحانات المرصود في بوابة المعلم…</div>';
    tapi('getExamAbsLog', {}).then(function (d) { DATA = d; listView(); }).catch(function (e) {
      if (!sget(TOK)) return;
      bd.innerHTML = '<div class="er">' + esc(e.message) + '</div><button class="btn g" id="hmExRe">إعادة المحاولة</button>' + logout(); $('hmExRe').onclick = start; bindOut();
    });
  }
  // كل الشعب المرصودة، مجمّعة بالتاريخ: التاريخ ← [{d, subj, grade, sec, n}]
  function byDate() {
    var m = {}, seen = {};
    var add = function (d, subj, grade, sec, n) { var k = [d, subj, grade, sec].join('|'); if (seen[k]) return; seen[k] = 1; (m[d] = m[d] || []).push({ d: d, subj: subj, grade: grade, sec: sec, n: n }); };
    Object.keys(DATA.status || {}).forEach(function (k) { var p = k.split('|'); add(p[0], p[1], p[2], p[3], DATA.status[k]); });
    (DATA.list || []).forEach(function (x) { add(x.d, x.subj, x.grade, x.sec, DATA.list.filter(function (y) { return keyOf(y) === keyOf(x); }).length); });
    Object.keys(m).forEach(function (d) { m[d].sort(function (a, b) { return GRADES.indexOf(a.grade) - GRADES.indexOf(b.grade) || a.sec - b.sec; }); });
    return m;
  }
  function listView() {
    var m = byDate(), dates = Object.keys(m).sort().reverse();
    if (!dates.length) { bd.innerHTML = '<div class="er">لم يُرصد أي غياب امتحانات في بوابة المعلم بعد.</div><button class="btn g" id="hmExRe">تحديث</button>' + logout(); $('hmExRe').onclick = start; bindOut(); return; }
    var cur = sget('hmExDay'); if (dates.indexOf(cur) < 0) cur = dates[0];
    var items = m[cur];
    var h = '<div>يوم الامتحان:</div><select id="hmExD" style="width:100%;padding:7px;border-radius:8px;font:inherit;margin:3px 0 8px">' +
      dates.map(function (d) { return '<option value="' + d + '"' + (d === cur ? ' selected' : '') + '>' + esc(dLabel(d)) + '</option>'; }).join('') + '</select>';
    GRADES.forEach(function (g) {
      var its = items.filter(function (x) { return x.grade === g; }); if (!its.length) return;
      var subs = its.map(function (x) { return x.subj; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      var nAbs = its.reduce(function (t, x) { return t + (+x.n || 0); }, 0);
      var withAbs = its.filter(function (x) { return +x.n; }).map(function (x) { return ar(x.sec) + ' (' + ar(x.n) + ')'; });
      h += '<div class="s"><b>' + esc(g) + '</b> — ' + esc(subs.join('، ')) + '<br><span class="mu">' + ar(its.length) + ' شعبة مرصودة، ' + ar(nAbs) + ' غائب' +
        (withAbs.length ? '<br>غياب في الشعب: ' + withAbs.join('، ') : '') + '</span></div>';
    });
    var total = items.reduce(function (t, x) { return t + (+x.n || 0); }, 0);
    h += '<div class="mu">ينقل السكربت غياب هذا اليوم لكل الصفوف والشعب المرصودة في بوابة المعلم: الغائب «غياب بدون عذر» والباقون «حاضر»، ويحفظ كل شعبة ثم يتحقق منها. الشعب غير المرصودة في بوابة المعلم لا تُلمس.</div>' +
      '<div id="hmExCf"><button class="btn" id="hmExGo">نقل غياب ' + esc(dLabel(cur)) + ' (' + ar(items.length) + ' شعبة، ' + ar(total) + ' غائب)</button></div>' +
      '<button class="btn g" id="hmExRe">تحديث</button>' + logout();
    bd.innerHTML = h; bindOut();
    $('hmExRe').onclick = start;
    $('hmExD').onchange = function () { sset('hmExDay', this.value); listView(); };
    $('hmExGo').onclick = function () {
      // تأكيد داخل النافذة (صفحة الوزارة تستبدل confirm بنافذة خاصة لا تعيد جوابًا)
      $('hmExCf').innerHTML = '<div class="s" style="margin-top:10px">سيُدخل غياب <b>' + ar(items.length) + '</b> شعبة ويحفظها في البوابة التعليمية. متابعة؟' +
        '<button class="btn" id="hmExYes">نعم، ابدأ</button><button class="btn g" id="hmExNo">إلغاء</button></div>';
      $('hmExYes').onclick = function () { run(items.slice()); };
      $('hmExNo').onclick = listView;
    };
  }

  function run(items) {
    busy = true;
    bd.innerHTML = '<div id="hmExProg">جارٍ الإدخال… لا تغلق الصفحة ولا تنتقل منها.</div><div id="hmExLog"></div>';
    var logEl = $('hmExLog'), rep = [], i = 0, ready = null;
    var load = function () { return step(function (f) { f.src = location.href.split('#')[0]; }, 800, true); };
    function nextItem() {
      if (i >= items.length) return finish();
      var it = items[i++], k = keyOf(it);
      var abs = (DATA.list || []).filter(function (x) { return keyOf(x) === k; });
      var L = '<b>' + esc(it.grade) + ' ' + ar(it.sec) + '</b> — ' + esc(it.subj) + ' <span class="mu">(' + (abs.length ? ar(abs.length) + ' غائب' : 'لا غياب') + ')</span> ';
      var line = document.createElement('div'); line.className = 's'; line.innerHTML = L + '<span class="mu st">جارٍ فتح الكشف…</span>';
      $('hmExProg').textContent = 'جارٍ الإدخال (' + ar(i) + ' من ' + ar(items.length) + ')… لا تغلق الصفحة ولا تنتقل منها.';
      logEl.appendChild(line); line.scrollIntoView({ block: 'nearest' });
      var stt = function (t) { var e = line.querySelector('.st'); if (e) e.textContent = t; }, res = null, saveB = '';
      Promise.resolve(ready || (ready = load()))
        .then(function () { return openItem(it); })
        .then(function () { stt('جارٍ تعليم الغائبين…'); return applyLive(abs); })
        .then(function (p) {
          res = p;
          var b = findBtn(IFR.contentDocument, /^حفظ$/); if (!b) throw new Error('لم أجد زر «حفظ» في الصفحة. الأزرار الموجودة: ' + btnList(IFR.contentDocument));
          if (b.disabled) throw new Error('زر «حفظ» مقفل في الصفحة.');
          saveB = desc(b); stt('جارٍ الحفظ…'); ALERTS = [];
          return step(function () { b.click(); }, 2000).then(function () { return okDialogs(0); });
        })
        .then(function () {
          stt('جارٍ التحقق…');
          var msgs = ALERTS.join(' | ');
          return openItem(it).then(function (rows) {
            var chk = plan(rows, abs);
            if (chk.need.length) throw new Error('لم يُحفظ ' + ar(chk.need.length) + ' طالب كما يجب (' + chk.need.map(function (x) { return x.s.name; }).join('، ') + '). زر الحفظ: ' + saveB + (msgs ? '. رسالة الصفحة: ' + msgs : '. لا رسالة من الصفحة.'));
          });
        })
        .then(function () {
          lset(DONE + k, String(Date.now()));
          var note = '';
          if (res.miss.length) note += '<div class="er">لم أجدهم في الجدول (أدخلهم يدويًا): ' + res.miss.map(function (x) { return esc(x.name); }).join('، ') + '</div>';
          if (res.exc.length) note += '<div class="mu">مُعلَّمون «غياب بعذر» ولم يُغيَّروا: ' + res.exc.map(function (s) { return esc(s.name); }).join('، ') + '</div>';
          if (res.back.length) note += '<div class="mu">أُعيدوا «حاضر»: ' + res.back.map(function (s) { return esc(s.name); }).join('، ') + '</div>';
          line.innerHTML = L + '<span class="ok">✔ حُفظت</span>' + note;
          rep.push(!res.miss.length);
        })
        .catch(function (e) {
          line.innerHTML = L + '<span class="er">✖ ' + esc(e.message) + '</span>';
          rep.push(false); ready = null;                     // تُحمَّل الصفحة من جديد للشعبة التالية
          if (!sget(TOK)) i = items.length;
        })
        .then(nextItem);
    }
    function finish() {
      busy = false;
      var ok = rep.filter(Boolean).length;
      $('hmExProg').innerHTML = '<b>' + (ok === rep.length ? '<span class="ok">تم الانتهاء</span>' : '<span class="er">انتهى مع ملاحظات</span>') + '</b>: ' + ar(ok) + ' من ' + ar(rep.length) + ' شعبة دون ملاحظات.';
      var b = document.createElement('button'); b.className = 'btn g'; b.textContent = 'رجوع'; b.onclick = listView; bd.appendChild(b);
    }
    nextItem();
  }

  // لا تُفتح النافذة تلقائيًا: تظهر الأيقونة 🚫 فقط، وتُفتح النافذة بالضغط عليها
})();
