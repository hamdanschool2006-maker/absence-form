// ==UserScript==
// @name         تنزيل كشوفات مراجعة الدرجات
// @namespace    local.marks-review
// @version      2.3
// @description  ينزّل كشوفات نهاية الفصل والتقويم المستمر لكل المواد. يقرأ التقارير فقط ولا يعدّل أي درجة.
// @match        https://moe.gov.om/SMS/Reports/MarksDataEntryReview/MarksDataEntryReview.aspx*
// @match        https://www.moe.gov.om/SMS/Reports/MarksDataEntryReview/MarksDataEntryReview.aspx*
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==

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
