/* بوابة المعلم ← البوابة التعليمية: نقل الدرجات المرصودة في بوابة المعلم إلى صفحة «إدخال الدرجات» (MarksDataEntry.aspx)
   يُحمَّل تلقائيًا بإضافة Tampermonkey (moe-marks.user.js) أو بزر الإشارة المرجعية في moe-marks.html.
   يعمل في متصفح الشخص المخوّل وبحسابه هو، ولا يحفظ ولا يرسل كلمة مرور البوابة التعليمية.
   صفحة الوزارة ليست تحت سيطرتنا: القوائم تُعرف بعناوينها (الصف، الفصل الدراسي، الاختبار، المواد، الشعبة)
   وبمحتواها، وكل طالب يُعرف برقمه المدرسي في «اسم الطالب: الاسم - الرقم». إن غيّرت الوزارة صفحتها فهنا يقع الخلل. */
(function () {
  'use strict';
  if (window.top !== window.self) return;                       // لا يعمل داخل الإطار المخفي الذي يفتحه هو نفسه
  if (window.__hmMarks) { window.__hmMarks.show(); return; }
  var CFG = window.HM_MOE_CFG || {};
  var API = CFG.api || 'https://script.google.com/macros/s/AKfycbz40K2J9UpT7Qc6E3Nfhywqs3LdnX9wAHUZ64fo-kbF1Rp9seJIJ-2TUpUJbjLZo1-duw/exec';
  var TOK = 'hmMkTok' + (CFG.api ? '_' + CFG.api.replace(/\W/g, '').slice(-12) : '');
  var PEND = 'hmMkPending';
  var GRADES = (CFG.grades && CFG.grades.length) ? CFG.grades : ['السابع', 'الثامن', 'التاسع', 'العاشر'];
  var TERMS = { '1': 'الفصل الأول', '2': 'الفصل الثاني' };
  var EXAMS = { cont: 'التقويم المستمر', final: 'امتحان نهاية الفصل الدراسي' };
  var SUBJECTS = ['التربية الإسلامية', 'اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'العلوم', 'الأحياء', 'الفيزياء', 'الكيمياء',
    'الدراسات الاجتماعية', 'الرياضة المدرسية', 'الفنون التشكيلية', 'المهارات الموسيقية', 'تقنية المعلومات', 'المهارات الحياتية'];
  // أسماء المواد في البوابة التعليمية حين تختلف عن بوابة المعلم
  var ALIAS = { 'الرياضة المدرسية': ['التربية البدنية والصحية', 'التربية البدنية', 'الرياضة'], 'الفنون التشكيلية': ['الفنون البصرية'],
    'المهارات الموسيقية': ['الفنون الموسيقية', 'الموسيقى'], 'تقنية المعلومات': ['الحاسوب'], 'المهارات الحياتية': ['المهارات الحياتيه'] };
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var ar = function (n) { return String(n).replace(/\d/g, function (d) { return AR[d]; }); };
  var en = function (s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return AR.indexOf(d); }); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  var sget = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  var sset = function (k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var txt = function (el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; };
  // توحيد الكتابة للمقارنة: دون تشكيل، والهمزات ألف، وى ي، وة ه، ودون مسافات
  function nz(s) {
    return en(s).replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/\s+/g, '').trim();
  }

  /* ---------- الواجهة ---------- */
  var css = '#hmMk{position:fixed;z-index:2147483000;top:12px;left:12px;width:440px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;' +
    'background:#fff;border:2px solid #7a1c22;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.25);font:15px/1.6 Tahoma,Arial,sans-serif;color:#222;direction:rtl;text-align:right}' +
    '#hmMk .hd{background:#7a1c22;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:bold}' +
    '#hmMk .hd button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer}' +
    '#hmMk .bd{padding:14px}#hmMk input[type=text],#hmMk input[type=password],#hmMk select{width:100%;box-sizing:border-box;padding:7px 10px;border:1px solid #bbb;border-radius:8px;margin:3px 0 9px;font:inherit;background:#fff}' +
    '#hmMk select{-moz-appearance:menulist;-webkit-appearance:menulist;appearance:auto;cursor:pointer;height:auto}#hmMk select:disabled{background:#f1f1f1;color:#888;cursor:default}' +
    '#hmMk .btn{display:block;width:100%;padding:10px;border:0;border-radius:10px;background:#7a1c22;color:#fff;font:bold 16px Tahoma,Arial;cursor:pointer;margin-top:10px}' +
    '#hmMk .btn[disabled]{opacity:.5;cursor:default}#hmMk .btn.g{background:#eee;color:#333}#hmMk .btn.b{background:#1a5fae}' +
    '#hmMk .s{border:1px solid #e5d9c3;border-radius:10px;padding:7px 10px;margin:6px 0;background:#fbf7ef}' +
    '#hmMk .ok{color:#1d7a3a}#hmMk .er{color:#b3261e}#hmMk .mu{color:#777;font-size:13px}#hmMk .two{display:flex;gap:10px}#hmMk .two>div{flex:1}' +
    '#hmMk ul{margin:4px 0 0;padding-right:18px}#hmMk label.c{display:flex;gap:8px;align-items:flex-start;margin:5px 0;font-size:14px;cursor:pointer}#hmMk label.c input{margin-top:5px}' +
    '#hmMkFab{position:fixed;z-index:2147482999;bottom:16px;left:16px;width:42px;height:42px;padding:0;background:#7a1c22;color:#fff;border:0;border-radius:50%;' +
    'font:20px/42px Tahoma,Arial,sans-serif;text-align:center;box-shadow:0 4px 12px rgba(122,28,34,.4);cursor:pointer}#hmMkFab:hover{transform:scale(1.1)}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var fab = document.createElement('button'); fab.id = 'hmMkFab'; fab.type = 'button'; fab.textContent = '📝'; fab.title = 'رصد الدرجات من بوابة المعلم';
  document.body.appendChild(fab);
  var box = document.createElement('div'); box.id = 'hmMk'; box.style.display = 'none';
  box.innerHTML = '<div class="hd"><span>رصد الدرجات: بوابة المعلم ← البوابة التعليمية</span><button type="button" title="إغلاق">×</button></div><div class="bd" id="hmMkBd"></div>';
  document.body.appendChild(box);
  var bd = $('hmMkBd'), busy = false;
  box.querySelector('.hd button').onclick = function () { if (busy && !confirm('النقل جارٍ. هل تريد إغلاق النافذة؟')) return; box.style.display = 'none'; fab.style.display = ''; };
  function open() { box.style.display = ''; fab.style.display = 'none'; if (!busy) start(); }
  fab.onclick = open;
  window.__hmMarks = { show: open };

  /* ---------- الاتصال ببوابة المعلم ---------- */
  // انقطاع الشبكة أو رد غير مفهوم (مثل لحظة نشر نسخة جديدة من الخادم): إعادة المحاولة مرتين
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
  // تشغيل الطلبات بحد أقصى n في الوقت نفسه
  function limit(jobs, n, fn) {
    var out = new Array(jobs.length), i = 0;
    function next() { if (i >= jobs.length) return Promise.resolve(); var k = i++; return fn(jobs[k]).then(function (r) { out[k] = r; return next(); }); }
    var w = []; for (var c = 0; c < Math.min(n, jobs.length); c++) w.push(next());
    return Promise.all(w).then(function () { return out; });
  }
  function tapi(action) {
    var args = [sget(TOK)].concat([].slice.call(arguments, 1));
    return api(action, args).catch(function (e) {
      if (/انتهت الجلسة|سجّل الدخول/.test(e.message)) { sset(TOK, null); busy = false; loginView(e.message); }
      throw e;
    });
  }
  function loginView(msg) {
    bd.innerHTML = '<div>سجّل الدخول بحسابك في <b>بوابة المعلم</b> (وليس البوابة التعليمية):</div>' +
      (msg ? '<div class="er">' + esc(msg) + '</div>' : '') +
      '<input type="text" id="hmMkCiv" placeholder="الرقم المدني" inputmode="numeric"><input type="password" id="hmMkPw" placeholder="كلمة المرور">' +
      '<button class="btn" id="hmMkLg">دخول</button><div class="mu">يلزم أن تكون لديك صلاحية «نقل الدرجات». يبقى الدخول في هذه النافذة فقط حتى إغلاق المتصفح.</div>';
    $('hmMkLg').onclick = function () {
      var b = $('hmMkLg'); b.disabled = true; b.textContent = 'جارٍ الدخول…';
      api('login', [$('hmMkCiv').value.trim(), $('hmMkPw').value, false]).then(function (r) {
        return api('moeMarksLogin', [r.token]).then(function () { sset(TOK, r.token); sset('hmMkName', r.name); start(); });
      }).catch(function (e) { loginView(e.message); });
    };
    $('hmMkPw').onkeydown = function (e) { if (e.key === 'Enter') $('hmMkLg').click(); };
  }

  /* ---------- قراءة صفحة الوزارة ---------- */
  // عنوان القائمة: <label for> أو أقرب نص قبلها في الصف نفسه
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
      var prev = el.previousSibling; if (prev && prev.nodeType === 3 && prev.textContent.trim()) return prev.textContent.trim();
      el = el.parentElement;
    }
    return '';
  }
  function optsText(sel) { var a = []; for (var i = 0; i < sel.options.length; i++) a.push(sel.options[i].text); return nz(a.join('|')); }
  // القوائم الخمس في الصفحة: grade, term, exam, subj, sec
  function sels(d) {
    var all = [].slice.call(d.querySelectorAll('select')).filter(function (s) { return !s.closest('#hmMk'); });
    var out = {}, used = [];
    // معرّفات صفحة الوزارة المعروفة أولًا، ثم العناوين والمحتوى احتياطًا إن تغيّرت
    var IDS = { grade: 'SchoolFilterCtrl1_ddlGrades', term: 'ddlTerm', exam: 'ddlExam', subj: 'ddlSubject', sec: 'ddlClass' };
    Object.keys(IDS).forEach(function (k) { var e = d.getElementById(IDS[k]); if (e && e.tagName === 'SELECT') { out[k] = e; used.push(e); } });
    var rules = [
      ['exam', /الاختبار|نوعالاختبار/, function (o) { return o.indexOf('التقويمالمستمر') > -1; }],
      ['term', /الفصلالدراسي/, function (o) { return o.indexOf('الفصلالاول') > -1 && o.indexOf('التقويم') < 0; }],
      ['grade', /^الصف/, function (o) { return /السابع|الثامن|التاسع|العاشر/.test(o); }],
      ['subj', /المواد|الماده/, function (o) { return /الرياضيات|اللغهالعربيه|التربيهالاسلاميه/.test(o); }],
      ['sec', /الشعبه/, null]
    ];
    rules.forEach(function (r) {
      if (out[r[0]]) return;
      var byLbl = all.filter(function (s) { return used.indexOf(s) < 0 && r[1].test(nz(labelOf(s)).replace(/[:：]/g, '')); });
      var s = byLbl[0];
      if (!s && r[2]) s = all.filter(function (x) { return used.indexOf(x) < 0 && r[2](optsText(x)); })[0];
      if (s) { out[r[0]] = s; used.push(s); }
    });
    return out;
  }
  function selText(s) { var o = s && s.options[s.selectedIndex]; return o ? o.text.trim() : ''; }
  // الخيار المطابق في كل قائمة
  var MATCH = {
    grade: function (t, g) { return nz(t).indexOf(nz(g)) > -1; },
    term: function (t, v) { t = nz(t); return t.indexOf(v === '1' ? 'الاول' : 'الثاني') > -1 && t.indexOf('منتصف') < 0; },
    exam: function (t, v) { t = nz(t); return v === 'cont' ? t.indexOf('التقويمالمستمر') > -1 : (t.indexOf('نهايه') > -1 && t.indexOf('منتصف') < 0); },
    subj: function (t, v) {
      var a = nz(t).replace(/^ال/, ''), names = [v].concat(ALIAS[v] || []);
      return !!a && names.some(function (n) { var b = nz(n).replace(/^ال/, ''); return a === b || a.indexOf(b) > -1 || b.indexOf(a) > -1; });
    },
    sec: function (t, v) { var m = en(t).match(/(\d+)\s*$/); return !!m && Number(m[1]) === Number(v); }
  };
  function findOpt(sel, kind, v) {
    for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value !== '' && sel.options[i].value !== '0' && sel.options[i].value !== '-1' && MATCH[kind](sel.options[i].text, v)) return sel.options[i];
    for (var j = 0; j < sel.options.length; j++) if (MATCH[kind](sel.options[j].text, v)) return sel.options[j];
    return null;
  }
  // الاختيار الحالي في الصفحة بلغة بوابة المعلم (للتعبئة اليدوية والتحقق)
  function current(d) {
    var S = sels(d), c = {};
    var gt = selText(S.grade); GRADES.forEach(function (g) { if (MATCH.grade(gt, g)) c.grade = g; });
    ['1', '2'].forEach(function (v) { if (S.term && MATCH.term(selText(S.term), v)) c.term = v; });
    ['cont', 'final'].forEach(function (v) { if (S.exam && MATCH.exam(selText(S.exam), v)) c.exam = v; });
    var stx = selText(S.subj); SUBJECTS.forEach(function (s) { if (!c.subj && stx && MATCH.subj(stx, s)) c.subj = s; });
    var m = en(selText(S.sec)).match(/(\d+)\s*$/); if (m) c.section = String(Number(m[1]));
    c.S = S;
    return c;
  }
  function bodyText(d) { return txt(d.body); }
  // بطاقات الطلاب: «اسم الطالب: الاسم - الرقم» ومعها خانة الدرجة و«الدرجة العظمى»
  function blocks(d) {
    var out = [], seen = [];
    var w = d.createTreeWalker(d.body, 4, null), n;
    while ((n = w.nextNode())) {
      if (!/اسم\s*الطالب/.test(n.textContent)) continue;
      var el = n.parentElement;
      // أصغر عنصر يحوي الاسم والرقم
      var k = 0; while (el && k < 4 && !/اسم\s*الطالب\s*[:：]?\s*.+[-–]\s*[\d٠-٩]{3,}/.test(txt(el))) { el = el.parentElement; k++; }
      if (!el || el.closest('#hmMk') || el.querySelector('select') || seen.indexOf(el) > -1) continue;
      var m = /اسم\s*الطالب\s*[:：]?\s*(.+?)\s*[-–]\s*([\d٠-٩]{3,})/.exec(txt(el));
      if (!m) continue;
      // أقرب عنصر أعلى يحوي خانة درجة واحدة فقط وطالبًا واحدًا
      var b = el, inp = null;
      for (var j = 0; j < 8 && b; j++) {
        var ins = [].slice.call(b.querySelectorAll('input')).filter(function (x) { return /^(text|number|tel|)$/.test(x.type || 'text') && x.type !== 'hidden'; });
        var names = (txt(b).match(/اسم\s*الطالب/g) || []).length;
        if (names > 1) break;
        if (ins.length === 1) { inp = ins[0]; break; }
        b = b.parentElement;
      }
      seen.push(el);
      var mx = b ? /الدرجه\s*العظمي\s*[:：]?\s*(\d+)/.exec(en(txt(b)).replace(/ى/g, 'ي').replace(/ة/g, 'ه')) : null;
      out.push({ name: m[1].trim(), id: en(m[2]), input: inp, max: mx ? Number(mx[1]) : null, box: b,
                 barred: !!(b && /محروم/.test(txt(b))) || !!(inp && (inp.disabled || inp.readOnly)) });
    }
    return out;
  }
  function setVal(inp, v) {
    var W = inp.ownerDocument.defaultView;
    inp.focus && inp.focus();
    var proto = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value');
    if (proto && proto.set) proto.set.call(inp, v); else inp.value = v;
    ['input', 'change', 'keyup', 'blur'].forEach(function (t) { try { inp.dispatchEvent(new W.Event(t, { bubbles: true })); } catch (e) {} });
  }
  function btn(d, id, re) { var b = d.getElementById(id); return b || findBtn(d, re); }
  function findBtn(d, re) {
    var c = [].slice.call(d.querySelectorAll('input[type=submit],input[type=button],button,a')).filter(function (b) { return !b.closest('#hmMk') && b.id !== 'hmMkFab'; });
    for (var i = 0; i < c.length; i++) { var t = nz(c[i].value || c[i].title || c[i].alt || txt(c[i])); if (re.test(t)) return c[i]; }
    return null;
  }
  var NOWIN = 'لا يوجد فترة سماحية';
  var SAVED_RE = /تم\s*(ال)?حفظ|تمت?\s*عملية\s*الحفظ|تم\s*(ال)?ادخال|تم\s*(ال)?إدخال|بنجاح/;

  /* ---------- مطابقة الدرجات بالطلاب وتعبئتها ---------- */
  // يعيد { filled, same, miss:[أسماء ليس لها درجة في بوابة المعلم], extra:[في بوابة المعلم وليسوا في الصفحة], barred:[] }
  function fill(d, data, check) {
    if (!data || !Array.isArray(data.students)) throw new Error('لم تصل درجات هذه الشعبة من بوابة المعلم. أعد المحاولة.');
    var B = blocks(d);
    if (!B.length) throw new Error(bodyText(d).indexOf(NOWIN) > -1 ? 'البوابة التعليمية: «لا يمكن إدخال درجات حيث أنه لا يوجد فترة سماحية».' : 'لم تظهر بطاقات الطلاب في صفحة الوزارة (اضغط «عرض» أولًا).');
    var byId = {}; data.students.forEach(function (s) { byId[String(s.id).replace(/^0+/, '')] = s; });
    var r = { filled: 0, same: 0, miss: [], extra: [], barred: [], wrong: [], total: B.length }, hit = {};
    var maxes = B.map(function (b) { return b.max; }).filter(function (x) { return x; });
    if (maxes.length && maxes[0] !== data.max) throw new Error('الدرجة العظمى في صفحة الوزارة ' + ar(maxes[0]) + ' وفي بوابة المعلم ' + ar(data.max) + '؛ تأكد من اختيار الاختبار الصحيح.');
    B.forEach(function (b) {
      var s = byId[b.id.replace(/^0+/, '')];
      if (s) hit[s.id] = 1;
      if (!s || s.mark === null || s.mark === undefined) { r.miss.push(b.name); return; }
      if (!b.input || b.barred) { r.barred.push(b.name); return; }
      var v = String(s.mark);
      if (check) { if (en(b.input.value).trim() !== v) r.wrong.push(b.name); return; }
      if (en(b.input.value).trim() === v) { r.same++; return; }
      setVal(b.input, v); r.filled++;
    });
    data.students.forEach(function (s) { if (!hit[s.id]) r.extra.push(s.name); });
    return r;
  }

  /* ---------- البداية ---------- */
  function start() {
    if (!sget(TOK)) { loginView(''); return; }
    var pend = null; try { pend = JSON.parse(sget(PEND) || 'null'); } catch (e) {}
    if (pend) { checkPending(pend); return; }
    var c = current(document), def = c.term || defTerm();
    var F = flt();
    var gsel = GRADES.map(function (g) { return '<option' + (g === c.grade ? ' selected' : '') + '>' + g + '</option>'; }).join('');
    var opt = function (v, t, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; };
    bd.innerHTML = '<div class="mu">المستخدم: ' + esc(sget('hmMkName') || '') + ' — <a href="#" id="hmMkOut">خروج</a></div>' +
      '<div class="mu" style="margin-top:6px">' + TERMS[def] + ' — <a href="#" id="hmMkTerm">' + (def === '1' ? 'التبديل إلى الفصل الثاني' : 'التبديل إلى الفصل الأول') + '</a></div>' +
      '<div class="two" style="margin-top:8px"><div>الصف<select id="hmMkFG">' + opt('', 'الكل', F.g) + GRADES.map(function (g) { return opt(g, g, F.g); }).join('') + '</select></div>' +
      '<div>الشعبة<select id="hmMkFS"></select></div></div>' +
      '<div class="two"><div>المادة<select id="hmMkFJ">' + opt('', 'الكل', F.j) + SUBJECTS.map(function (x) { return opt(x, x, F.j); }).join('') + '</select></div>' +
      '<div>الاختبار<select id="hmMkFE">' + opt('', 'الكل', F.e) + opt('cont', 'التقويم المستمر', F.e) + opt('final', 'امتحان نهاية الفصل', F.e) + '</select></div></div>' +
      '<button class="btn g" id="hmMkFetch">جلب الدرجات المرصودة</button>' +
      '<div id="hmMkSum" class="s" style="margin-top:8px;display:none"></div>' +
      '<button class="btn" id="hmMkAllGo" disabled style="display:none">نقل الدرجات المحددة وحفظها</button>' +
      '<details style="margin-top:12px"><summary class="mu" style="cursor:pointer">خيارات أخرى (اختيار شعب بعينها، أو تعبئة الصفحة الظاهرة)</summary>' +
      '<div class="two" style="margin-top:8px"><div>الفصل الدراسي<select id="hmMkT"><option value="1"' + (def === '1' ? ' selected' : '') + '>الفصل الأول</option><option value="2"' + (def === '2' ? ' selected' : '') + '>الفصل الثاني</option></select></div>' +
      '<div>الاختبار<select id="hmMkE"><option value="cont"' + (c.exam !== 'final' ? ' selected' : '') + '>التقويم المستمر</option><option value="final"' + (c.exam === 'final' ? ' selected' : '') + '>امتحان نهاية الفصل</option></select></div></div>' +
      '<div>الصف<select id="hmMkG">' + gsel + '</select></div>' +
      '<button class="btn g" id="hmMkGo">عرض الشعب والمواد</button>' +
      '<div class="s" style="margin-top:14px"><b>تعبئة الصفحة الظاهرة فقط</b><div class="mu">اختر في صفحة الوزارة الصف والفصل والاختبار والمادة والشعبة واضغط «عرض»، ثم اضغط هنا. تُملأ الدرجات في الصفحة لتراجعها، ثم تضغط أنت «حفظ».</div>' +
      '<button class="btn b" id="hmMkFill">تعبئة الصفحة الظاهرة</button></div></details>';
    // الشعبة تتبع الصف: «الكل» فقط عند اختيار كل الصفوف
    var secs = function () {
      var g = $('hmMkFG').value, n = g ? (SECS[g] || 15) : 0, cur = flt().s, h = opt('', 'الكل', cur);
      for (var i = 1; i <= n; i++) h += opt(String(i), ar(i), cur);
      $('hmMkFS').innerHTML = h; $('hmMkFS').disabled = !g;
    };
    var keep = function () { sset(FLT, JSON.stringify({ g: $('hmMkFG').value, s: $('hmMkFS').value, j: $('hmMkFJ').value, e: $('hmMkFE').value })); };
    secs();
    $('hmMkFG').onchange = function () { $('hmMkFS').value = ''; keep(); secs(); keep(); hideSum(); };
    ['hmMkFS', 'hmMkFJ', 'hmMkFE'].forEach(function (id) { $(id).onchange = function () { keep(); hideSum(); }; });
    $('hmMkFetch').onclick = function () { keep(); pending(def, flt()); };
    $('hmMkOut').onclick = function (e) { e.preventDefault(); sset(TOK, null); loginView(''); };
    $('hmMkTerm').onclick = function (e) { e.preventDefault(); sset('hmMkTermSel', def === '1' ? '2' : '1'); start(); };
    $('hmMkGo').onclick = function () { list($('hmMkT').value, $('hmMkE').value, $('hmMkG').value); };
    $('hmMkFill').onclick = fillHere;
  }
  function hideSum() { pending.seq = (pending.seq || 0) + 1; var a = $('hmMkSum'), b = $('hmMkAllGo'); if (a) a.style.display = 'none'; if (b) { b.style.display = 'none'; b.disabled = true; } }
  // اختيارات الجلب (الصف، الشعبة، المادة، الاختبار)؛ القيمة الفارغة = الكل
  var FLT = 'hmMkFlt';
  var SECS = CFG.sections || { 'السابع': 8, 'الثامن': 8, 'التاسع': 6, 'العاشر': 15 };
  function flt() { var f = null; try { f = JSON.parse(sget(FLT) || 'null'); } catch (e) {} f = f || {}; return { g: f.g || '', s: f.s || '', j: f.j || '', e: f.e || '' }; }
  function defTerm() { var t = sget('hmMkTermSel'); if (t === '1' || t === '2') return t; var m = new Date().getMonth(); return (m >= 7 || m === 0) ? '1' : '2'; }
  // كل ما حُفظ في بوابة المعلم ولم يُنقل بعد، لكل الصفوف والاختبارين في الفصل
  function pending(term, F) {
    F = F || { g: '', s: '', j: '', e: '' };
    var jobs = [];
    $('hmMkSum').style.display = ''; $('hmMkSum').innerHTML = '<span class="mu">جارٍ جلب الدرجات المرصودة من بوابة المعلم…</span>';
    $('hmMkAllGo').style.display = ''; $('hmMkAllGo').disabled = true;
    GRADES.filter(function (g) { return !F.g || g === F.g; }).forEach(function (g) { ['cont', 'final'].filter(function (e) { return !F.e || e === F.e; }).forEach(function (e) { jobs.push({ g: g, e: e }); }); });
    var seq = (pending.seq = (pending.seq || 0) + 1);
    limit(jobs, 3, function (j) {
      // أحيانًا يصل رد غير القائمة (مثل رسالة «الخادم يعمل» حين يتحوّل الطلب إلى GET)، فيُعاد الطلب
      var get = function (n) {
        return tapi('moeMarks', term, j.e, j.g).then(function (L) {
          if (L == null) L = [];
          if (!Array.isArray(L)) { if (n > 0) return sleep(1200).then(function () { return get(n - 1); }); throw new Error('رد غير متوقع من بوابة المعلم (' + j.g + '). اضغط «إعادة المحاولة».'); }
          return L.map(function (x) { x.exam = j.e; x.term = term; return x; });
        });
      };
      return get(3);
    }).then(function (lists) {
      if (seq !== pending.seq || !$('hmMkSum')) return;
      var all = [].concat.apply([], lists).filter(function (x) { return (!F.s || String(Number(x.section)) === F.s) && (!F.j || x.subj === F.j); }), todo = all.filter(function (x) { return x.saved && !x.moved; });
      var moved = all.filter(function (x) { return x.moved; }).length, notYet = all.filter(function (x) { return !x.saved; }).length;
      var by = {}; todo.forEach(function (x) { var k = x.grade + ' ' + ar(x.section) + ' — ' + x.subj + ' — ' + EXAMS[x.exam]; by[k] = (by[k] || 0) + 1; });
      var what = [F.g ? 'الصف ' + F.g : 'كل الصفوف', F.s ? 'الشعبة ' + ar(F.s) : '', F.j || '', F.e ? EXAMS[F.e] : 'الاختباران'].filter(Boolean).join(' — ');
      $('hmMkSum').innerHTML = todo.length
        ? '<div class="mu">' + esc(what) + '</div><b>جاهزة للنقل: ' + ar(todo.length) + ' (شعبة ومادة)</b><ul style="max-height:220px;overflow:auto"><li>' + Object.keys(by).map(function (k) { return esc(k); }).join('</li><li>') + '</li></ul>' +
          '<div class="mu">نُقلت سابقًا: ' + ar(moved) + ' — لم يرصدها المعلمون بعد: ' + ar(notYet) + '</div>'
        : '<div class="mu">' + esc(what) + '</div><b>لا توجد درجات جديدة للنقل.</b><div class="mu">نُقلت سابقًا: ' + ar(moved) + ' — لم يرصدها المعلمون بعد: ' + ar(notYet) + '</div>';
      var b = $('hmMkAllGo'); b.disabled = !todo.length;
      b.onclick = function () {
        if (!confirm('سيُدخَل ' + ar(todo.length) + ' كشفًا ويُحفظ في البوابة التعليمية واحدًا بعد الآخر. لا تغلق الصفحة حتى ينتهي. هل تبدأ؟')) return;
        run(term, null, todo);
      };
    }).catch(function (e) { if (seq === pending.seq && $('hmMkSum') && sget(TOK)) { $('hmMkSum').innerHTML = '<span class="er">' + esc(e.message) + '</span> <a href="#" id="hmMkRetry">إعادة المحاولة</a>'; $('hmMkRetry').onclick = function (ev) { ev.preventDefault(); $('hmMkSum').innerHTML = '<span class="mu">جارٍ التحميل…</span>'; pending(term, F); }; } });
  }

  /* ---------- تعبئة الصفحة الظاهرة (يدوي) ---------- */
  function fillHere() {
    var c = current(document), miss = [];
    if (!c.grade) miss.push('الصف'); if (!c.term) miss.push('الفصل الدراسي'); if (!c.exam) miss.push('الاختبار (التقويم المستمر أو امتحان نهاية الفصل)');
    if (!c.subj) miss.push('المادة'); if (!c.section) miss.push('الشعبة');
    if (miss.length) { alert('لم أتعرّف في صفحة الوزارة على: ' + miss.join('، ') + '.\nاختره ثم اضغط «عرض» وأعد المحاولة.'); return; }
    var b = $('hmMkFill'); b.disabled = true; b.textContent = 'جارٍ إحضار الدرجات…';
    tapi('moeMarksGet', c.term, c.exam, c.grade, c.section, c.subj).then(function (data) {
      var r = fill(document, data, false);
      var tot = /عدد\s*الطلبة\s*[:：]?\s*([\d٠-٩]+)/.exec(bodyText(document));
      if (tot && Number(en(tot[1])) > r.total) r.paged = Number(en(tot[1]));
      var key = { term: c.term, exam: c.exam, grade: c.grade, section: c.section, subj: c.subj, t: Date.now() };
      sset(PEND, JSON.stringify(key));
      bd.innerHTML = '<div><b>' + esc(c.subj) + ' — ' + esc(c.grade) + ' / ' + ar(c.section) + '</b> <span class="mu">' + EXAMS[c.exam] + '، ' + TERMS[c.term] + '</span></div>' +
        report(r) + '<div class="s">راجع الدرجات في الصفحة ثم اضغط <b>«حفظ»</b> في صفحة الوزارة. بعد ظهور رسالة الحفظ افتح هذه النافذة لتُعلَّم الشعبة «منقولة» في بوابة المعلم.</div>' +
        '<button class="btn g" id="hmMkBk">رجوع</button>';
      $('hmMkBk').onclick = function () { sset(PEND, null); start(); };
    }).catch(function (e) { b.disabled = false; b.textContent = 'تعبئة الصفحة الظاهرة'; if (sget(TOK)) alert(e.message); });
  }
  // بعد ضغط «حفظ» يدويًا تُحمَّل الصفحة من جديد: نتحقق أن الدرجات المحفوظة مطابقة ثم نعلّمها منقولة
  function checkPending(p) {
    var c = current(document), same = c.grade === p.grade && c.term === p.term && c.exam === p.exam && c.subj === p.subj && c.section === p.section;
    var label = esc(p.subj) + ' — ' + esc(p.grade) + ' / ' + ar(p.section);
    bd.innerHTML = '<div>جارٍ التحقق من حفظ درجات <b>' + label + '</b>…</div>';
    if (!same || !blocks(document).length) {
      bd.innerHTML = '<div class="s">عُبّئت درجات <b>' + label + '</b> ولم أتأكد من حفظها (الصفحة الظاهرة الآن لشعبة أو مادة أخرى).</div>' +
        '<button class="btn g" id="hmMkBk">رجوع</button>';
      $('hmMkBk').onclick = function () { sset(PEND, null); start(); };
      return;
    }
    tapi('moeMarksGet', p.term, p.exam, p.grade, p.section, p.subj).then(function (data) {
      var r = fill(document, data, true);
      if (r.wrong.length) {
        bd.innerHTML = '<div class="er">درجات ' + ar(r.wrong.length) + ' طالب في الصفحة تختلف عن بوابة المعلم (ربما لم تُحفظ بعد):<ul><li>' + r.wrong.map(esc).join('</li><li>') + '</li></ul></div>' +
          '<button class="btn" id="hmMkRe">إعادة التعبئة</button><button class="btn g" id="hmMkBk">رجوع</button>';
        $('hmMkRe').onclick = function () { sset(PEND, null); fillHere(); };
        $('hmMkBk').onclick = function () { sset(PEND, null); start(); };
        return;
      }
      return tapi('moeMarkMoved', p.term, p.exam, p.grade, p.section, p.subj).then(function () {
        sset(PEND, null);
        bd.innerHTML = '<div class="ok">✔ درجات ' + label + ' مطابقة في البوابة التعليمية، وعُلّمت «منقولة» في بوابة المعلم.</div>' + report(r, true) + '<button class="btn g" id="hmMkBk">رجوع</button>';
        $('hmMkBk').onclick = start;
      });
    }).catch(function (e) { if (sget(TOK)) { bd.innerHTML = '<div class="er">' + esc(e.message) + '</div><button class="btn g" id="hmMkBk">رجوع</button>'; $('hmMkBk').onclick = function () { sset(PEND, null); start(); }; } });
  }
  function report(r, quiet) {
    var h = r.paged ? '<div class="er">في الشعبة ' + ar(r.paged) + ' طالبًا والظاهر ' + ar(r.total) + ' فقط: اختر «عرض ٥٠ صف» في الصفحة ثم أعد التعبئة.</div>' : '';
    h += quiet ? '' : '<div class="s">عُبّئت درجات ' + ar(r.filled) + ' طالب' + (r.same ? '، و' + ar(r.same) + ' كانت مطابقة' : '') + ' (من ' + ar(r.total) + ' في الصفحة).</div>';
    if (r.miss.length) h += '<div class="er">ليست لهم درجة في بوابة المعلم (تُركت خاناتهم كما هي):<ul><li>' + r.miss.map(esc).join('</li><li>') + '</li></ul></div>';
    if (r.barred.length) h += '<div class="mu">محرومون أو خاناتهم مقفلة:<ul><li>' + r.barred.map(esc).join('</li><li>') + '</li></ul></div>';
    if (r.extra.length) h += '<div class="er">في بوابة المعلم وليسوا في صفحة الوزارة:<ul><li>' + r.extra.map(esc).join('</li><li>') + '</li></ul></div>';
    return h;
  }

  /* ---------- النقل دفعة واحدة ---------- */
  var ITEMS = [];
  function list(term, exam, grade) {
    bd.innerHTML = '<div>جارٍ إحضار الشعب من بوابة المعلم…</div>';
    tapi('moeMarks', term, exam, grade).then(function (L) {
      ITEMS = L;
      var h = '<div><b>' + esc(grade) + '</b> — ' + EXAMS[exam] + '، ' + TERMS[term] + '</div>';
      if (!L.length) h += '<div class="s mu">لا توجد شعب أو مواد لهذا الصف في الجدول المدرسي.</div>';
      h += '<label class="c"><input type="checkbox" id="hmMkAll"> تحديد كل المحفوظ</label>';
      L.forEach(function (x, i) {
        var stt = x.moved ? '<span class="mu">نُقلت ' + ar(x.movedAt || '') + '</span>' : x.saved ? '<span class="ok">محفوظة ' + ar(x.saved) + '</span>' : '<span class="er">لم تُحفظ بعد</span>';
        h += '<label class="c"><input type="checkbox" class="hmMkI" data-i="' + i + '"' + (x.saved ? (x.moved ? '' : ' checked') : ' disabled') + '><span><b>' + esc(x.subj) + '</b> / ' + ar(x.section) +
          ' — ' + stt + '<br><span class="mu">' + esc(x.teacher) + ' · من ' + ar(x.max) + '</span></span></label>';
      });
      h += '<button class="btn" id="hmMkRun">إدخال الدرجات المحددة وحفظها في البوابة التعليمية</button><button class="btn g" id="hmMkBk">رجوع</button>' +
        '<div class="mu">الغائب تُترك خانته فارغة. بعد الحفظ تُعلَّم الشعبة «منقولة» فلا يستطيع المعلم تعديلها.</div>';
      bd.innerHTML = h;
      var cbs = bd.querySelectorAll('.hmMkI:not([disabled])');
      $('hmMkAll').checked = cbs.length && [].every.call(cbs, function (x) { return x.checked; });
      $('hmMkAll').onchange = function () { [].forEach.call(cbs, function (x) { x.checked = $('hmMkAll').checked; }); };
      $('hmMkBk').onclick = start;
      $('hmMkRun').onclick = function () {
        var sel = [].filter.call(cbs, function (x) { return x.checked; }).map(function (x) { return ITEMS[+x.dataset.i]; });
        if (!sel.length) { alert('حدد شعبة واحدة على الأقل.'); return; }
        run(term, exam, sel);
      };
    }).catch(function (e) { if (sget(TOK)) { bd.innerHTML = '<div class="er">' + esc(e.message) + '</div><button class="btn g" id="hmMkBk">رجوع</button>'; $('hmMkBk').onclick = start; } });
  }

  /* الصفحة الحقيقية داخل إطار مخفي، تمامًا كما يضغط المستخدم */
  var IFR = null;
  function frame() {
    if (IFR) return IFR;
    IFR = document.createElement('iframe');
    IFR.style.cssText = 'position:fixed;left:-4000px;top:0;width:1200px;height:900px;border:0;visibility:hidden';
    document.body.appendChild(IFR);
    return IFR;
  }
  function tame(w) {
    try { w.alert = function (m) { w.top.__hmMkAlerts = (w.top.__hmMkAlerts || []).concat(String(m)); }; w.confirm = function () { return true; }; w.showModalDialog = function () { return true; }; } catch (e) {}
  }
  // ينفّذ action ثم ينتظر هدوء الصفحة: إعادة تحميل كاملة، أو تحديث جزئي (UpdatePanel)، أو لا شيء
  function step(action, minWait, needLoad) {
    var f = frame(), nav = false, loaded = false, t0 = Date.now(), tl = 0;
    var onl = function () { loaded = true; tl = Date.now(); try { tame(f.contentWindow); } catch (e) {} };
    f.addEventListener('load', onl);
    try { f.contentWindow.addEventListener('beforeunload', function () { nav = true; }); } catch (e) {}
    try { action(f); } catch (e) { f.removeEventListener('load', onl); return Promise.reject(e); }
    return new Promise(function (res, rej) {
      (function loop() {
        var w = f.contentWindow, d = null, busyP = false;
        try { d = f.contentDocument; } catch (e) { f.removeEventListener('load', onl); rej(new Error('تعذر قراءة صفحة البوابة التعليمية.')); return; }
        try { var prm = w.Sys && w.Sys.WebForms && w.Sys.WebForms.PageRequestManager.getInstance(); busyP = !!(prm && prm.get_isInAsyncPostBack()); } catch (e) {}
        var ready = d && d.readyState === 'complete' && d.body;
        var done = (nav || needLoad) ? (loaded && ready && Date.now() - tl > 700) : (ready && !busyP && Date.now() - t0 > (minWait || 1200));
        if (done) {
          f.removeEventListener('load', onl);
          if (!d.querySelector('select')) { rej(new Error('لم تظهر صفحة إدخال الدرجات (ربما انتهت جلسة البوابة التعليمية). ' + (d.title || ''))); return; }
          res(d); return;
        }
        if (Date.now() - t0 > 90000) { f.removeEventListener('load', onl); rej(new Error('انتهت مهلة انتظار البوابة التعليمية (٩٠ ثانية).')); return; }
        setTimeout(loop, 250);
      })();
    });
  }
  function fire(el) { var W = el.ownerDocument.defaultView; try { el.dispatchEvent(new W.Event('change', { bubbles: true })); } catch (e) {} }
  var ORDER = ['grade', 'term', 'exam', 'subj', 'sec'];
  var LBL = { grade: 'الصف', term: 'الفصل الدراسي', exam: 'الاختبار', subj: 'المادة', sec: 'الشعبة' };
  // يختار الصف ثم الفصل ثم الاختبار ثم المادة ثم الشعبة (القائمة التالية قد تُملأ بعد اختيار السابقة) ثم «عرض»
  function openItem(term, exam, it) {
    var want = { grade: it.grade, term: term, exam: exam, subj: it.subj, sec: it.section };
    var i = 0, pass = 0;
    function next() {
      if (i >= ORDER.length) return show();
      var kind = ORDER[i], d = IFR.contentDocument, S = sels(d), s = S[kind];
      var wait = function (n) {
        return (function poll(t0) {
          var d2 = IFR.contentDocument, s2 = sels(d2)[kind], o = s2 && findOpt(s2, kind, want[kind]);
          if (o) return Promise.resolve({ s: s2, o: o });
          if (Date.now() - t0 > n) return Promise.resolve({ s: s2, o: null });
          return sleep(300).then(function () { return poll(t0); });
        })(Date.now());
      };
      return wait(12000).then(function (x) {
        if (!x.s) throw new Error('لم أجد قائمة «' + LBL[kind] + '» في صفحة الوزارة.');
        if (!x.o) throw new Error('لا يوجد خيار «' + (kind === 'term' ? TERMS[term] : kind === 'exam' ? EXAMS[exam] : want[kind]) + '» في قائمة «' + LBL[kind] + '» بصفحة الوزارة.');
        i++;
        if (x.s.value === x.o.value) return next();
        return step(function () { x.s.value = x.o.value; fire(x.s); }).then(next);
      });
    }
    function show() {
      var d = IFR.contentDocument, c = current(d);
      if (c.grade !== it.grade || c.term !== term || c.exam !== exam || c.subj !== it.subj || c.section !== String(Number(it.section))) {
        // بعض القوائم تُعاد تعبئتها بعد اختيار ما بعدها (مثل «الاختبار» يرجع إلى «منتصف الفصل» بعد اختيار المادة)، فنعيد الاختيار
        if (pass < 3) { pass++; i = 0; return sleep(800).then(next); }
        throw new Error('تغيّر الاختيار في صفحة الوزارة قبل العرض (الظاهر: ' + [selText(c.S.grade), selText(c.S.term), selText(c.S.exam), selText(c.S.subj), selText(c.S.sec)].join(' / ') + ').');
      }
      var b = btn(d, 'btnShow', /^عرض$/); if (!b) throw new Error('لم أجد زر «عرض» في صفحة الوزارة.');
      return step(function () { b.click(); }, 1500).then(function (d2) { return allRows(d2); });
    }
    return Promise.resolve().then(next);
  }
  // إن كانت البطاقات على أكثر من صفحة: اختيار أكبر عدد في «عرض … صف»
  function allRows(d) {
    var total = /عدد\s*الطلبة\s*[:：]?\s*([\d٠-٩]+)/.exec(bodyText(d)), n = total ? Number(en(total[1])) : 0;
    if (!n || blocks(d).length >= n) return d;
    var ps = [].slice.call(d.querySelectorAll('select[id$="ddlItemsPerPage"]')).concat([].slice.call(d.querySelectorAll('select')).filter(function (s) { return /عرض|صف/.test(labelOf(s) + ' ' + txt(s.parentElement)) && /^\d+$/.test(en(selText(s))); }));
    var p = ps[0]; if (!p) return d;
    var best = null; for (var k = 0; k < p.options.length; k++) { var v = Number(en(p.options[k].text)); if (v && (!best || v > Number(en(best.text)))) best = p.options[k]; }
    if (!best || best.value === p.value) return d;
    return step(function () { p.value = best.value; fire(p); }, 1500);
  }
  function run(term, exam, items) {
    busy = true;
    bd.innerHTML = '<div id="hmMkProg">جارٍ الإدخال… لا تغلق الصفحة ولا تنتقل منها.</div><div id="hmMkLog"></div>';
    var logEl = $('hmMkLog'), rep = [], i = 0, ready = null;
    var load = function () { window.__hmMkAlerts = []; return step(function (f) { f.src = location.href.split('#')[0]; }, 800, true); };
    function nextItem() {
      if (i >= items.length) return finish();
      var it = items[i++], T = it.term || term, E = it.exam || exam;
      var L = '<b>' + esc(it.subj) + ' — ' + esc(it.grade) + ' / ' + ar(it.section) + '</b> <span class="mu">' + EXAMS[E] + '</span> ';
      var line = document.createElement('div'); line.className = 's'; line.innerHTML = L + '<span class="mu st">جارٍ فتح الكشف…</span>';
      $('hmMkProg').textContent = 'جارٍ الإدخال (' + ar(i) + ' من ' + ar(items.length) + ')… لا تغلق الصفحة ولا تنتقل منها.';
      logEl.appendChild(line); line.scrollIntoView({ block: 'nearest' });
      var data = null, res = null, stt = function (t) { var e = line.querySelector('.st'); if (e) e.textContent = t; };
      tapi('moeMarksGet', T, E, it.grade, it.section, it.subj).then(function (dt) { data = dt; return ready || (ready = load()); })
        .then(function () { return openItem(T, E, it); })
        .then(function (d) {
          if (bodyText(d).indexOf(NOWIN) > -1) throw new Error('البوابة التعليمية: «لا يوجد فترة سماحية» لإدخال الدرجات.');
          res = fill(d, data, false);
          if (!res.filled && !res.same) throw new Error('لم يُطابَق أي طالب بين بوابة المعلم وصفحة الوزارة، فلم يُحفظ شيء.');
          stt('جارٍ الحفظ…'); window.__hmMkAlerts = [];
          var b = btn(d, 'btnSave', /^حفظ$/); if (!b) throw new Error('لم أجد زر «حفظ» في صفحة الوزارة.');
          if (b.disabled) throw new Error('زر «حفظ» في صفحة الوزارة مقفل (لا توجد فترة سماحية أو هناك درجة غير مقبولة).');
          return step(function () { b.click(); }, 2000);
        })
        .then(function (d2) {
          var msgs = (window.__hmMkAlerts || []).join(' | '), okMsg = SAVED_RE.test(bodyText(d2)) || SAVED_RE.test(msgs);
          // التحقق: إعادة فتح الكشف والتأكد أن الدرجات محفوظة فعلًا
          stt('جارٍ التحقق من الحفظ…');
          return openItem(T, E, it).then(function (d3) {
            var chk = fill(d3, data, true);
            if (chk.wrong.length) throw new Error('لم تُحفظ درجات ' + ar(chk.wrong.length) + ' طالب في البوابة التعليمية؛ تحقق يدويًا.' + (msgs ? ' رسالة الصفحة: ' + msgs : ''));
            return okMsg;
          });
        })
        .then(function () { return tapi('moeMarkMoved', T, E, it.grade, it.section, it.subj); })
        .then(function () {
          line.innerHTML = L + '<span class="ok">✔ حُفظت</span> — ' + ar(res.filled + res.same) + ' طالب' + report(res, true);
          rep.push(true);
        })
        .catch(function (e) {
          line.innerHTML = L + '<span class="er">✖ ' + esc(e.message) + '</span>';
          rep.push(false); ready = null;                                // تُحمَّل الصفحة من جديد للشعبة التالية
          if (!sget(TOK) || String(e.message).indexOf(NOWIN) > -1) { i = items.length; }   // فترة الإدخال مغلقة: لا داعي لتكرار الخطأ لكل كشف
        })
        .then(nextItem);
    }
    function finish() {
      busy = false;
      if (!sget(TOK)) return;
      var ok = rep.filter(Boolean).length;
      $('hmMkProg').innerHTML = '<b>' + (ok === rep.length ? '<span class="ok">تم الانتهاء</span>' : '<span class="er">انتهى مع ملاحظات</span>') + '</b>: حُفظت ' + ar(ok) + ' من ' + ar(rep.length) + '.';
      var b = document.createElement('button'); b.className = 'btn g'; b.textContent = 'رجوع'; b.onclick = start; bd.appendChild(b);
    }
    nextItem();
  }

  // بعد الحفظ اليدوي تُحمَّل الصفحة من جديد: تُفتح النافذة تلقائيًا للتحقق
  // غير ذلك لا تُفتح النافذة إلا بضغط الأيقونة
  if (sget(PEND) && sget(TOK)) open();
})();
