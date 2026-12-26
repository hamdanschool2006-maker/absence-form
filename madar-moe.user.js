// ==UserScript==
// @name         مَدار — سكربتات البوابة التعليمية (الخمسة في واحد)
// @namespace    https://hamdanschool2006-maker.github.io/absence-form/
// @version      1.3
// @description  يجمع سكربتات منصة المعلم الخمسة: الغياب اليومي، ورصد الدرجات، وغياب الامتحانات، والاستبانات، وفحص الاعتماد الداخلي، ومساعد «إدارة كلمة المرور»، وتنزيل كشوفات مراجعة الدرجات. كل جزء يعمل في صفحته فقط.
// @updateURL    https://hamdanschool2006-maker.github.io/absence-form/madar-moe.user.js
// @downloadURL  https://hamdanschool2006-maker.github.io/absence-form/madar-moe.user.js
// @match        https://moe.gov.om/SMS/*
// @match        https://*.moe.gov.om/SMS/*
// @match        https://moe.gov.om/Portal/managepassword/*
// @match        https://*.moe.gov.om/Portal/managepassword/*
// @match        http://re.moe.gov.om/ReportEngine/*
// @match        https://re.moe.gov.om/ReportEngine/*
// @match        http://Re.moe.gov.om/ReportEngine/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  'use strict';
  var BASE = 'https://hamdanschool2006-maker.github.io/absence-form/';
  var P = location.pathname, TOP = window.top === window.self;
  function load(file, onerr) {   // السكربت الفعلي يُحمَّل من منصة المعلم في كل مرة، فأي تحديث له يصل دون إعادة تثبيت
    var s = document.createElement('script');
    s.charset = 'utf-8';
    s.src = BASE + file + '?v=' + Date.now();
    if (onerr) s.onerror = onerr;
    document.body.appendChild(s);
  }

  // ١) الغياب اليومي ← كشف الحضور والغياب (زر عائم)
  if (/\/StudentAttendanceUI\/StudentAttendanceSheet\.aspx/i.test(P) && TOP) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'غياب ← البوابة';
    b.title = 'نقل غياب الطلاب من منصة المعلم';
    b.style.cssText = 'position:fixed;bottom:22px;left:22px;z-index:2147483646;background:#7a1c22;color:#fff;border:0;border-radius:28px;padding:12px 20px;font:bold 15px Tahoma,Arial;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer';
    b.onclick = function () {
      if (window.__hmMoe) { window.__hmMoe.show(); return; }
      load('moe.js', function () { alert('تعذر تحميل زر منصة المعلم. تحقق من الإنترنت.'); });
    };
    document.body.appendChild(b);
  }

  // ٢) رصد الدرجات ← إدخال الدرجات
  if (/\/ExamsUI\/MarksDataEntry\.aspx/i.test(P) && TOP) load('moe-marks.js');

  // ٣) غياب الامتحانات ← غياب وغش الطلاب
  if (/\/ExamsUI\/StudentAbsenceCheat\.aspx/i.test(P) && TOP) load('moe-exam-abs.js');

  // ٤) الاستبانات ← صفحة الاستبانات ونوافذها (الاستمارة والرسائل)، وداخل إطاراتها
  if (/\/SMS\//i.test(P) && (/Questionaire|Messages\.aspx/i.test(P) || !TOP)) load('moe-surveys.js');

  // ٦) مساعد «إدارة كلمة المرور»: يبحث بالرقم المدني ويحدد الموظف، ثم يضغط المستخدم «تغيير كلمة المرور» بنفسه
  if (/\/Portal\/managepassword\/manage\.aspx/i.test(P) && TOP) (function () {
    var KEY = 'mdrPwQ';
    function st() { try { return JSON.parse(sessionStorage.getItem(KEY)) || { q: [], i: 0 }; } catch (e) { return { q: [], i: 0 }; } }
    function save(o) { sessionStorage.setItem(KEY, JSON.stringify(o)); }
    function txt(e) { return (e.textContent || e.value || '').replace(/\s+/g, ' ').trim(); }
    function byLabel(lb) {   // حقل النص المجاور لعنوان مثل «الرقم المدني»
      var tds = document.querySelectorAll('td,th,span,label');
      for (var k = 0; k < tds.length; k++) {
        if (txt(tds[k]) !== lb) continue;
        var c = tds[k].closest('td,th') || tds[k], n = c.nextElementSibling;
        while (n) { var inp = n.querySelector('input[type=text],input:not([type])'); if (inp) return inp; n = n.nextElementSibling; }
      }
      return document.querySelector('input[id*="Civil" i],input[id*="NID" i]');
    }
    function btn(label) {
      var all = document.querySelectorAll('input[type=submit],input[type=button],button,a');
      for (var k = 0; k < all.length; k++) if (txt(all[k]) === label) return all[k];
      return null;
    }
    function rowOf(cid) {
      var tds = document.querySelectorAll('td');
      for (var k = 0; k < tds.length; k++) if (txt(tds[k]) === cid) return tds[k].closest('tr');
      return null;
    }
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;bottom:18px;left:18px;z-index:2147483646;width:310px;background:#fff;border:2px solid #7a1c22;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.25);font:14px Tahoma,Arial;direction:rtl;color:#222;overflow:hidden';
    box.innerHTML = '<div style="background:#7a1c22;color:#fff;padding:9px 12px;font-weight:bold;display:flex;justify-content:space-between"><span>مَدار — تفعيل الحسابات</span><span id="mdrPwX" style="cursor:pointer">—</span></div>' +
      '<div id="mdrPwB" style="padding:10px 12px"><div style="margin-bottom:6px">الأرقام المدنية (رقم في كل سطر):</div>' +
      '<textarea id="mdrPwT" rows="4" style="width:100%;box-sizing:border-box;border:1px solid #ccc;border-radius:8px;padding:6px;font:14px Tahoma;direction:ltr"></textarea>' +
      '<div style="display:flex;gap:6px;margin-top:8px"><button id="mdrPwGo" type="button" style="flex:1;background:#7a1c22;color:#fff;border:0;border-radius:8px;padding:8px;font-weight:bold;cursor:pointer">ابدأ</button>' +
      '<button id="mdrPwN" type="button" style="flex:1;background:#e0bd6a;border:0;border-radius:8px;padding:8px;font-weight:bold;cursor:pointer">التالي ←</button></div>' +
      '<div id="mdrPwS" style="margin-top:8px;line-height:1.7"></div></div>';
    document.body.appendChild(box);
    var $ = function (id) { return document.getElementById(id); };
    $('mdrPwX').onclick = function () { var b = $('mdrPwB'); b.style.display = b.style.display === 'none' ? '' : 'none'; };
    function msg(h) { $('mdrPwS').innerHTML = h; }
    function search() {
      var o = st(), cid = o.q[o.i];
      if (!cid) { msg('✔ انتهت القائمة.'); sessionStorage.removeItem(KEY); return; }
      var r = rowOf(cid);
      if (r) return pick(r, o);
      var inp = byLabel('الرقم المدني'), b = btn('بحث');
      if (!inp || !b) { msg('<b style="color:#b3261e">لم أجد حقل الرقم المدني أو زر «بحث» في الصفحة.</b>'); return; }
      ['الاسم بالعربية', 'الاسم بالإنجليزية', 'رقم ملف الموظف', 'إسم المستخدم'].forEach(function (l) { var x = byLabel(l); if (x && x !== inp) x.value = ''; });
      inp.value = cid; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true }));
      o.searched = cid; save(o);
      msg('(' + (o.i + 1) + '/' + o.q.length + ') جارٍ البحث عن ' + cid + ' …');
      b.click();
      var t0 = Date.now(), iv = setInterval(function () {   // إن كان البحث دون إعادة تحميل الصفحة
        var rr = rowOf(cid);
        if (rr) { clearInterval(iv); pick(rr, st()); }
        else if (Date.now() - t0 > 15000) { clearInterval(iv); msg('<b style="color:#b3261e">لم يظهر موظف بالرقم ' + cid + '.</b> اضغط «التالي».'); }
      }, 500);
    }
    function pick(r, o) {
      var cid = o.q[o.i];
      [].forEach.call(document.querySelectorAll('tr input[type=checkbox]'), function (c) { if (c.checked && !r.contains(c)) c.click(); });
      var cb = r.querySelector('input[type=checkbox]');
      if (cb && !cb.checked) cb.click();
      r.style.outline = '3px solid #e0bd6a';
      var name = '';
      [].forEach.call(r.querySelectorAll('td'), function (td) { var t = txt(td); if (t.length > name.length && !/^\w+$/.test(t)) name = t; });
      msg('(' + (o.i + 1) + '/' + o.q.length + ') ✔ <b>' + name + '</b><br>حُدّد الموظف. اضغط زر <b>«تغيير كلمة المرور»</b> في الصفحة، ثم ارجع واضغط «التالي».');
      var cb2 = btn('تغيير كلمة المرور'); if (cb2) { cb2.style.outline = '3px solid #e0bd6a'; cb2.scrollIntoView({ block: 'center' }); }
    }
    $('mdrPwGo').onclick = function () {
      var q = ($('mdrPwT').value.match(/\d{5,}/g) || []);
      if (!q.length) { msg('اكتب رقمًا مدنيًا واحدًا على الأقل.'); return; }
      save({ q: q, i: 0 }); search();
    };
    $('mdrPwN').onclick = function () { var o = st(); if (!o.q.length) return; o.i++; save(o); search(); };
    var o0 = st();
    if (o0.q.length) { $('mdrPwT').value = o0.q.join('\n'); if (o0.searched === o0.q[o0.i]) { var r0 = rowOf(o0.q[o0.i]); if (r0) pick(r0, o0); else msg('(' + (o0.i + 1) + '/' + o0.q.length + ') اضغط «التالي» للرقم التالي، أو «ابدأ» من جديد.'); } }
  })();

  // ٧) تنزيل كشوفات مراجعة الدرجات (كان سكربتًا مستقلًا: «تنزيل كشوفات مراجعة الدرجات» 2.3، يقرأ التقارير فقط)
  if (/\/SMS\/Reports\/MarksDataEntryReview\/MarksDataEntryReview\.aspx/i.test(P) && TOP) {
(function () {
  'use strict';

  const WAIT_MS = 1500; // مهلة بين الطلبات حتى لا نثقل على البوابة
  const REPORT_WAIT_MS = 90000; // أقصى انتظار حتى تُنشئ البوابة الكشف
  const EXAMS = [ // المطابقة بعد توحيد الحروف
    { label: 'امتحان نهاية الفصل الدراسي الأول', test: /نهايه/ },
    { label: 'التقويم المستمر', test: /مستمر/ },
  ];
  const SEMESTER = /الاول/;
  const PLACEHOLDER = /اختر|الكل/;
  const LABELS = {
    grade: 'الصف', semester: 'الفصل الدراسي', subject: 'المواد',
    exam: 'الاختبار', section: 'الشعبة', type: 'نوع التقرير',
  };

  const norm = (s) => (s || '')
    .replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[:*]/g, '').replace(/\s+/g, ' ').trim();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let stopped = false;
  let running = false;
  const trace = []; // للتشخيص: روابط وأنواع ردود فقط، بلا أسماء ولا درجات

  class StopError extends Error {}

  // ---------- قراءة الصفحة ----------
  function findSelect(doc, key) {
    const want = norm(LABELS[key]);
    for (const sel of doc.querySelectorAll('select')) {
      let cell = sel.closest('td,th');
      cell = cell && cell.previousElementSibling;
      if (cell && norm(cell.textContent) === want) return sel;
    }
    return null;
  }

  const options = (sel) => [...sel.options].map((o) => ({ value: o.value, text: o.text.trim() }));
  const realOptions = (sel) => options(sel).filter((o) => o.value !== '' && !PLACEHOLDER.test(norm(o.text)));

  // العناصر القابلة للنقر بعد قائمة «نوع التقرير»، عدا لوحة السكربت
  function clickablesAfterType(doc) {
    const type = findSelect(doc, 'type');
    if (!type) return [];
    return [...doc.querySelectorAll('input[type=image],input[type=submit],input[type=button],button,a,[onclick]')]
      .filter((e) => !e.closest('[data-marks-panel]')
        && type.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
  }

  function findPrint(doc) {
    const list = clickablesAfterType(doc);
    const named = list.find((e) => /طباع|print/i.test([
      e.value, e.id, e.name, e.title, e.getAttribute('alt'), e.getAttribute('src'), e.textContent,
      ...[...e.querySelectorAll('img')].map((i) => `${i.alt} ${i.getAttribute('src')}`),
    ].join(' ')));
    // زر مصوّر بلا نص: أول زر حقيقي بعد القائمة، ثم أول رابط أو صورة تنفذ أمراً
    return named
      || list.find((e) => /^(INPUT|BUTTON)$/.test(e.tagName))
      || list.find((e) => e.hasAttribute('onclick') || /PostBack/i.test(e.getAttribute('href') || ''))
      || null;
  }

  // ---------- الشبكة ----------
  async function request(url, body) {
    if (stopped) throw new StopError('أوقفت التنزيل');
    await sleep(WAIT_MS);
    if (stopped) throw new StopError('أوقفت التنزيل');
    const res = await fetch(url, {
      method: body ? 'POST' : 'GET', body, credentials: 'same-origin',
    });
    const buf = await res.arrayBuffer();
    const type = res.headers.get('content-type') || '';
    const keys = [...new URL(res.url).searchParams.keys()].join(',');
    trace.push(`${body ? 'POST' : 'GET'} ${new URL(res.url).pathname}${keys ? `?${keys}` : ''} ${res.status} ${type} ${buf.byteLength}`);
    if (/login/i.test(new URL(res.url).pathname)) throw new StopError('انتهت الجلسة. سجّل الدخول ثم أعد التشغيل');
    if (!res.ok) throw new Error(`خطأ من البوابة: ${res.status}`);
    const b = new Uint8Array(buf);
    const head = String.fromCharCode(...b.slice(0, 1024));
    let ext = null;
    if (head.includes('%PDF-')) ext = 'pdf';
    else if (b[0] === 0x50 && b[1] === 0x4b) ext = 'xlsx';
    else if (b[0] === 0xd0 && b[1] === 0xcf) ext = 'xls';
    if (ext) return { file: new Blob([buf], { type: 'application/octet-stream' }), ext };
    const html = new TextDecoder(document.characterSet).decode(buf);
    return { html, url: res.url };
  }

  function parse(html) {
    return new DOMParser().parseFromString(html, 'text/html');
  }

  function formBody(doc, extra) {
    const type = findSelect(doc, 'type') || findSelect(doc, 'grade');
    const form = type && type.closest('form');
    if (!form) throw new Error('لم أجد نموذج الصفحة');
    const body = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (typeof v === 'string') body.append(k, v);
    for (const [k, v] of Object.entries(extra)) body.set(k, v);
    return { body, action: new URL(form.getAttribute('action') || location.href, location.href).href };
  }

  // يختار قيمة في قائمة، ويرسل الطلب نفسه الذي ترسله الصفحة إن كانت القائمة تحدّث غيرها
  async function choose(doc, key, test, required = true) {
    const sel = findSelect(doc, key);
    if (!sel) {
      if (required) throw new Error(`لم أجد قائمة «${LABELS[key]}»`);
      return doc;
    }
    const opt = [...sel.options].find((o) => test({ value: o.value, text: o.text.trim() }));
    if (!opt) {
      if (required) throw new Error(`الخيار المطلوب غير موجود في «${LABELS[key]}»`);
      return doc;
    }
    if (sel.value === opt.value) return doc;
    if (sel.disabled) throw new Error(`قائمة «${LABELS[key]}» مقفلة`);
    sel.value = opt.value;
    if (!/PostBack/i.test(sel.getAttribute('onchange') || '')) return doc;
    const { body, action } = formBody(doc, { __EVENTTARGET: sel.name, __EVENTARGUMENT: '' });
    const r = await request(action, body);
    if (!r.html) throw new Error('رد غير متوقع عند تغيير القائمة');
    const next = parse(r.html);
    const now = findSelect(next, key);
    if (!now || now.value !== opt.value) throw new Error(`لم تقبل البوابة الاختيار في «${LABELS[key]}»`);
    return next;
  }

  function linksIn(html) {
    const text = html.replace(/\\u0026/g, '&').replace(/\\\//g, '/');
    const out = [];
    const add = (raw, suffix = '') => {
      try {
        const u = new URL(raw.replace(/&amp;/g, '&') + suffix, location.href);
        if (u.origin === location.origin && !/log(in|out|off)|sign(in|out)/i.test(u.href)) out.push(u.href);
      } catch (e) { /* رابط غير صالح */ }
    };
    for (const m of text.matchAll(/"ExportUrlBase"\s*:\s*"([^"]+)"/g)) add(m[1], 'PDF');
    for (const m of text.matchAll(/window\.open\(\s*\\?['"]([^'"\\]+)/g)) add(m[1]);
    for (const m of text.matchAll(/<(?:iframe|frame|embed)\b[^>]+src=["']([^"']+)/gi)) add(m[1]);
    for (const m of text.matchAll(/<object[^>]+data=["']([^"']+)/gi)) add(m[1]);
    for (const m of text.matchAll(/location(?:\.href)?\s*=\s*['"]([^'"]+)/g)) add(m[1]);
    return [...new Set(out)];
  }

  // ينقل حالة النسخة التي نعمل عليها إلى الصفحة الظاهرة، لأن زر الطباعة يقرأ منها
  function syncLive(doc) {
    for (const src of doc.querySelectorAll('select[name],input[type=hidden][name]')) {
      const live = document.querySelector(`${src.tagName}[name="${CSS.escape(src.name)}"]`);
      if (!live) continue;
      if (src.tagName === 'SELECT') {
        live.replaceChildren(...[...src.options].map((o) => new Option(o.text, o.value)));
      }
      live.value = src.value;
    }
  }

  // يشغّل زر الطباعة الحقيقي، ويلتقط ما كان سيفتحه بدلاً من فتحه
  async function capturePrint(doc) {
    syncLive(doc);
    const btn = findPrint(document);
    if (!btn || typeof btn.onclick !== 'function') throw new Error('زر «طباعة» يعمل بطريقة غير معروفة. أرسل التشخيص');
    const source = printSources().join('\n');
    if (/location(\.href)?\s*=[^=]|location\.(assign|replace)/.test(source)) {
      throw new Error('زر «طباعة» ينقل الصفحة نفسها. أرسل التشخيص');
    }
    const opened = []; const submitted = []; const alerts = [];
    const real = { open: window.open, modal: window.showModalDialog, alert: window.alert, submit: HTMLFormElement.prototype.submit };
    const forms = [...document.forms].map((f) => [f, f.getAttribute('action'), f.getAttribute('target')]);
    const fakeWindow = () => {
      const loc = {
        set href(u) { opened.push(String(u)); }, get href() { return 'about:blank'; },
        assign(u) { opened.push(String(u)); }, replace(u) { opened.push(String(u)); },
      };
      return {
        closed: false, focus() {}, close() {}, moveTo() {}, resizeTo() {},
        document: { write() {}, open() {}, close() {} },
        get location() { return loc; }, set location(u) { opened.push(String(u)); },
      };
    };
    const snapshot = (form, submitter) => {
      const body = new URLSearchParams();
      for (const [k, v] of new FormData(form)) if (typeof v === 'string') body.append(k, v);
      if (submitter && submitter.name) {
        if (submitter.type === 'image') { body.set(`${submitter.name}.x`, '5'); body.set(`${submitter.name}.y`, '5'); }
        else body.set(submitter.name, submitter.value);
      }
      submitted.push({ url: new URL(form.getAttribute('action') || location.href, location.href).href, body });
    };
    // نقرات الصفحة البرمجية فقط، لا نقرات المستخدم
    const onSubmit = (e) => { e.preventDefault(); snapshot(e.target, e.submitter); };
    const onClick = (e) => {
      const a = !e.isTrusted && e.target.closest && e.target.closest('a[href]');
      if (a && !/^(javascript:|#)/i.test(a.getAttribute('href'))) { e.preventDefault(); opened.push(a.href); }
    };
    window.addEventListener('submit', onSubmit, true);
    window.addEventListener('click', onClick, true);
    window.open = (u) => { if (u) opened.push(String(u)); return fakeWindow(); };
    window.showModalDialog = (u) => { opened.push(String(u)); };
    window.alert = (t) => { alerts.push(String(t)); };
    HTMLFormElement.prototype.submit = function () { snapshot(this); };
    try {
      btn.onclick.call(btn, new MouseEvent('click'));
      // قد تُنشئ البوابة الكشف في الخلفية ثم تفتحه بعد ثوانٍ
      const end = Date.now() + REPORT_WAIT_MS;
      const found = () => submitted.length || alerts.length || opened.some((u) => !/^about:/.test(u));
      while (!found() && Date.now() < end) {
        if (stopped) throw new StopError('أوقفت التنزيل');
        await sleep(200);
      }
      await sleep(200);
    } finally {
      window.removeEventListener('submit', onSubmit, true);
      window.removeEventListener('click', onClick, true);
      window.open = real.open;
      window.alert = real.alert;
      if (real.modal) window.showModalDialog = real.modal; else delete window.showModalDialog;
      HTMLFormElement.prototype.submit = real.submit;
      for (const [f, action, target] of forms) {
        if (action === null) f.removeAttribute('action'); else f.setAttribute('action', action);
        if (target === null) f.removeAttribute('target'); else f.setAttribute('target', target);
      }
    }
    const urls = opened.filter((u) => !/^about:/.test(u)).map((u) => new URL(u, location.href));
    for (const u of urls) if (u.hostname === location.hostname) u.protocol = location.protocol;
    trace.push(`doPrint: open=${urls.map((u) => u.origin + u.pathname).join(' ') || '-'} submit=${submitted.length} alert=${alerts.length}`);
    if (submitted.length) return submitted[0];
    if (!urls.length) throw new Error(alerts[0] || 'لم يفتح زر «طباعة» أي كشف. أرسل التشخيص');
    if (urls[0].origin !== location.origin) throw new Error(`الكشف على موقع آخر: ${urls[0].host}. أرسل التشخيص`);
    return { url: urls[0].href };
  }

  // كود دالة الطباعة وما تستدعيه من دوال الصفحة (للتشخيص)
  function printSources() {
    const btn = findPrint(document);
    const out = []; const seen = new Set();
    let queue = [btn ? btn.getAttribute('onclick') || '' : ''];
    while (queue.length && out.length < 6) {
      const text = queue.shift();
      for (const m of text.matchAll(/([A-Za-z_$][\w$]*)\s*\(/g)) {
        const fn = !seen.has(m[1]) && window[m[1]];
        seen.add(m[1]);
        if (typeof fn !== 'function') continue;
        const code = Function.prototype.toString.call(fn);
        if (/\[native code\]/.test(code)) continue;
        out.push(code.slice(0, 3000)); queue.push(code);
      }
    }
    return out;
  }

  async function print(doc) {
    const btn = findPrint(doc) || findPrint(document);
    if (!btn) throw new Error('لم أجد زر «طباعة»');
    const seen = new Set(linksIn(doc.documentElement.outerHTML));
    const code = `${btn.getAttribute('onclick') || ''} ${btn.getAttribute('href') || ''}`;
    const post = code.match(/__doPostBack\(\s*\\?['"]([^'"\\]+)/);
    let target;
    if (post || (btn.name && btn.tagName !== 'IMG')) {
      const extra = {};
      if (post) extra.__EVENTTARGET = post[1];
      else if (btn.type === 'image') { extra[`${btn.name}.x`] = '5'; extra[`${btn.name}.y`] = '5'; }
      else extra[btn.name] = btn.value;
      const { body, action } = formBody(doc, extra);
      target = { url: action, body };
    } else {
      target = await capturePrint(doc);
    }
    const r = await request(target.url, target.body);
    if (r.file) return r;

    // الكشف داخل إطار أو نافذة أخرى: نتبع الروابط الجديدة فقط، بعمق محدود
    let queue = linksIn(r.html).filter((u) => !seen.has(u));
    for (let depth = 0; depth < 3 && queue.length; depth++) {
      const next = [];
      for (const u of queue.slice(0, 5)) {
        if (seen.has(u)) continue;
        seen.add(u);
        const x = await request(u);
        if (x.file) return x;
        next.push(...linksIn(x.html));
      }
      queue = next;
    }
    throw new Error('لم ترجع البوابة ملفاً (قد لا توجد بيانات لهذا الكشف)');
  }

  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ');
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  // ---------- التشغيل ----------
  async function freshDoc() {
    let doc = parse((await request(location.href)).html);
    // النسخة الجديدة تبدأ بالقيم الافتراضية، فننقل اختيارات الصفحة الظاهرة أولاً
    for (const label of ['العام الدراسي', 'نظام التعليم', 'المرحلة']) {
      LABELS[label] = label;
      const live = findSelect(document, label);
      if (live && !live.disabled) doc = await choose(doc, label, (o) => o.value === live.value);
    }
    return doc;
  }

  const checkedGrades = () => [...panel.querySelectorAll('input[data-grade]:checked')]
    .map((i) => ({ value: i.value, text: i.dataset.grade }));
  const subjectsByGrade = new Map(); // قيمة الصف ← أسماء مواده
  const unwanted = new Set(); // المواد التي ألغى المستخدم تحديدها

  // المواد تختلف حسب الصف، فنقرأ قائمة كل صف محدد من البوابة
  async function loadSubjects() {
    const missing = checkedGrades().filter((g) => !subjectsByGrade.has(g.value));
    if (missing.length) {
      running = true; stopped = false; toggle();
      try {
        let doc = await freshDoc();
        for (const g of missing) {
          log(`قراءة مواد ${g.text}...`);
          doc = await choose(doc, 'grade', (o) => o.value === g.value);
          doc = await choose(doc, 'semester', (o) => SEMESTER.test(norm(o.text)));
          const sel = findSelect(doc, 'subject');
          subjectsByGrade.set(g.value, sel ? realOptions(sel).map((o) => o.text) : []);
        }
        log('جاهز');
      } catch (e) {
        log(`تعذّرت قراءة المواد: ${e.message}`);
        for (const g of missing) {
          if (!subjectsByGrade.has(g.value)) panel.querySelector(`input[data-grade][value="${CSS.escape(g.value)}"]`).checked = false;
        }
      } finally {
        running = false; toggle();
      }
    }
    renderSubjects();
  }

  function renderSubjects() {
    const names = new Map();
    for (const g of checkedGrades()) for (const t of subjectsByGrade.get(g.value) || []) names.set(norm(t), t);
    subjectBox.replaceChildren(...[...names].map(([key, text]) => {
      const l = document.createElement('label');
      l.style.cssText = 'display:inline-block;width:49%;margin:2px 0;vertical-align:top';
      const i = document.createElement('input');
      i.type = 'checkbox'; i.checked = !unwanted.has(key); i.dataset.subject = key;
      i.addEventListener('change', () => { if (i.checked) unwanted.delete(key); else unwanted.add(key); });
      l.append(i, ` ${text}`);
      return l;
    }));
  }

  async function run(onlyOne) {
    const grades = checkedGrades();
    if (!grades.length) { log('اختر صفاً واحداً على الأقل'); return; }
    const wanted = EXAMS.filter((x, i) => panel.querySelector(`input[data-exam="${i}"]`).checked);
    if (!wanted.length) { log('اختر اختباراً واحداً على الأقل'); return; }
    const picked = new Set([...panel.querySelectorAll('input[data-subject]:checked')].map((i) => i.dataset.subject));
    if (!picked.size) { log('اختر مادة واحدة على الأقل'); return; }
    const perSection = panel.querySelector('input[data-per-section]').checked;
    running = true; stopped = false; toggle();
    logBox.textContent = '';
    let ok = 0; const failed = [];
    try {
      let doc = await freshDoc();
      for (const g of grades) {
        let subjects;
        try {
          doc = await choose(doc, 'grade', (o) => o.value === g.value);
          doc = await choose(doc, 'semester', (o) => SEMESTER.test(norm(o.text)));
          const sel = findSelect(doc, 'subject');
          subjects = sel ? realOptions(sel) : [];
          if (!subjects.length) throw new Error('لا توجد مواد في القائمة');
          subjects = subjects.filter((o) => picked.has(norm(o.text)));
        } catch (e) {
          if (e instanceof StopError) throw e;
          failed.push(g.text); log(`✗ ${g.text}: ${e.message}`);
          continue;
        }
        log(`${g.text}: ${subjects.length} مادة محددة`);
        for (const s of subjects) {
          let exams;
          try {
            doc = await choose(doc, 'subject', (o) => o.value === s.value);
            const sel = findSelect(doc, 'exam');
            const all = sel ? realOptions(sel) : [];
            exams = all.filter((o) => wanted.some((w) => w.test.test(norm(o.text))));
            for (const w of wanted) {
              if (!exams.some((o) => w.test.test(norm(o.text)))) log(`  تنبيه: لا يوجد «${w.label}» في ${s.text}`);
            }
            if (!exams.length) throw new Error(`لا يوجد اختبار مطابق. المتاح: ${all.map((o) => o.text).join('، ')}`);
          } catch (e) {
            if (e instanceof StopError) throw e;
            failed.push(s.text); log(`✗ ${g.text} - ${s.text}: ${e.message}`);
            continue;
          }
          for (const x of exams) {
            let sections;
            try {
              doc = await choose(doc, 'subject', (o) => o.value === s.value);
              doc = await choose(doc, 'exam', (o) => o.value === x.value);
              const sel = findSelect(doc, 'section');
              if (perSection) {
                sections = sel ? realOptions(sel) : [];
                if (!sections.length) throw new Error('لا توجد شعب في القائمة');
              } else {
                sections = [sel && options(sel).find((o) => /الكل/.test(norm(o.text)))];
                if (!sections[0]) throw new Error('خيار «الكل» غير موجود في الشعب');
              }
            } catch (e) {
              if (e instanceof StopError) throw e;
              const name = `${g.text} - ${s.text} - ${x.text}`;
              failed.push(name); log(`✗ ${name}: ${e.message}`);
              if (onlyOne) return;
              continue;
            }
            for (const c of sections) {
              const name = `${g.text} - ${perSection ? `شعبة ${c.text}` : 'كل الشعب'} - ${s.text} - ${x.text}`;
              try {
                doc = await choose(doc, 'section', (o) => o.value === c.value);
                doc = await choose(doc, 'type', (o) => /pdf/i.test(o.text));
                const r = await print(doc);
                save(r.file, `${name}.${r.ext}`);
                ok++; log(`✓ ${name}`);
              } catch (e) {
                if (e instanceof StopError) throw e;
                failed.push(name); log(`✗ ${name}: ${e.message}`);
              }
              if (onlyOne) return;
            }
          }
        }
      }
    } catch (e) {
      log(`توقف: ${e.message}`);
    } finally {
      running = false; toggle();
      log(`انتهى: ${ok} ملف، وتعذّر ${failed.length}`);
    }
  }

  // بنية الصفحة فقط: أسماء القوائم وخياراتها وزر الطباعة ومسارات الطلبات
  function diagnostics() {
    const btn = findPrint(document);
    return JSON.stringify({
      selects: [...document.querySelectorAll('select')].map((s) => {
        const c = s.closest('td,th');
        return {
          name: s.name, disabled: s.disabled, onchange: s.getAttribute('onchange'),
          label: c && c.previousElementSibling ? norm(c.previousElementSibling.textContent).slice(0, 40) : null,
          options: s.disabled ? s.options.length : options(s).slice(0, 40),
        };
      }),
      print: btn ? btn.outerHTML.slice(0, 600) : null,
      printCode: printSources(),
      after: clickablesAfterType(document).slice(0, 12).map((e) => e.outerHTML.slice(0, 300)),
      requests: trace.slice(-30),
      log: logBox.textContent.split('\n').slice(-30),
    }, null, 1);
  }

  // ---------- اللوحة ----------
  const panel = document.createElement('div');
  panel.dir = 'rtl';
  panel.dataset.marksPanel = '1';
  panel.style.cssText = 'display:none;position:fixed;bottom:56px;left:12px;z-index:2147483647;width:340px;max-height:calc(100vh - 68px);overflow:auto;box-sizing:border-box;background:#fff;color:#222;border:1px solid #2a8a94;border-radius:8px;padding:10px;font:14px Tahoma,sans-serif;box-shadow:0 2px 12px #0004;text-align:right';
  const title = document.createElement('b');
  title.textContent = 'تنزيل كشوفات الفصل الأول';
  const gradeBox = document.createElement('div');
  gradeBox.style.margin = '8px 0';
  const examBox = document.createElement('div');
  examBox.style.margin = '8px 0';
  EXAMS.forEach((x, n) => {
    const l = document.createElement('label');
    l.style.cssText = 'display:block;margin:3px 0';
    const i = document.createElement('input');
    i.type = 'checkbox'; i.checked = true; i.dataset.exam = String(n);
    l.append(i, ` ${x.label}`);
    examBox.append(l);
  });
  const sectionLabel = document.createElement('label');
  sectionLabel.style.cssText = 'display:block;margin:8px 0';
  const sectionInput = document.createElement('input');
  sectionInput.type = 'checkbox'; sectionInput.checked = true; sectionInput.dataset.perSection = '1';
  sectionLabel.append(sectionInput, ' كشف منفصل لكل شعبة');
  const logBox = document.createElement('div');
  logBox.style.cssText = 'white-space:pre-wrap;max-height:190px;overflow:auto;margin-top:8px;font-size:12px;user-select:text';
  const log = (t) => { logBox.textContent += (logBox.textContent ? '\n' : '') + t; logBox.scrollTop = logBox.scrollHeight; };
  const button = (text, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.style.cssText = 'margin:2px;padding:4px 8px;cursor:pointer';
    b.addEventListener('click', fn);
    return b;
  };
  const one = button('تجربة ملف واحد', () => run(true));
  const all = button('تنزيل الكل', () => run(false));
  const stop = button('إيقاف', () => { stopped = true; });
  const diag = button('نسخ التشخيص', async () => {
    const text = diagnostics();
    try { await navigator.clipboard.writeText(text); log('نُسخ التشخيص'); }
    catch (e) { log(text); }
  });
  const allSubjects = (on) => {
    for (const i of panel.querySelectorAll('input[data-subject]')) {
      i.checked = on;
      if (on) unwanted.delete(i.dataset.subject); else unwanted.add(i.dataset.subject);
    }
  };
  const subjectHead = document.createElement('div');
  subjectHead.append('المواد: ', button('تحديد الكل', () => allSubjects(true)), button('إلغاء الكل', () => allSubjects(false)));
  const subjectBox = document.createElement('div');
  subjectBox.style.fontSize = '13px';
  // اللوحة مخفية حتى يضغط المستخدم هذا الزر، ولا يُرسل أي طلب للبوابة قبل ذلك
  const opener = document.createElement('button');
  opener.type = 'button'; opener.dir = 'rtl'; opener.dataset.marksPanel = 'opener';
  opener.style.cssText = 'position:fixed;bottom:12px;left:12px;z-index:2147483647;padding:8px 14px;border:0;border-radius:8px;background:#1f6f78;color:#fff;font:bold 14px Tahoma,sans-serif;cursor:pointer;box-shadow:0 2px 8px #0004';
  let opened = false;
  opener.addEventListener('click', () => {
    const show = panel.style.display === 'none';
    panel.style.display = show ? 'block' : 'none';
    toggle();
    if (show && !opened) { opened = true; loadSubjects(); }
  });
  function toggle() {
    opener.textContent = `${panel.style.display === 'none' ? 'تنزيل الكشوفات' : 'إخفاء اللوحة'}${running ? ' (يعمل…)' : ''}`;
    one.disabled = all.disabled = running; stop.disabled = !running;
    for (const i of gradeBox.querySelectorAll('input')) i.disabled = running;
  }

  const gradeSel = findSelect(document, 'grade');
  if (gradeSel) {
    for (const o of realOptions(gradeSel)) {
      const l = document.createElement('label');
      l.style.cssText = 'display:inline-block;margin-left:10px';
      const i = document.createElement('input');
      i.type = 'checkbox'; i.value = o.value; i.dataset.grade = o.text; i.checked = o.value === gradeSel.value;
      i.addEventListener('change', loadSubjects);
      l.append(i, ` ${o.text}`);
      gradeBox.append(l);
    }
  }
  panel.append(title, gradeBox, subjectHead, subjectBox, examBox, sectionLabel, one, all, stop, diag, logBox);
  localStorage.removeItem('marksSheetLink'); // مفتاح الرصد المباشر من الإصدار 2.0، لم يعد مستعملاً
  document.body.append(panel, opener);
  toggle();
  // مواد الصف الظاهر موجودة في الصفحة، فلا حاجة لطلبها
  const liveTerm = findSelect(document, 'semester');
  const liveSubject = findSelect(document, 'subject');
  if (gradeSel && liveSubject && liveTerm && liveTerm.selectedOptions[0]
    && SEMESTER.test(norm(liveTerm.selectedOptions[0].text)) && realOptions(liveSubject).length) {
    subjectsByGrade.set(gradeSel.value, realOptions(liveSubject).map((o) => o.text));
  }

  // ---------- التنزيل التلقائي ----------
  // رابط الصفحة مع ‎#auto=1&grade=السابع&subject=العلوم&exam=مستمر&section=5‎ ينزّل هذه الكشوفات وحدها.
  // section اختياري ويقبل عدة شعب مفصولة بفاصلة. النتيجة تظهر في عنوان النافذة.
  const digits = (s) => s.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  const lastNumber = (s) => (digits(s).match(/\d+/g) || []).pop();

  async function autoRun(q) {
    const want = { grade: norm(q.get('grade')), subject: norm(q.get('subject')), exam: norm(q.get('exam')) };
    const wantedSections = digits(q.get('section') || '').split(',').map((s) => s.trim()).filter(Boolean);
    const pick = (sel, name, test) => {
      const all = sel ? realOptions(sel) : [];
      const hit = all.filter(test);
      if (hit.length !== 1) throw new Error(`${name}: ${hit.length ? 'أكثر من خيار مطابق' : 'غير موجود'}. المتاح: ${all.map((o) => o.text).join('، ') || 'لا شيء'}`);
      return hit[0];
    };
    const isGrade = (o) => norm(o.text) === want.grade || norm(o.text) === `الصف ${want.grade}`;
    let ok = 0; let bad = 0;
    running = true; stopped = false; panel.style.display = 'block'; opened = true; toggle();
    document.title = 'جارٍ التنزيل التلقائي';
    try {
      if (!want.grade || !want.subject || !want.exam) throw new Error('الرابط ناقص');
      let doc = await freshDoc();
      // قد تفتح الصفحة على مرحلة لا تضم الصف المطلوب
      const stage = findSelect(doc, 'المرحلة');
      const hasGrade = (d) => { const s = findSelect(d, 'grade'); return s && realOptions(s).some(isGrade); };
      for (const o of stage && !stage.disabled ? realOptions(stage) : []) {
        if (hasGrade(doc)) break;
        doc = await choose(doc, 'المرحلة', (x) => x.value === o.value);
      }
      const g = pick(findSelect(doc, 'grade'), 'الصف', isGrade);
      doc = await choose(doc, 'grade', (o) => o.value === g.value);
      doc = await choose(doc, 'semester', (o) => SEMESTER.test(norm(o.text)));
      const s = pick(findSelect(doc, 'subject'), 'المادة', (o) => norm(o.text) === want.subject);
      doc = await choose(doc, 'subject', (o) => o.value === s.value);
      const x = pick(findSelect(doc, 'exam'), 'الاختبار', (o) => norm(o.text).includes(want.exam));
      doc = await choose(doc, 'exam', (o) => o.value === x.value);
      const sel = findSelect(doc, 'section');
      const sections = wantedSections.length
        ? wantedSections.map((n) => pick(sel, `الشعبة ${n}`, (o) => lastNumber(o.text) === n))
        : (sel ? realOptions(sel) : []);
      if (!sections.length) throw new Error('لا توجد شعب في القائمة');
      for (const c of sections) {
        const name = `${g.text} - شعبة ${c.text} - ${s.text} - ${x.text}`;
        try {
          doc = await choose(doc, 'section', (o) => o.value === c.value);
          doc = await choose(doc, 'type', (o) => /pdf/i.test(o.text));
          const r = await print(doc);
          save(r.file, `${name}.${r.ext}`);
          ok++; log(`✓ ${name}`);
        } catch (e) {
          if (e instanceof StopError) throw e;
          bad++; log(`✗ ${name}: ${e.message}`);
          document.title = `تعذّر: ${e.message}`;
        }
      }
      if (!bad) document.title = `تم التنزيل: ${ok} كشف`;
    } catch (e) {
      log(`توقف: ${e.message}`);
      document.title = `تعذّر: ${e.message}`;
    } finally {
      running = false; toggle();
    }
  }

  const auto = new URLSearchParams(location.hash.slice(1));
  if (auto.get('auto') === '1') {
    history.replaceState(null, '', location.pathname + location.search); // حتى لا يتكرر عند تحديث الصفحة
    autoRun(auto);
  }
  if (!gradeSel) log('لم أجد قائمة «الصف». اضغط «نسخ التشخيص» وأرسله إلى Claude');
})();
  }

  // ٥) فحص الرصد — الاعتماد الداخلي (ونافذة التقارير re.moe.gov.om)
  if (/SchoolInternalApproval\.aspx/i.test(P) || /re\.moe\.gov\.om$/i.test(location.hostname)) {
(function () {
  'use strict';
  var WIN = 'hmdRpt';
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function T(e) { return (e && (e.innerText || e.textContent || e.value) || '').replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* =====================================================================
     Part 1: runs inside the report window opened by the tool.
     Reads every page of the report and sends back counts per section.
     ===================================================================== */
  if (/re\.moe\.gov\.om$/i.test(location.hostname)) {
    if (window.name !== WIN || !window.opener) return; // normal manual viewing: do nothing
    var fileId = new URLSearchParams(location.search).get('FileID') || '';

    function docsOf(d) {
      var out = [d];
      [].forEach.call(d.querySelectorAll('iframe,frame'), function (f) { try { if (f.contentDocument) out = out.concat(docsOf(f.contentDocument)); } catch (e) {} });
      return out;
    }
    function texts() {
      var out = [];
      docsOf(document).forEach(function (dd) {
        if (!dd.body) return;
        var w = dd.createTreeWalker(dd.body, NodeFilter.SHOW_TEXT), n;
        while ((n = w.nextNode())) {
          var p = n.parentNode && n.parentNode.nodeName;
          if (p === 'SCRIPT' || p === 'STYLE' || p === 'OPTION') continue;
          var t = n.nodeValue.replace(/\s+/g, ' ').trim();
          if (t) out.push(t);
        }
      });
      return out;
    }
    function findNext() {
      var all = [];
      docsOf(document).forEach(function (dd) { all = all.concat([].slice.call(dd.querySelectorAll('[title],[alt],[aria-label]'))); });
      return all.filter(function (e) {
        var s = (e.getAttribute('title') || '') + ' ' + (e.getAttribute('alt') || '') + ' ' + (e.getAttribute('aria-label') || '');
        return /next page|الصفحة التالية/i.test(s) && !/disabled/i.test((e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className) || '');
      })[0];
    }
    var JUNK = /طبع|بواسطة|المستخدم|حقوق|صفحة|رقم الصفحة|وزارة|سلطنة|المديري|محافظ|التاريخ|الساعة|العام الدراس|كشف|الفصل الدراس|الاختبار|المادة|الصف|Main Report|SAP|Crystal/i;
    function rowsOf(items, seen, counts) {
      var start = -1, k;
      for (k = 0; k < items.length; k++) if (items[k].indexOf('اسم الطالب') >= 0 || /^الشعب/.test(items[k])) start = k + 1;
      if (start < 0) return;
      var pend = null, last = null;
      for (k = start; k < items.length; k++) {
        var x = items[k];
        if (/^الشعب|^اسم الطالب/.test(x)) continue;
        if (/^\d{1,2}$/.test(x)) { if (last && last.open) { last.sec = x; last.open = false; add(last); } else pend = x; continue; }
        if (/[؀-ۿ]/.test(x) && x.split(' ').length >= 2 && x.length < 70 && !JUNK.test(x)) {
          last = { name: x, sec: pend || '', open: !pend }; pend = null;
          if (!last.open) add(last);
        }
      }
      function add(r) { var key = r.name + '|' + r.sec; if (seen[key]) return; seen[key] = 1; counts[r.sec] = (counts[r.sec] || 0) + 1; }
    }
    (async function () {
      var t0 = Date.now();
      while (Date.now() - t0 < 45000) { await sleep(700); if (/اسم الطالب/.test(texts().join(' '))) break; }
      var seen = {}, counts = {}, last = '', first = null, pages = 0;
      for (var pg = 0; pg < 60; pg++) {
        await sleep(800);
        var items = texts(), sig = items.join('|');
        if (!items.length || sig === last) break;
        if (!first) first = items.slice(0, 300);
        last = sig; pages++;
        rowsOf(items, seen, counts);
        var nx = findNext();
        if (!nx) break;
        (nx.closest('a,button,[onclick]') || nx).click();
        var t1 = Date.now();
        while (Date.now() - t1 < 12000) { await sleep(500); if (texts().join('|') !== last) break; }
      }
      var total = Object.keys(counts).reduce(function (a, k) { return a + counts[k]; }, 0);
      window.opener.postMessage({ hmd: 'report', fileId: fileId, counts: counts, total: total, pages: pages, sample: total ? null : first }, '*');
      setTimeout(function () { try { window.close(); } catch (e) {} }, 20000);
    })();
    return;
  }

  /* =====================================================================
     Part 2: runs on the ministry approval page. Adds the floating icon.
     ===================================================================== */
  if (window.top !== window.self) return;   // لا يعمل داخل إطار شاشة التخفيض (iframe) في الصفحة نفسها
  var RED = '#7b1c26', CREAM = '#fbf5ea', BD = '#ecdcc0', GREEN = '#1e7d34', MISS = '#b3261e', AMBER = '#b07a00';
  var SKEY = 'hmdBatchV1';
  var NOTE1 = 'الأرقام الحمراء: عدد الطلبة الذين لم تُرصد لهم درجة أو عبارات وصفية.';
  var NOTE2 = 'علامة ✓: الشعبة مكتملة (تم الرصد لجميع طلبتها).';
  var LBL = { wait: ['—', '#999'], run: ['جارٍ الفحص…', AMBER], missing: ['', MISS], done: ['تم اعتمادها ✓', GREEN], already: ['تم اعتمادها ✓', GREEN], manual: ['تحتاج إجراء يدوي', AMBER], error: ['خطأ', MISS], skip: ['لم تُحدَّد', '#999'] };

  function load() { try { return JSON.parse(sessionStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } }
  function save(st) { try { sessionStorage.setItem(SKEY, JSON.stringify(st)); } catch (e) {} }
  function clearState() { try { sessionStorage.removeItem(SKEY); } catch (e) {} }
  var leaving = false;
  window.addEventListener('beforeunload', function () { leaving = true; });

  function norm(t) { return String(t || '').replace(/\s+/g, ' ').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim(); }
  function selEl(label) {
    var tds = document.querySelectorAll('td,th');
    for (var i = 0; i < tds.length; i++) {
      if (T(tds[i]) === label) {
        var n = tds[i].nextElementSibling, s = n && n.querySelector('select');
        if (s) return s;
      }
    }
    return null;
  }
  function sel(label) { var s = selEl(label); return s && s.selectedIndex >= 0 ? T(s.options[s.selectedIndex]) : ''; }
  function setByText(s, text) {
    for (var i = 0; i < s.options.length; i++) {
      if (norm(T(s.options[i])) === norm(text)) {
        if (s.selectedIndex === i) return 'same';
        s.selectedIndex = i;
        s.dispatchEvent(new Event('change', { bubbles: true }));
        return 'changed';
      }
    }
    return 'missing';
  }
  function gradeOptions() {
    var s = selEl('الصف');
    if (!s) return [];
    return [].slice.call(s.options).filter(function (o) {
      var t = T(o);
      return t && o.value !== '' && o.value !== '-1' && !/اختر|^-+$|الكل/.test(t);
    }).map(function (o) { return T(o); });
  }
  function showBtn() {
    return document.getElementById('ctl00_applicationPageContentPlaceHolder_btnShow') ||
      [].slice.call(document.querySelectorAll('input,button,a')).filter(function (e) { return T(e) === 'عرض'; })[0];
  }
  function readSubjects() {
    return [].slice.call(document.querySelectorAll('a[SbjGrdTrmExmID]')).map(function (a) {
      var tr = a.closest('tr'), cells = tr ? [].slice.call(tr.cells) : [];
      var m = (a.getAttribute('onclick') || '').match(/CallClient\(\s*['"]([^'"]+)['"]/);
      var pending = T(a) === 'اعتمد النتيجة' && a.getAttribute('Approved') !== '1';
      return { name: cells.length ? T(cells[0]) : 'مادة', arg: m ? m[1] : null, pending: pending, status: pending ? 'wait' : 'already', counts: {}, total: 0, msgs: [] };
    });
  }

  // ---------- اختيار المواد (منذ ٢٢/١٢/٢٠٢٦ بطلب المستخدم) ----------
  // تُحفظ المواد غير المحددة (skip) بأسمائها، فالمادة غير الموجودة في القائمة (في صف آخر) تُفحص.
  function pickedSkip() {
    if (!P) return [];
    return [].slice.call(P.querySelectorAll('.hs')).filter(function (c) { return !c.checked; }).map(function (c) { return norm(c.value); });
  }
  function applySkip(subjects, skip) {
    if (!skip || !skip.length) return;
    subjects.forEach(function (s) {
      if (s.pending && s.status === 'wait' && skip.indexOf(norm(s.name)) > -1) { s.pending = false; s.status = 'skip'; }
    });
  }
  function subjPicker() {
    var subs = readSubjects();
    if (!subs.length) return '<div style="margin:10px 0 4px;color:#777;font-size:13px">لتظهر المواد هنا: اختر الصف والاختبار في الصفحة واضغط «عرض»، ثم افتح «فحص الرصد».</div>';
    var pend = subs.filter(function (x) { return x.pending; });
    var h = '<div style="margin:12px 0 4px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b>المواد التي تحتاج اعتمادًا (' + pend.length + '):</b>' +
      (pend.length ? '<a href="#" id="hsAll" style="font-size:13px;color:' + RED + '">تحديد الكل</a><a href="#" id="hsNone" style="font-size:13px;color:' + RED + '">إلغاء التحديد</a>' : '') + '</div>';
    if (!pend.length) h += '<div style="color:' + GREEN + ';font-weight:bold">كل مواد هذا الصف معتمدة ✓</div>';
    h += '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 4px">' + sortSubj(subs.map(function (x) { return x.name; })).map(function (n, i) {
      var x = subs.filter(function (y) { return y.name === n; })[0];
      if (!x.pending) return '<span style="background:#eef6ef;border:1px solid #cfe5d3;border-radius:20px;padding:6px 14px;color:' + GREEN + ';font-size:13px">' + esc(n) + ' ✓ معتمدة</span>';
      return '<label style="background:' + CREAM + ';border:1px solid ' + BD + ';border-radius:20px;padding:6px 14px;cursor:pointer"><input type="checkbox" class="hs" value="' + esc(n) + '" checked> ' + esc(n) + '</label>';
    }).join('') + '</div>';
    return h + '<div style="font-size:12px;color:#777">في «فحص كل الصفوف» تُطبَّق المواد غير المحددة على كل الصفوف، وأي مادة غير موجودة هنا تُفحص.</div>';
  }

  // ---------- talking to the server ----------
  var rptWin = null, DIAG = [];
  function callback(arg) {
    return new Promise(function (resolve, reject) {
      var fin = false, tm = setTimeout(function () { if (!fin) { fin = true; reject(new Error('انتهت مهلة ردّ الموقع')); } }, 60000);
      WebForm_DoCallback('__Page', arg,
        function (v) { if (!fin) { fin = true; clearTimeout(tm); resolve(String(v)); } }, '',
        function (e) { if (!fin) { fin = true; clearTimeout(tm); reject(new Error('خطأ من الموقع: ' + e)); } }, true);
    });
  }
  function waitReport(fileId) {
    return new Promise(function (resolve, reject) {
      var tm = setTimeout(function () { window.removeEventListener('message', on); reject(new Error('لم يصل ردّ من نافذة التقرير')); }, 90000);
      function on(ev) {
        var d = ev.data;
        if (!d || d.hmd !== 'report' || d.fileId !== fileId) return;
        clearTimeout(tm); window.removeEventListener('message', on); resolve(d);
      }
      window.addEventListener('message', on);
    });
  }
  var KINDS = { MarksNotFound: '', NoCommitteeFound: 'قرار لجنة الضوابط غير محدد لبعض الطلبة', NoLearningPlanFound: 'لم تُدخل خطة علاجية لبعض الطلبة' };

  async function check(s) {
    var d = { subject: s.name };
    if (DIAG.length < 6) DIAG.push(d);
    if (!s.arg) { s.status = 'error'; s.msgs.push('لم أجد رقم المادة'); return; }
    var v = await callback(s.arg);
    d.callback = v.slice(0, 600);
    var kind = v.split('_')[0];
    if (KINDS.hasOwnProperty(kind)) {
      if (KINDS[kind]) s.msgs.push(KINDS[kind]);
      var url = v.substring(kind.length + 1);
      var fileId = new URL(url, location.href).searchParams.get('FileID') || '';
      var w = null;
      try { w = window.open(url, WIN, 'width=520,height=420,left=0,top=0'); } catch (e) {}
      try { window.focus(); } catch (e) {}
      if (!w) { var err = new Error('blocked'); err.blocked = true; throw err; }
      rptWin = w;
      var r = await waitReport(fileId);
      d.pages = r.pages; d.sample = r.sample;
      s.counts = r.counts; s.total = r.total;
      s.status = r.total ? 'missing' : 'error';
      if (!r.total) s.msgs.push('فُتح التقرير لكن لم أستطع عدّ الطلبة');
      return;
    }
    if (kind === 'ExternallyApproved') { s.status = 'already'; return; }
    if (kind === 'ViewReductionDetails') {
      // طلبة لديهم قرار تخفيض درجات: تُفتح شاشة «الطلبة المخفضون» ويُضغط «حفظ» ثم يُعاد الاعتماد
      var res = await reduce(s);
      if (res === 'reload') { var er = new Error('reload'); er.reload = true; throw er; }
      if (res === 'saved') { s.status = 'done'; return; }
      if (res === true) return check(s);
      s.status = 'manual'; s.msgs.push('تفاصيل التخفيض — تعذّر الحفظ تلقائيًا، اعتمدها يدويًا'); return;
    }
    if (/^(IntegrationErrorWithWorkFlow|NotApprovedResults|ExternalApprovalRequest)$/.test(kind)) { s.status = 'manual'; s.msgs.push(v.split('_').slice(1).join('_') || kind); return; }
    if (/<table/i.test(v)) {
      s.status = 'done';
      var g = document.getElementById('ctl00_applicationPageContentPlaceHolder_schoolApprovalsGridView');
      if (g) { try { g.parentNode.innerHTML = v; } catch (e) {} }
      return;
    }
    s.status = 'manual'; s.msgs.push(v.slice(0, 200));
  }
  async function runSubjects(subjects, onUpdate) {
    for (var i = 0; i < subjects.length; i++) {
      var s = subjects[i];
      if (!s.pending || s.status === 'done' || s.status === 'already' || s.status === 'missing') continue;
      s.status = 'run'; s.counts = {}; s.total = 0; s.msgs = []; onUpdate();
      try { await check(s); }
      catch (e) {
        if (e && e.blocked) { s.status = 'wait'; onUpdate(); throw e; }
        if (e && e.reload) { s.status = 'wait'; throw e; }
        s.status = 'error'; s.msgs.push(String(e.message || e));
      }
      onUpdate();
      await sleep(400);
    }
  }
  function closeReport() { try { if (rptWin && !rptWin.closed) rptWin.close(); } catch (e) {} }

  // ---------- قرار تخفيض الدرجات (ViewReductionDetails) ----------
  // تُفتح الشاشة بالضغط الحقيقي على «اعتمد النتيجة» للمادة، ثم يُضغط «حفظ» تحت «الطلبة المخفضون»
  // وتُقبل رسائل التأكيد، ثم تُفحص المادة مرة أخرى فتُعتمد. محاولة واحدة لكل مادة (hmdReduceV1).
  var RKEY = 'hmdReduceV1';
  // قبل أي ضغطة قد تعيد تحميل الصفحة تُحفظ حالة الفحص (RL.save) حتى يُكمل بعد التحميل، وتُلغى إن لم يحدث (RL.undo)
  var RL = { save: null, undo: null };
  function rlSave() { try { if (RL.save) RL.save(); } catch (e) {} }
  function rlUndo() { try { if (RL.undo) RL.undo(); } catch (e) {} }
  function rload() { try { var r = JSON.parse(sessionStorage.getItem(RKEY) || 'null'); return r && Date.now() - (r.at || 0) < 30 * 60000 ? r : null; } catch (e) { return null; } }
  function rsave(r) { try { if (r) { r.at = Date.now(); sessionStorage.setItem(RKEY, JSON.stringify(r)); } else sessionStorage.removeItem(RKEY); } catch (e) {} }
  function vis(e) {
    if (!e || (P && P.contains(e)) || (typeof fab !== 'undefined' && e === fab)) return false;
    var w = e.ownerDocument && e.ownerDocument.defaultView;
    if (!w || !e.isConnected) return false;
    var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && w.getComputedStyle(e).visibility !== 'hidden';
  }
  // شاشة التخفيض تُفتح في نافذة jQuery UI داخلها إطار (iframe) من الموقع نفسه، فيُبحث في الصفحة وفي إطاراتها الظاهرة
  function docs() {
    var out = [document];
    for (var i = 0; i < out.length; i++) {
      [].forEach.call(out[i].querySelectorAll('iframe,frame'), function (f) {
        try { var d = f.contentDocument; if (d && d.body && out.indexOf(d) < 0 && vis(f)) out.push(d); } catch (e) {}
      });
    }
    return out;
  }
  function qsa(sel) { var r = []; docs().forEach(function (d) { r = r.concat([].slice.call(d.querySelectorAll(sel))); }); return r; }
  // زرا «حفظ» و«إلغاء» في شاشة التخفيض صورتان قد لا تحملان نصًا، والعناوين نفسها صور؛
  // لذلك يُبحث بالنص/الصورة/المعرّف، ثم بالأزرار التي ظهرت بعد فتح الشاشة (before)، ويُستبعد الإلغاء والتنقل بين الصفحات.
  function clickables() {
    return qsa('input[type=image],input[type=submit],input[type=button],button,a,img').filter(vis)
      .map(function (e) { return e.tagName === 'IMG' && e.closest('a,button') ? e.closest('a,button') : e; })
      .filter(function (e, i, arr) { return arr.indexOf(e) === i; });
  }
  function attrs(e) { return ((e.getAttribute('src') || '') + ' ' + (e.id || '') + ' ' + (e.name || '') + ' ' + (e.getAttribute('onclick') || '') + ' ' + (e.getAttribute('href') || '') + ' ' + (e.className || '')).toLowerCase(); }
  function label(e) { return norm(e.value || e.title || e.alt || T(e) || ((e.querySelector && e.querySelector('img')) ? e.querySelector('img').alt : '')); }
  function isSave(e) { return label(e) === 'حفظ' || /save|hefz|hifz|hfz/.test(attrs(e)); }
  function isOther(e) {
    var r = e.getBoundingClientRect();
    return /الغاء|رجوع|اغلاق|عرض|بحث/.test(label(e)) || /cancel|close|back|clear|reset|first|last|next|prev|page|arrow|btnshow|show/.test(attrs(e)) || r.width < 36;
  }
  function reduceSaveBtn(before) {
    var all = clickables(), fresh = before ? all.filter(function (e) { return before.indexOf(e) < 0; }) : all;
    var s1 = fresh.filter(isSave)[0];
    if (s1) return s1;
    var head = qsa('td,th,span,div,b,p,font,img').filter(function (e) {
      return /الطلبه المخفضون|الطلبه المخفضين|تفاصيل التخفيض/.test(norm(T(e) || e.alt || e.title)) && !e.querySelector('td,div,table') && vis(e);
    })[0];
    if (!before && !head) return null;
    var pool = (before ? fresh : all).filter(function (e) { return /^(INPUT|BUTTON|A)$/.test(e.tagName) && !isOther(e); });
    if (head) pool = pool.filter(function (e) { return head.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING; });
    if (!pool.length) return null;
    // «حفظ» يسار «إلغاء» في الشاشة: الأقرب إلى اليسار
    pool.sort(function (x, y) { return x.getBoundingClientRect().left - y.getBoundingClientRect().left; });
    return pool[0];
  }
  function diagReduce(tag, before) {
    try {
      var all = clickables(), fresh = before ? all.filter(function (e) { return before.indexOf(e) < 0; }) : all;
      DIAG.push({ reduce: tag, fresh: fresh.slice(0, 25).map(function (e) { var r = e.getBoundingClientRect(); return Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' ' + e.outerHTML.slice(0, 260); }) });
    } catch (e) {}
  }
  async function okDlg() {
    for (var i = 0; i < 4 && !leaving; i++) {
      await sleep(1200);
      var b = qsa('input[type=button],input[type=submit],button,a,span,div').filter(function (x) {
        if (!vis(x)) return false;
        var t = norm(x.value || T(x));
        return /^(نعم|موافق|تاكيد|ok)$/i.test(t) && !x.querySelector('input,button,a');
      })[0];
      if (!b) return;
      b.click();
    }
  }
  async function clickReduceSave(b) {
    var r = rload() || { tries: {} };
    r.step = 'saved'; rsave(r);
    docs().forEach(function (d) { try { var w = d.defaultView; w.confirm = function () { return true; }; w.alert = function (m) { DIAG.push({ alert: String(m).slice(0, 200) }); }; } catch (e) {} });
    var oldDoc = b.ownerDocument, frame = null;
    [].forEach.call(document.querySelectorAll('iframe,frame'), function (f) { try { if (f.contentDocument === oldDoc) frame = f; } catch (e) {} });
    rlSave();
    b.click();
    // انتظر حتى يكتمل الحفظ فعلًا (يُعاد تحميل الإطار أو تُغلق النافذة)، حتى ٩٠ ثانية؛ إغلاقها قبل ذلك يلغي الحفظ
    var saved = false;
    for (var i = 0; i < 180 && !leaving; i++) {
      await sleep(500);
      if (frame) {
        if (!frame.isConnected || !vis(frame)) { saved = true; break; }
        var cd = null; try { cd = frame.contentDocument; } catch (e) {}
        if (cd && cd !== oldDoc && cd.readyState === 'complete' && cd.body) { saved = true; break; }
      } else if (!vis(b)) { saved = true; break; }
    }
    if (leaving) return 'reload';
    try { DIAG.push({ afterSave: saved, frame: frame && frame.isConnected && frame.contentDocument && frame.contentDocument.body ? T(frame.contentDocument.body).slice(0, 300) : '' }); } catch (e) {}
    await sleep(1500);
    await okDlg();
    // أغلق نافذة التفاصيل إن بقيت مفتوحة ثم يُعاد فحص المادة
    [].slice.call(document.querySelectorAll('.ui-dialog-titlebar-close')).filter(vis).forEach(function (x) { try { x.click(); } catch (e) {} });
    await sleep(800);
    rlUndo();
    r = rload() || r; r.step = null; rsave(r);
    // ظهور شاشة التخفيض يعني أن كل طلبة الشعب رُصدوا، والحفظ فيها يعتمد المادة تلقائيًا (بإفادة المستخدم)
    return saved ? 'saved' : true;
  }
  async function reduce(s) {
    var a = [].slice.call(document.querySelectorAll('a[SbjGrdTrmExmID]')).filter(function (x) { return s.arg && (x.getAttribute('onclick') || '').indexOf(s.arg) > -1; })[0];
    if (!a) return false;
    var r = rload() || { tries: {} }, k = sel('الصف') + '|' + s.name;
    r.tries = r.tries || {};
    if (r.tries[k]) return false;
    r.tries[k] = 1; r.step = 'open'; rsave(r);
    var before = clickables();
    rlSave();
    a.click();
    var b = null;
    for (var i = 0; i < 40 && !leaving; i++) { await sleep(500); b = reduceSaveBtn(before); if (b) { await sleep(600); b = reduceSaveBtn(before) || b; break; } }
    if (leaving) return 'reload';
    diagReduce(b ? 'found ' + b.outerHTML.slice(0, 200) : 'notfound', before);
    if (!b) { rlUndo(); r = rload() || r; r.step = null; rsave(r); return false; }
    return clickReduceSave(b);
  }

  // ---------- view model ----------
  // view = { results: [{grade, subjects, error}], current: entry|null, mode: 'idle'|'single'|'batch'|'paused'|'done', progress: '' }
  var view = { results: [], current: null, mode: 'idle', progress: '', multi: false };

  function secKeys(subjects) {
    var k = {};
    subjects.forEach(function (s) { Object.keys(s.counts || {}).forEach(function (x) { if (/^\d+$/.test(x)) k[x] = 1; }); });
    return Object.keys(k).sort(function (a, b) { return a - b; });
  }
  function rowLabel(s) { return LBL[s.status][0] + (s.msgs && s.msgs.length && (s.status === 'manual' || s.status === 'error') ? ' — ' + s.msgs.join(' | ') : ''); }
  function finishedRows(e) { return e.subjects.filter(function (s) { return s.status !== 'wait' && s.status !== 'run'; }); }

  function gradeTable(e) {
    if (e.error) return '<div style="padding:10px;border:1px solid ' + BD + ';color:' + MISS + ';font-weight:bold">' + esc(e.error) + '</div>';
    var rows = finishedRows(e), keys = secKeys(e.subjects);
    if (!rows.length) return '<div style="padding:8px 0;color:#777">' + (e.subjects.length ? 'لم يكتمل فحص أي مادة بعد.' : 'لا توجد مواد لهذا الصف.') + '</div>';
    var th = 'padding:7px 8px;border:1px solid ' + BD + ';background:' + RED + ';color:#fff;font-size:13px;white-space:nowrap';
    var td = 'padding:7px 8px;border:1px solid ' + BD + ';text-align:center;font-size:14px;font-variant-numeric:tabular-nums';
    var span = Math.max(keys.length, 1);
    var h = '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;background:#fff"><tr><th style="' + th + '">المادة</th>' +
      (keys.length ? keys.map(function (k) { return '<th style="' + th + '">شعبة ' + esc(k) + '</th>'; }).join('') : '<th style="' + th + '">الحالة</th>') + '</tr>';
    var colTot = {}, anyMiss = false;
    rows.forEach(function (s) {
      h += '<tr><td style="' + td + ';text-align:right;font-weight:bold;white-space:nowrap">' + esc(s.name) + '</td>';
      if (s.status === 'missing') {
        anyMiss = true;
        h += keys.map(function (k) { var v = s.counts[k] || 0; colTot[k] = (colTot[k] || 0) + v; return '<td style="' + td + ';font-weight:bold;color:' + (v ? MISS : GREEN) + '">' + (v || '✓') + '</td>'; }).join('');
      } else {
        h += '<td colspan="' + span + '" style="' + td + ';color:' + LBL[s.status][1] + ';font-weight:bold">' + esc(rowLabel(s)) + '</td>';
      }
      h += '</tr>';
    });
    if (anyMiss && keys.length) {
      h += '<tr style="background:' + CREAM + '"><td style="' + td + ';text-align:right;font-weight:bold">المجموع</td>' +
        keys.map(function (k) { return '<td style="' + td + ';font-weight:bold">' + (colTot[k] || 0) + '</td>'; }).join('') + '</tr>';
    }
    return h + '</table></div>';
  }

  // Number of sections per grade, used so that a section with no missing students still gets its row.
  // A grade not listed here uses the highest section number found in the ministry reports.
  var SECTIONS = { 'السابع': 8, 'العاشر': 15 };
  var NOTE3 = '«معتمدة»: تم اعتماد نتيجة المادة لهذا الصف.';
  function shortGrade(g) { return String(g).replace(/^ال/, ''); }
  function gradeSecs(e) {
    var max = 0;
    Object.keys(SECTIONS).forEach(function (k) { if (norm(k) === norm(e.grade)) max = SECTIONS[k]; });
    e.subjects.forEach(function (s) { Object.keys(s.counts || {}).forEach(function (x) { if (/^\d+$/.test(x)) max = Math.max(max, +x); }); });
    var out = []; for (var i = 1; i <= max; i++) out.push(String(i));
    return out;
  }
  // ترتيب المواد كما في تقرير «متابعة رصد الدرجات» في بوابة المعلم (AP_SO)، بأسماء الوزارة البديلة
  var SUBJ_ORDER = [['التربيه الاسلاميه'], ['اللغه العربيه'], ['اللغه الانجليزيه'], ['الرياضيات'], ['العلوم'], ['الاحياء'], ['الفيزياء'], ['الكيمياء'],
    ['الدراسات الاجتماعيه'], ['الرياضه المدرسيه', 'التربيه البدنيه'], ['الفنون التشكيليه', 'الفنون البصريه'], ['المهارات الموسيقيه', 'الفنون الموسيقيه'],
    ['تقنيه المعلومات'], ['المهارات الحياتيه']];
  function subjRank(name) {
    var n = norm(name);
    for (var i = 0; i < SUBJ_ORDER.length; i++) for (var j = 0; j < SUBJ_ORDER[i].length; j++) if (n.indexOf(SUBJ_ORDER[i][j]) > -1) return i;
    return 99;
  }
  function sortSubj(cols) {
    return cols.map(function (c, i) { return { c: c, i: i, r: subjRank(c) }; })
      .sort(function (a, b) { return a.r - b.r || a.i - b.i; }).map(function (x) { return x.c; });
  }
  // one table: rows = classes (سابع 1 … عاشر 15), columns = subjects
  function pivot(entries) {
    var cols = [], seen = {};
    entries.forEach(function (e) { e.subjects.forEach(function (s) { if (!seen[s.name]) { seen[s.name] = 1; cols.push(s.name); } }); });
    cols = sortSubj(cols);
    var rows = [], tot = cols.map(function () { return 0; }), anyMiss = false, problems = [];
    entries.forEach(function (e) {
      var by = {}; e.subjects.forEach(function (s) { by[s.name] = s; });
      e.subjects.forEach(function (s) {
        if (s.status === 'manual' || s.status === 'error') problems.push('الصف ' + e.grade + ' — ' + s.name + ': ' + rowLabel(s));
      });
      if (e.error) { problems.push('الصف ' + e.grade + ': ' + e.error); return; }
      var secs = gradeSecs(e);
      if (!secs.length) {
        rows.push({ label: shortGrade(e.grade), cells: cols.map(function (c) {
          var s = by[c]; if (!s) return { t: '—', c: '#bbb' };
          if (s.status === 'done' || s.status === 'already') return { t: 'معتمدة', c: GREEN, small: true };
          if (s.status === 'skip') return { t: 'لم تُحدَّد', c: '#999', small: true };
          return { t: '!', c: AMBER };
        }) });
        return;
      }
      secs.forEach(function (k) {
        rows.push({ label: shortGrade(e.grade) + ' ' + k, cells: cols.map(function (c, ci) {
          var s = by[c];
          if (!s) return { t: '—', c: '#bbb' };
          if (s.status === 'done' || s.status === 'already') return { t: 'معتمدة', c: GREEN, small: true };
          if (s.status === 'missing') { var v = s.counts[k] || 0; tot[ci] += v; anyMiss = true; return v ? { t: String(v), c: MISS } : { t: '✓', c: GREEN }; }
          if (s.status === 'wait' || s.status === 'run') return { t: '…', c: '#999' };
          if (s.status === 'skip') return { t: 'لم تُحدَّد', c: '#999', small: true };
          return { t: '!', c: AMBER };
        }) });
      });
    });
    return { cols: cols, rows: rows, tot: anyMiss ? tot : null, problems: problems };
  }
  function pivotHtml(entries) {
    var p = pivot(entries);
    if (!p.rows.length && !p.problems.length) return '<div style="padding:8px 0;color:#777">لا توجد نتائج بعد.</div>';
    var th = 'padding:6px 6px;border:1px solid ' + BD + ';background:' + RED + ';color:#fff;font-size:12px;line-height:1.4;min-width:62px';
    var td = 'padding:6px 6px;border:1px solid ' + BD + ';text-align:center;font-size:14px;font-weight:bold;font-variant-numeric:tabular-nums';
    var h = '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;background:#fff"><tr><th style="' + th + ';white-space:nowrap">الصف / الشعبة</th>' +
      p.cols.map(function (c) { return '<th style="' + th + '">' + esc(c) + '</th>'; }).join('') + '</tr>';
    var prevG = null;
    p.rows.forEach(function (r) {
      var g = r.label.split(' ')[0], first = prevG !== null && g !== prevG; prevG = g;
      h += '<tr' + (first ? ' style="border-top:3px solid ' + RED + '"' : '') + '><td style="' + td + ';text-align:right;white-space:nowrap;background:' + CREAM + '">' + esc(r.label) + '</td>' +
        r.cells.map(function (c) { return '<td style="' + td + ';color:' + c.c + (c.small ? ';font-size:12px' : '') + '">' + esc(c.t) + '</td>'; }).join('') + '</tr>';
    });
    if (p.tot) h += '<tr style="background:' + CREAM + '"><td style="' + td + ';text-align:right">المجموع</td>' + p.tot.map(function (v) { return '<td style="' + td + ';color:#222">' + v + '</td>'; }).join('') + '</tr>';
    h += '</table></div>';
    if (p.problems.length) h += '<div style="margin-top:8px;font-size:13px;color:' + AMBER + ';line-height:1.8"><b>! تحتاج متابعة:</b><br>' + p.problems.map(esc).join('<br>') + '</div>';
    return h;
  }

  // ---------- panel ----------
  var P = null;
  function ensurePanel() {
    if (P && document.body.contains(P)) return P;
    P = document.createElement('div');
    P.setAttribute('dir', 'rtl');
    P.style.cssText = 'position:fixed;top:24px;left:50%;transform:translateX(-50%);width:min(1100px,97vw);max-height:90vh;display:flex;flex-direction:column;background:#fff;color:#222;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.35);z-index:2147483647;font-family:Tahoma,Arial,sans-serif;overflow:hidden;border:2px solid ' + RED;
    P.innerHTML =
      '<div style="background:' + RED + ';color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center">' +
        '<b style="font-size:17px">فحص الرصد ← الاعتماد الداخلي</b><span id="hx" style="cursor:pointer;font-size:24px;line-height:1">✕</span></div>' +
      '<div id="hsub" style="padding:12px 18px 4px;font-size:15px"></div>' +
      '<div id="hlist" style="overflow:auto;padding:8px 18px;flex:1"></div>' +
      '<div id="hfoot" style="padding:10px 18px 14px;display:grid;gap:8px"></div>';
    document.body.appendChild(P);
    P.querySelector('#hx').onclick = onClose;
    return P;
  }
  function $(id) { return P.querySelector('#' + id); }
  var BTN = 'flex:1;background:#eee;color:#222;border:0;border-radius:12px;padding:11px;font:bold 14px Tahoma;cursor:pointer';
  var BTNP = 'background:' + RED + ';color:#fff;border:0;border-radius:12px;padding:13px;font:bold 16px Tahoma;cursor:pointer;width:100%';

  function ui() {
    ensurePanel();
    var multi = view.multi;
    $('hsub').innerHTML = (multi ? '' : 'الصف <b>' + esc(view.results[0] ? view.results[0].grade : sel('الصف')) + '</b> — ') +
      esc(sel('الفصل الدراسي')) + ' — <b>' + esc(sel('الاختبار')) + '</b>' +
      (view.progress ? '<div style="color:' + AMBER + ';font-weight:bold;font-size:14px;margin-top:6px">' + esc(view.progress) + '</div>' : '');

    var list = view.results.slice();
    if (view.current && list.indexOf(view.current) < 0) list.push(view.current);
    var body = '';
    if (view.mode === 'idle') {
      var gs = gradeOptions(), cur = sel('الصف');
      body = '<div style="padding:6px 0 4px;line-height:1.9">اختر طريقة الفحص:<ul style="margin:6px 0;padding-right:20px">' +
        '<li><b>فحص هذا الصف</b>: يفحص الصف المعروض الآن (' + esc(cur || '—') + ').</li>' +
        '<li><b>فحص كل الصفوف</b>: ينتقل وحده بين الصفوف المحددة أدناه ويفحصها واحدًا بعد الآخر.</li></ul></div>';
      if (gs.length) {
        body += '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 4px">' + gs.map(function (g, i) {
          return '<label style="background:' + CREAM + ';border:1px solid ' + BD + ';border-radius:20px;padding:6px 14px;cursor:pointer"><input type="checkbox" class="hg" id="hg' + i + '" value="' + esc(g) + '" checked> ' + esc(g) + '</label>';
        }).join('') + '</div>';
      }
      body += subjPicker();
    } else {
      body += pivotHtml(list);
      if (list.length) body += '<div style="margin-top:10px;font-size:13px;line-height:1.8"><b style="color:' + MISS + '">الأرقام الحمراء:</b> عدد الطلبة الذين لم تُرصد لهم درجة أو عبارات وصفية. <b style="color:' + GREEN + '">✓</b> الشعبة مكتملة. <b style="color:' + GREEN + '">معتمدة</b>: تم اعتماد المادة.</div>';
      if (view.mode === 'paused') body = '<div style="background:#fff4e0;border:1px solid #f0c987;border-radius:12px;padding:12px 14px;margin-bottom:10px;line-height:1.8"><b>توقف الفحص مؤقتًا:</b> منع المتصفح نافذة التقرير. اضغط «متابعة الفحص» لإكماله.<br>' +
        '<span style="font-size:13px;color:#555">لتجنّب التوقف: إعدادات فايرفوكس ← الخصوصية والأمان ← الأذونات ← «حظر النوافذ المنبثقة» ← استثناءات ← أضف moe.gov.om واختر «سماح».</span></div>' + body;
    }
    $('hlist').innerHTML = body;

    var f = '';
    if (view.mode === 'idle') {
      f = '<button id="hgo1" style="' + BTNP + '">فحص هذا الصف</button>' +
        (gradeOptions().length > 1 ? '<button id="hgoA" style="' + BTNP + ';background:#5a141c">فحص كل الصفوف المحددة</button>' : '');
    } else if (view.mode === 'single' || view.mode === 'batch') {
      f = '<button id="hstop" style="' + BTNP + ';background:#888">إيقاف الفحص</button>';
    } else if (view.mode === 'paused') {
      f = '<button id="hres" style="' + BTNP + '">متابعة الفحص</button><button id="hstop" style="' + BTNP + ';background:#888">إيقاف الفحص</button>';
    } else if (view.mode === 'done') {
      f = '<div style="display:flex;gap:8px"><button id="hcp" style="' + BTN + '">نسخ الإحصائية</button><button id="himg" style="' + BTN + '">تحميل صورة</button><button id="hnew" style="' + BTN + '">فحص جديد</button></div>' +
        (DIAG.length ? '<a id="hdg" href="#" style="text-align:center;font-size:12px;color:#777">تنزيل ملف التشخيص (أرسله إذا ظهرت مشكلة)</a>' : '');
    }
    $('hfoot').innerHTML = f;
    bind();
  }
  function bind() {
    var b;
    if ((b = $('hgo1'))) b.onclick = startSingle;
    if ((b = $('hsAll'))) b.onclick = function (e) { e.preventDefault(); [].forEach.call(P.querySelectorAll('.hs'), function (c) { c.checked = true; }); };
    if ((b = $('hsNone'))) b.onclick = function (e) { e.preventDefault(); [].forEach.call(P.querySelectorAll('.hs'), function (c) { c.checked = false; }); };
    if ((b = $('hgoA'))) b.onclick = startBatch;
    if ((b = $('hstop'))) b.onclick = stopAll;
    if ((b = $('hres'))) b.onclick = resume;
    if ((b = $('hcp'))) b.onclick = function () {
      var t = asText();
      navigator.clipboard.writeText(t).then(function () { b.textContent = 'تم النسخ ✓'; setTimeout(function () { b.textContent = 'نسخ الإحصائية'; }, 1500); },
        function () { prompt('انسخ النص:', t); });
    };
    if ((b = $('himg'))) b.onclick = makeImage;
    if ((b = $('hnew'))) b.onclick = function () { clearState(); view = { results: [], current: null, mode: 'idle', progress: '', multi: false }; ui(); };
    if ((b = $('hdg'))) b.onclick = function (e) {
      e.preventDefault();
      var blob = new Blob([JSON.stringify({ page: location.href, diag: DIAG }, null, 1)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'تشخيص_الرصد.json';
      document.body.appendChild(a); a.click(); a.remove();
    };
  }
  function onClose() {
    var st = load();
    if (st && st.active) {
      if (!confirm('الفحص ما زال يعمل. هل تريد إيقافه؟')) return;
      clearState();
    } else if (st) clearState();
    stopped = true;
    if (P) P.remove();
    P = null;
    view = { results: [], current: null, mode: 'idle', progress: '', multi: false };
  }
  var stopped = false;
  function stopAll() {
    stopped = true;
    var st = load();
    if (st) { st.active = false; st.paused = false; if (st.current) { st.results.push(st.current); st.current = null; } st.finished = true; save(st); }
    closeReport();
    view.mode = 'done'; view.progress = 'تم إيقاف الفحص.';
    if (view.current && view.results.indexOf(view.current) < 0) view.results.push(view.current);
    view.current = null;
    ui();
  }

  function progressText(grade, subjects, gi, gn) {
    var todo = subjects.filter(function (x) { return x.pending; });
    var cur = subjects.filter(function (x) { return x.status === 'run'; })[0];
    var n = todo.filter(function (x) { return x.status !== 'wait' && x.status !== 'run'; }).length;
    return (gn ? 'الصف ' + grade + ' (' + gi + ' من ' + gn + ')' : '') + (cur ? (gn ? ' — ' : '') + 'جارٍ فحص: ' + cur.name + ' (' + (n + 1) + ' من ' + todo.length + ')' : '');
  }

  // ---------- single grade ----------
  async function startSingle() {
    var subjects = readSubjects();
    if (!subjects.length) { alert('لا توجد مواد في الجدول.\nاختر الصف والاختبار واضغط «عرض» أولًا.'); return; }
    applySkip(subjects, pickedSkip());
    var todo = subjects.filter(function (x) { return x.pending; });
    if (!todo.length && subjects.some(function (x) { return x.status === 'skip'; })) { alert('لم تحدد أي مادة.'); return; }
    if (todo.length && !confirm('سيتم فحص ' + todo.length + ' مادة في الصف ' + sel('الصف') + '.\nالمواد المكتملة ستُعتمد تلقائيًا، وللناقصة سيُعدّ الطلبة لكل شعبة.\nستُفتح نافذة صغيرة للتقارير أثناء الفحص، لا تغلقها.\nمتابعة؟')) return;
    stopped = false; DIAG = []; rsave(null);
    var entry = { grade: sel('الصف'), subjects: subjects, skip: pickedSkip() };
    view = { results: [], current: entry, mode: 'single', progress: '', multi: false };
    ui();
    await runEntrySingle(entry);
  }
  async function runEntrySingle(entry) {
    RL.save = function () { save({ active: true, paused: false, grades: [entry.grade], idx: 0, term: sel('الفصل الدراسي'), exam: sel('الاختبار'), phase: 'select', loads: 0, results: [], current: entry, skip: entry.skip || [] }); };
    RL.undo = clearState;
    try {
      await runSubjects(entry.subjects, function () { if (stopped) throw new Error('stopped'); view.progress = progressText(entry.grade, entry.subjects); ui(); });
    } catch (e) {
      if (e && e.blocked) { view.mode = 'paused'; view.resumeSingle = entry; view.progress = ''; ui(); return; }
      if (e && e.reload) { RL.save(); return; }   // الصفحة تُحمَّل من جديد (شاشة التخفيض): يُكمل الفحص بعدها
      if (stopped) return;
    }
    closeReport();
    view.results = [entry]; view.current = null; view.mode = 'done'; view.progress = ''; ui();
  }

  // ---------- all grades (survives page reloads through sessionStorage) ----------
  function startBatch() {
    var grades = [].slice.call(P.querySelectorAll('.hg')).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
    if (!grades.length) { alert('اختر صفًا واحدًا على الأقل.'); return; }
    var term = sel('الفصل الدراسي'), exam = sel('الاختبار');
    if (!exam) { alert('اختر الاختبار أولًا.'); return; }
    if (!confirm('سيتم فحص الصفوف: ' + grades.join('، ') + '\nللاختبار: ' + exam + '\n\nستنتقل الصفحة وحدها بين الصفوف، والمواد المكتملة ستُعتمد تلقائيًا.\nلا تغلق الصفحة ولا نافذة التقارير الصغيرة حتى ينتهي الفحص.\nمتابعة؟')) return;
    // open the report window now, while the click still counts as a user action
    try { rptWin = window.open('about:blank', WIN, 'width=520,height=420,left=0,top=0'); window.focus(); } catch (e) {}
    var shownNow = norm(sel('الصف')) === norm(grades[0]) && readSubjects().length > 0;
    var st = { active: true, paused: false, grades: grades, idx: 0, term: term, exam: exam, phase: shownNow ? 'shown' : 'select', loads: 0, results: [], current: null, skip: pickedSkip() };
    save(st); rsave(null);
    stopped = false; DIAG = [];
    drive();
  }
  function resume() {
    if (view.resumeSingle) { var e = view.resumeSingle; view.resumeSingle = null; view.mode = 'single'; ui(); runEntrySingle(e); return; }
    var st = load(); if (!st) return;
    st.paused = false; save(st);
    stopped = false;
    drive();
  }
  function syncView(st, progress) {
    view.multi = true;
    view.results = st.results;
    view.current = st.current;
    view.mode = st.paused ? 'paused' : (st.active ? 'batch' : 'done');
    view.progress = progress || '';
    ui();
  }
  async function drive() {
    var st = load();
    if (!st) return;
    if (!st.active) { syncView(st); return; }
    if (st.paused) { syncView(st); return; }
    if (st.idx >= st.grades.length) {
      st.active = false; st.finished = true; save(st);
      closeReport();
      syncView(st, '');
      return;
    }
    var g = st.grades[st.idx], gi = st.idx + 1, gn = st.grades.length;
    syncView(st, 'الصف ' + g + ' (' + gi + ' من ' + gn + ') — جارٍ عرض الصف…');
    st.loads = (st.loads || 0) + 1;
    if (st.loads > 10) return skipGrade(st, g, 'تعذّر عرض هذا الصف تلقائيًا.');
    save(st);
    await sleep(700);
    if (stopped || leaving) return;

    var want = [['الصف', g], ['الفصل الدراسي', st.term], ['الاختبار', st.exam]];
    for (var i = 0; i < want.length; i++) {
      var se = selEl(want[i][0]);
      if (!se || !want[i][1]) continue;
      var r = setByText(se, want[i][1]);
      if (r === 'missing') {
        if (st.loads < 4) { st.phase = 'select'; save(st); await sleep(1500); return drive(); }
        return skipGrade(st, g, '«' + want[i][1] + '» غير متاح لهذا الصف.');
      }
      if (r === 'changed') {
        st.phase = 'select'; save(st);
        if (/__doPostBack/.test(se.getAttribute('onchange') || '')) return; // the page reloads by itself
        await sleep(1500);
        if (leaving) return;
      }
    }
    if (st.phase !== 'shown') {
      st.phase = 'shown'; save(st);
      var b = showBtn();
      if (!b) return skipGrade(st, g, 'لم أجد زر «عرض».');
      b.click();
      return;
    }

    // the subjects grid for this grade is on screen
    var subjects = readSubjects();
    if (st.current && st.current.grade === g) {
      var old = {};
      st.current.subjects.forEach(function (s) { old[s.name] = s; });
      subjects.forEach(function (s) {
        var o = old[s.name];
        if (o && /^(missing|done|manual|error)$/.test(o.status)) { s.status = o.status; s.counts = o.counts; s.total = o.total; s.msgs = o.msgs; s.pending = true; }
      });
    }
    applySkip(subjects, st.skip);
    var entry = { grade: g, subjects: subjects };
    st.current = entry; save(st);
    RL.save = function () { st.current = entry; st.phase = 'select'; st.loads = 0; save(st); };
    RL.undo = function () { st.phase = 'shown'; save(st); };
    try {
      await runSubjects(subjects, function () {
        if (stopped) throw new Error('stopped');
        st.current = entry; save(st);
        syncView(st, progressText(g, subjects, gi, gn));
      });
    } catch (e) {
      if (e && e.blocked) { st.paused = true; st.current = entry; save(st); syncView(st); return; }
      if (e && e.reload) { st.current = entry; st.phase = 'select'; st.loads = 0; save(st); return; }
      if (stopped) return;
    }
    if (stopped) return;
    st.results.push(entry); st.current = null; st.idx++; st.phase = 'select'; st.loads = 0; save(st);
    return drive();
  }
  function skipGrade(st, g, msg) {
    st.results.push({ grade: g, subjects: [], error: msg });
    st.current = null; st.idx++; st.phase = 'select'; st.loads = 0; save(st);
    return drive();
  }

  // ---------- copy / image ----------
  function asText() {
    var p = pivot(view.results);
    var out = ['إحصائية الرصد (الدرجات والعبارات الوصفية) — ' + sel('الفصل الدراسي') + ' — ' + sel('الاختبار'), ''];
    out.push(['الصف / الشعبة'].concat(p.cols).join('\t'));
    p.rows.forEach(function (r) { out.push([r.label].concat(r.cells.map(function (c) { return c.t; })).join('\t')); });
    if (p.tot) out.push(['المجموع'].concat(p.tot).join('\t'));
    if (p.problems.length) out.push('', 'تحتاج متابعة:', p.problems.join('\n'));
    out.push('', 'الأرقام: عدد الطلبة الذين لم تُرصد لهم درجة أو عبارات وصفية — ✓: الشعبة مكتملة — معتمدة: تم اعتماد المادة');
    return out.join('\n');
  }

  /* صورة الإحصائية: كل صفحة ١٠٨٠×١٩٢٠ (9:16) يملؤها الجدول من الحافة إلى الحافة؛ الأعمدة متساوية وارتفاع الصفوف
     يُوزَّع على المساحة كلها. الإحصائية الطويلة جدًا (صفوف أقصر من MINR) تُقسَّم على عدة صور عند تغيّر الصف. */
  function makeImage() {
    var entries = view.results;
    if (!entries.length) { alert('لا توجد نتائج بعد.'); return; }
    var p = pivot(entries);
    var S = 2, W = 1080, H = 1920, PAD = 22, T0 = 214, HDRH = 112, MINR = 30, FF = ' Tahoma, Arial';
    var notes = [[NOTE1, MISS], [NOTE2, GREEN], [NOTE3, GREEN]];
    var footH = 26 + notes.length * 40 + (p.problems.length ? 40 + p.problems.length * 32 : 0) + 14;
    var TB = H - footH, avail = TB - T0 - HDRH;
    var grades = entries.map(function (e) { return e.grade; });
    var n = Math.max(p.cols.length, 1), full = W - 2 * PAD;
    var LABW = Math.round(Math.max(n > 12 ? 96 : 120, Math.min(210, full / (n + 1) * 1.15))), COLW = (full - LABW) / n;
    if (n > 12) { HDRH = 132; avail = TB - T0 - HDRH; }   // أعمدة كثيرة ضيقة: ترويسة أعلى ليتسع اسم المادة في سطرين
    // تقسيم الصفوف على الصفحات (يُفضَّل القطع عند تغيّر الصف)
    var pages = [], rows = p.rows, i0 = 0;
    while (i0 < rows.length || !pages.length) {
      var room = Math.floor(avail / MINR), left = rows.length - i0;
      if (left + (p.tot ? 1 : 0) <= room) { pages.push(rows.slice(i0)); break; }
      var end = i0 + room;
      for (var k = end; k > i0 + room * 0.6; k--) { if (rows[k - 1].label.split(' ')[0] !== rows[k].label.split(' ')[0]) { end = k; break; } }
      pages.push(rows.slice(i0, end)); i0 = end;
    }
    function draw(pr, last, pi) {
      var cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
      var c = cv.getContext('2d'); c.scale(S, S); c.direction = 'rtl'; c.textBaseline = 'middle';
      function text(t, x, y, color, font, align) { c.fillStyle = color; c.font = font; c.textAlign = align || 'center'; c.fillText(t, x, y); }
      function fit(t, maxW, size, bold, min) { var z = size; c.font = (bold ? 'bold ' : '') + z + 'px' + FF; while (z > (min || 9) && c.measureText(t).width > maxW) { z--; c.font = (bold ? 'bold ' : '') + z + 'px' + FF; } return c.font; }
      function lines(t, maxW, maxH, top) {   // عنوان العمود: كل كلمة في سطر (اسم المادة في سطرين واضحين)، بأكبر خط يتسع
        var w = t.split(' ').filter(Boolean), z = top || 26;
        c.font = 'bold ' + z + 'px' + FF;
        var widest = Math.max.apply(null, w.map(function (x) { return c.measureText(x).width; }));
        if (widest > maxW) z = Math.floor(z * maxW / widest);              // يصغر الخط حتى تتسع أطول كلمة، مهما كان خط الجهاز
        z = Math.min(z, Math.floor(maxH / (w.length * 1.18)));
        return { l: w, z: Math.max(z, 7) };
      }
      function cell(xR, y, w, h, bg) { c.fillStyle = bg; c.fillRect(xR - w, y, w, h); c.strokeStyle = BD; c.lineWidth = 1; c.strokeRect(xR - w + 0.5, y + 0.5, w, h); }
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
      c.fillStyle = RED; c.fillRect(0, 0, W, 96);
      text('إحصائية الرصد — ' + sel('الاختبار'), W - PAD, 48, '#fff', fit('إحصائية الرصد — ' + sel('الاختبار'), W - 2 * PAD - 170, 36, true), 'right');
      var dt = new Date(); text(dt.getDate() + '/' + (dt.getMonth() + 1) + '/' + dt.getFullYear() + (pages.length > 1 ? '  (' + (pi + 1) + '/' + pages.length + ')' : ''), PAD, 48, '#fff', '20px' + FF, 'left');
      var sub = (grades.length === 1 ? 'الصف ' + grades[0] : 'الصفوف ' + grades.join(' و')) + ' — ' + sel('الفصل الدراسي') + ' — ' + sel('الاختبار');
      text(sub, W - PAD, 140, '#222', fit(sub, full, 28, true), 'right');
      text(sel('المدرسة'), W - PAD, 182, '#666', fit(sel('المدرسة'), full, 20, false), 'right');
      var nr = pr.length + (last && p.tot ? 1 : 0), RH = avail / Math.max(nr, 1), right = W - PAD, y = T0;
      var fN = 'bold ' + Math.round(Math.min(RH * 0.5, COLW * 0.42, 32)) + 'px' + FF;
      var fL = fit('عاشر 15', LABW - 18, Math.round(Math.min(RH * 0.48, 28)), true);
      var fS = fit('معتمدة', COLW - 8, Math.round(Math.min(RH * 0.4, 22)), true, 8);
      // الترويسة
      cell(right, y, LABW, HDRH, RED); text('الصف / الشعبة', right - LABW / 2, y + HDRH / 2, '#fff', fit('الصف / الشعبة', LABW - 12, 20, true));
      // خط واحد لكل عناوين الأعمدة: أصغر خط يتسع فيه أطول عنوان
      var HZ = Math.min.apply(null, p.cols.map(function (nm) { return lines(nm, COLW - 6, HDRH - 14).z; }));
      p.cols.forEach(function (name, i) {
        var xR = right - LABW - COLW * i; cell(xR, y, COLW, HDRH, RED);
        var L = lines(name, COLW - 6, HDRH - 14, HZ);
        L.l.forEach(function (ln, j) { text(ln, xR - COLW / 2, y + HDRH / 2 + (j - (L.l.length - 1) / 2) * L.z * 1.18, '#fff', 'bold ' + L.z + 'px' + FF); });
      });
      y += HDRH;
      var prevG = null;
      pr.forEach(function (r) {
        var g = r.label.split(' ')[0];
        cell(right, y, LABW, RH, CREAM); text(r.label, right - 12, y + RH / 2, '#222', fL, 'right');
        r.cells.forEach(function (cl, i) { var xR = right - LABW - COLW * i; cell(xR, y, COLW, RH, '#fff'); text(cl.t, xR - COLW / 2, y + RH / 2, cl.c, cl.small ? fS : fN); });
        if (prevG !== null && g !== prevG) { c.fillStyle = RED; c.fillRect(PAD, y - 1.5, full, 3); }
        prevG = g; y += RH;
      });
      if (last && p.tot) {
        cell(right, y, LABW, RH, CREAM); text('المجموع', right - 12, y + RH / 2, '#222', fL, 'right');
        p.tot.forEach(function (v, i) { var xR = right - LABW - COLW * i; cell(xR, y, COLW, RH, CREAM); text(String(v), xR - COLW / 2, y + RH / 2, '#222', fN); });
        y += RH;
      }
      c.strokeStyle = RED; c.lineWidth = 2; c.strokeRect(PAD, T0, full, y - T0);
      y = TB + 32;
      notes.forEach(function (nt) { text(nt[0], W - PAD, y, nt[1], fit(nt[0], full, 22, true), 'right'); y += 40; });
      if (p.problems.length) {
        y += 6; text('تحتاج متابعة:', W - PAD, y, AMBER, 'bold 22px' + FF, 'right'); y += 34;
        p.problems.forEach(function (t) { text(t, W - PAD, y, AMBER, fit(t, full, 20, false), 'right'); y += 32; });
      }
      return cv;
    }
    var base = 'إحصائية الرصد - ' + sel('الاختبار') + ' - ' + (grades.length === 1 ? grades[0] : 'جميع الصفوف');
    pages.forEach(function (pr, i) {
      setTimeout(function () {
        draw(pr, i === pages.length - 1, i).toBlob(function (b) {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(b);
          a.download = base + (pages.length > 1 ? ' (' + (i + 1) + ')' : '') + '.png';
          document.body.appendChild(a); a.click(); a.remove();
        }, 'image/png');
      }, i * 700);
    });
  }
  /* كل التقارير الصورية بمقاس عمودي 9:16: المحتوى من الأعلى على خلفية التقرير، والتقرير الطويل يُقسَّم على عدة صور
     عند سطر فارغ (بين الصفوف) حتى لا يُقطع سطر نصفين */
  function to916(src,bg){
    var W=src.width, Ht=Math.round(W*16/9), H=src.height, out=[], ctx=src.getContext('2d'), pad=Math.round(W*0.03);
    function flat(y){ var d=ctx.getImageData(0,y,W,1).data;
    for(var i=0;i<d.length;i+=4){ if(d[i]+d[i+1]+d[i+2]<540) return false; } return true; }
    var y=0;
    while(y<H){
      var top=out.length?pad:0, room=Ht-top, end=Math.min(H,y+room);
      if(end<H){ var run=0, best=0, at=0; for(var k=end;k>y+room*0.6;k--){ if(flat(k)){ run++; if(run>best){ best=run; at=k; } } else run=0; } if(best>=6) end=at+Math.floor(best/2); }
      var c=document.createElement('canvas'); c.width=W; c.height=Ht; var x=c.getContext('2d');
      x.fillStyle=bg; x.fillRect(0,0,W,Ht); x.drawImage(src,0,y,W,end-y,0,top,W,end-y); out.push(c); y=end;
    }
    return out;
  }

  // ---------- floating button + resume after reloads ----------
  var fab = document.createElement('button');
  fab.type = 'button';
  fab.title = 'فحص الرصد: الطلبة الذين لم تُرصد لهم درجة أو عبارات وصفية';
  fab.textContent = 'فحص الرصد';
  fab.style.cssText = 'position:fixed;bottom:22px;left:22px;z-index:2147483646;background:' + RED + ';color:#fff;border:0;border-radius:28px;padding:12px 20px;font:bold 15px Tahoma,Arial;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer';
  fab.onclick = function () {
    if (typeof WebForm_DoCallback !== 'function') { alert('الصفحة لم تكتمل بعد، انتظر قليلًا ثم حاول مرة أخرى.'); return; }
    var st = load();
    if (st) { syncView(st); return; }
    if (view.mode === 'idle' || view.mode === 'done') { if (view.mode !== 'done') view = { results: [], current: null, mode: 'idle', progress: '', multi: false }; }
    ui();
  };
  document.body.appendChild(fab);

  (async function boot() {
    var r0 = rload();
    if (r0 && r0.step === 'open') {          // شاشة التخفيض ظهرت بعد إعادة تحميل الصفحة: اضغط «حفظ»
      var b = null;
      for (var i = 0; i < 20; i++) { await sleep(500); b = reduceSaveBtn(); if (b) break; }
      if (b) { if (await clickReduceSave(b) === 'reload') return; }
      else { r0.step = null; rsave(r0); }
    } else if (r0 && r0.step === 'saved') {  // بعد الحفظ: أغلق رسالة النجاح إن ظهرت
      r0.step = null; rsave(r0);
      await okDlg();
    }
    var st0 = load();
    if (st0) {
      if (st0.active && !st0.paused) setTimeout(drive, 600);
      else syncView(st0);
    }
  })();
})();
  }
})();
