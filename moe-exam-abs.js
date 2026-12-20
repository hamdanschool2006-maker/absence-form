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
  var LOG = null;
  function start() {
    if (!sget(TOK)) { loginView(); return; }
    var c = current(), R = roster();
    var probs = [];
    if (!c.grade) probs.push('اختر الصف (السابع إلى العاشر).');
    if (!c.final) probs.push('اختر الاختبار: «امتحان نهاية الفصل الدراسي».');
    if (!c.subjT) probs.push('اختر المادة.');
    if (!c.section) probs.push('اختر الشعبة (رقمًا، لا «الكل»).');
    if (c.term === '2') probs.push('الغياب المرصود في بوابة المعلم الآن للفصل الدراسي الأول.');
    if (!probs.length && !R) probs.push('اضغط «عرض» في الصفحة حتى تظهر قائمة الطلاب، ثم اضغط «تحديث» هنا.');
    if (!probs.length && R && !R.length) probs.push('لم أجد طلابًا في الجدول المعروض.');
    var head = '<div class="s"><b>' + esc(c.gradeT || '—') + ' ' + esc(ar(c.section || '')) + '</b> — ' + esc(c.subjT || '—') + '<br><span class="mu">' + esc(c.examT || '') + '</span></div>';
    if (probs.length) {
      bd.innerHTML = head + '<ul class="er">' + probs.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        '<button class="btn g" id="hmExRe">تحديث</button>' + logout();
      $('hmExRe').onclick = start; bindOut(); return;
    }
    bd.innerHTML = head + '<div class="mu">جارٍ جلب الغياب المرصود من بوابة المعلم…</div>';
    tapi('getExamAbsLog', { grade: c.grade }).then(function (d) {
      var sj = nz(c.subjT).replace(/^ال/, '');
      var subjOk = function (s) { var b = nz(s).replace(/^ال/, ''); return b === sj || b.indexOf(sj) > -1 || sj.indexOf(b) > -1; };
      var list = (d.list || []).filter(function (x) { return x.sec === c.section && subjOk(x.subj); });
      var rec = Object.keys(d.status || {}).filter(function (k) { var p = k.split('|'); return p[3] === c.section && subjOk(p[1]); });
      show(c, R, list, rec.length > 0, head);
    }).catch(function (e) { bd.innerHTML = head + '<div class="er">' + esc(e.message) + '</div><button class="btn g" id="hmExRe">إعادة المحاولة</button>' + logout(); $('hmExRe').onclick = start; bindOut(); });
  }
  function logout() { return '<div class="mu" style="margin-top:10px">مسجّل في بوابة المعلم — <a href="#" id="hmExOut">خروج</a></div>'; }
  function bindOut() { var o = $('hmExOut'); if (o) o.onclick = function (e) { e.preventDefault(); sset(TOK, null); loginView(); }; }

  function show(c, R, list, recorded, head) {
    var byId = {}, byName = {};
    R.forEach(function (s) { if (s.id) byId[s.id] = s; byName[nn(s.name)] = s; });
    var plan = [], miss = [];
    list.forEach(function (x) {
      var s = (x.id && byId[idn(x.id)]) || byName[nn(x.name)];
      if (s) { if (plan.indexOf(s) < 0) plan.push(s); } else miss.push(x);
    });
    var back = R.filter(function (s) { return s.abs.checked && plan.indexOf(s) < 0; });
    var excused = plan.filter(function (s) { return s.exc && s.exc.checked; });
    var h = head;
    if (!recorded && !list.length) {
      h += '<div class="er">لم يُرصد غياب هذه الشعبة في هذه المادة في بوابة المعلم بعد.</div>';
    } else if (!list.length) {
      h += '<div class="ok">رُصدت الشعبة في بوابة المعلم ولا غائبين فيها: كل الطلاب «حاضر».</div>';
    } else {
      h += '<div><b>الغائبون في بوابة المعلم: ' + ar(list.length) + '</b></div><ul>' +
        plan.map(function (s) { return '<li>' + esc(s.name) + (s.abs.checked ? ' <span class="ok">(مُعلَّم مسبقًا)</span>' : '') + (s.exc && s.exc.checked ? ' <span class="mu">(مُعلَّم بعذر — لن يُغيَّر)</span>' : '') + '</li>'; }).join('') + '</ul>';
    }
    if (miss.length) h += '<div class="er">لم أجد في الجدول: ' + miss.map(function (x) { return esc(x.name); }).join('، ') + '</div>';
    if (back.length) h += '<div class="s">مُعلَّمون «غياب بدون عذر» في الصفحة وليسوا غائبين في بوابة المعلم (سيُعادون «حاضر»): ' + back.map(function (s) { return esc(s.name); }).join('، ') + '</div>';
    var todo = plan.filter(function (s) { return !s.abs.checked && excused.indexOf(s) < 0; }).length + back.length;
    h += todo ? '<button class="btn" id="hmExGo">تعليم الغائبين (' + ar(todo) + ' تغيير)</button>'
              : '<div class="ok" style="margin-top:8px">الصفحة مطابقة لبوابة المعلم. لا يلزم تغيير.</div>';
    h += '<button class="btn g" id="hmExRe">تحديث</button>' + logout();
    bd.innerHTML = h;
    $('hmExRe').onclick = start; bindOut();
    if (todo) $('hmExGo').onclick = function () {
      plan.forEach(function (s) { if (excused.indexOf(s) < 0) { setRadio(s.abs); s.tr.classList.add('hmExAbs'); } });
      back.forEach(function (s) { setRadio(s.pres); s.tr.classList.add('hmExBack'); });
      var sb = saveBtn();
      bd.innerHTML = head + '<div class="ok"><b>تم التعليم في الصفحة.</b></div>' +
        '<div>الغائبون مظللون بالأحمر' + (back.length ? '، ومن أُعيد «حاضر» بالأخضر' : '') + '. راجع القائمة ثم اضغط <b>«حفظ»</b> أسفل الجدول في صفحة الوزارة.</div>' +
        (sb ? '<button class="btn" id="hmExSv">اذهب إلى زر «حفظ»</button>' : '') +
        '<button class="btn g" id="hmExRe">تحديث</button>' + logout();
      $('hmExRe').onclick = start; bindOut();
      if (sb) $('hmExSv').onclick = function () { sb.scrollIntoView({ block: 'center' }); sb.style.outline = '3px solid #7a1c22'; };
      (plan[0] || back[0]).tr.scrollIntoView({ block: 'center' });
    };
  }

  // تُفتح النافذة تلقائيًا إذا كانت قائمة الطلاب معروضة (بعد «عرض»)، وإلا يبقى الزر فقط
  if (roster()) open();
})();
