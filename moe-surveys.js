(function () {
  'use strict';
  /* «استبانات ← البوابة التعليمية»: زر في شريط الإشارات المرجعية (أو Tampermonkey عبر moe-surveys.user.js) يعمل في
   * صفحة «استبانات تطوير الأداء» بالبوابة التعليمية. يجلب ردود استبانات أولياء الأمور والطلبة غير المنقولة من بوابة
   * أولياء الأمور (عبر خادم بوابة المعلم، بصلاحية «النقل التلقائي»)، ثم يُدخلها في استمارات الوزارة رد بعد رد،
   * ويكتب «نعم» في عمود «تمت المزامنة». لا مفاتيح سرية في هذا الملف: الدخول بحساب بوابة المعلم. */
  if (window.__hmSv) { if (window.__hmSv.show) window.__hmSv.show(); return; }
  window.__hmSv = {};
  const SELF = (document.currentScript && document.currentScript.src || 'https://hamdanschool2006-maker.github.io/absence-form/moe-surveys.js').replace(/\?.*$/, '');
  const API = 'https://script.google.com/macros/s/AKfycbz40K2J9UpT7Qc6E3Nfhywqs3LdnX9wAHUZ64fo-kbF1Rp9seJIJ-2TUpUJbjLZo1-duw/exec';
  /* التخزين في localStorage لموقع الوزارة: مشترك بين الصفحة ونافذة الاستمارة (نفس الموقع) */
  const GM_getValue = (k, d) => { try { const v = localStorage.getItem('hmSv|' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  const GM_setValue = (k, v) => { try { localStorage.setItem('hmSv|' + k, JSON.stringify(v)); } catch (e) {} };
  const tok = () => GM_getValue('tok', '');
  // إعادة المحاولة تلقائيًا (حتى ٣ مرات) عند انقطاع الشبكة أو انشغال الخادم أو وصول رد غير متوقع
  function api(action, args, tries) {
    tries = tries === undefined ? 3 : tries;
    const net = m => Object.assign(new Error(m), { net: 1 });
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, args: args }) })
      .then(r => r.text(), () => { throw net('تعذّر الاتصال ببوابة المعلم. تحقق من الإنترنت.'); })
      .then(t => { let j; try { j = JSON.parse(t); } catch (e) { throw net('رد غير متوقع من بوابة المعلم. أعد المحاولة.'); }
        if (!j.ok) { if (/انتهت الجلسة|سجّل الدخول|سجل الدخول/.test(j.error || '')) GM_setValue('tok', ''); const er = new Error(j.error || 'خطأ'); if (j.retry) er.net = 1; throw er; }
        if (typeof j.data === 'string' && /يعمل/.test(j.data)) throw net('وصل رد غير متوقع من بوابة المعلم. أعد المحاولة.');
        return j.data; })
      .catch(e => {
        if (!e.net || tries <= 0) throw e;
        return new Promise(ok => setTimeout(ok, 1500 * (4 - tries))).then(() => api(action, args, tries - 1));
      });
  }

  /* بنود الاستمارتين — بنفس ترتيب ونص موقع الوزارة (تُطابَق بالنص وليس بالترتيب فقط) */
  const ITEMS = {
  "student": [
    "أشعر بالرضا عن درجاتي ومستواي التحصيلي في مختلف المواد الدراسية.",
    "أستوعب دروسي في نهاية الحصص استيعاباً جيداً.",
    "أنفذ طرق متنوعة ومختلفة للتعلم الذاتي (كالتحضير قبل الحصص والبحث في مصادر التعلم والانترنت).",
    "أستطيع تطبيق ما تعلمته من مهارات خلال الحصص في حياتي اليومية.",
    "أوظف التقنيات الحديثة في المدرسة، وفي المنزل لرفع مستواي التحصيلي.",
    "ألتزم باللوائح والأنظمة المدرسية.",
    "أشارك بحماس مع زملائي في تنفيذ برامج الأنشطة المدرسية.",
    "تأخذ المدرسة بآرائي ومقترحاتي التطويرية.",
    "أشارك مع زملائي في العمل التطوعي داخل المدرسة وخارجها.",
    "أشارك مع زملائي في التعبير عن قضايا البيئة والمناخ.",
    "أشارك بفاعلية في المبادرات وطرح الأفكار.",
    "ينفذ المعلمون طرائق تدريسية مشوقة ومحفزة باستمرار.",
    "يربط المعلمون بين المواد الدراسية المختلفة، وبالحياة أثناء الشرح.",
    "يقدم المعلمون أسئلة محفزة للتفكير، والاطلاع والبحث والنقاش.",
    "يحرص المعلمون على إشراكي في تعلمي واكسابي مهارات مختلفة للتعلم.",
    "يقدم المعلمون ملاحظات تساعدني عند تصحيح أعمالي المدرسية.",
    "يكلفني المعلمون بأنشطة صفية ولاصفية هادفة ومناسبة لقدراتي.",
    "تنفذ مدرستي خطة الإخلاء.",
    "تتوفر في المدرسة وسائل نقل آمنة ومريحة للطلبة.",
    "تقدم الجمعية التعاونية وجبات صحية للطلبة.",
    "تهتم المدرسة بنظافة المرافق ودورات المياه وبرادات مياه الشرب.",
    "تفعّل المدرسة مرافقها المختلفة لخدمة تعلمي، وتنمية مهاراتي مثل (غرفة مصادر التعلم، غرفة الحاسوب، المختبرات، غرفة التوجيه المهني، وغيرها).",
    "تحرص مدرستي على عرض مواهب وإنجازات الطلبة في ممرات المدرسة.",
    "يساندني الأخصائي الاجتماعي والنفسي في حل مشكلاتي الدراسية والشخصية.",
    "تدعم المدرسة ذوي الإعاقة/ الاحتياجات الخاصة.",
    "يساندني المعلمون في تخطي التحديات التي تواجه تعلمي في مختلف المواد الدراسية.",
    "تساندني المدرسة في اختيار مساري الأكاديمي بما يتوافق مع قدراتي ومهاراتي.",
    "أشعر بالأمان داخل المدرسة.",
    "تشجعني المدرسة على البحث والاطلاع وعرض نتاجاتي البحثية داخل المدرسة وخارجها.",
    "تشركني المدرسة في بناء رؤيتها ورسالتها، وخطتها التشغيلية، وتنفيذها.",
    "تشرك المدرسة ولي أمري في تحسين مستواي التحصيلي والسلوكي.",
    "تتابع المدرسة انتظامي وانضباطي وفق لائحة شؤون الطلبة وتخطر ولي أمري."
  ],
  "parent": [
    "تعزز المدرسة مهارات التعلم الذاتي لدى ابني/ ابنتي.",
    "تنمي المدرسة مهارات التعلم التعاوني لدى ابني/ ابنتي.",
    "يطبق ابني/ ابنتي مهارات التفكير في حل المشكلات التي تواجهه.",
    "يوظف ابني/ ابنتي ما تعلمه بالمدرسة في حياته اليومية.",
    "يوظف ابني/ ابنتي التقنيات الحديثة في تعلمه.",
    "يساعد المعلمون ابني/ ابنتي على إجادة المهارات الأساسية (القراءة والكتابة والحساب).",
    "يقدم المعلمون تغذية راجعة مناسبة على الأعمال الموكلة لابني/ ابنتي (واجبات، مشاريع، بحوث، أخرى).",
    "تسهم المدرسة بشكل إيجابي في تعزيز القيم الدينية والأخلاقية والاجتماعية لابني/ ابنتي.",
    "تنمي المدرسة لدى ابني/ ابنتي الشعور بالولاء والانتماء والاعتزاز بالهوية العمانية.",
    "تشجع المدرسة ابني/ ابنتي على العمل التطوعي.",
    "تنمي المدرسة لدى ابني/ ابنتي حرية التعبير وإبداء الرأي.",
    "تعزز المدرسة لدى ابني/ ابنتي السلوك الصحي والإيجابي تجاه نفسه وبيئته.",
    "تشجع المدرسة ابني/ ابنتي على طرح الأفكار، وتنفيذ مشاريع ريادة الأعمال.",
    "توفر المدرسة لابني/ ابنتي بيئة تعليمية آمنة ونظيفة ومحفزة للتعلم.",
    "توفر المدرسة وسيلة نقل آمنة ومريحة لابني/ ابنتي.",
    "توفر لابني/ ابنتي مصادر تعلم متنوعة تلبي احتياجاته وميوله.",
    "تشجع المدرسة ابني/ ابنتي على المشاركة في الأنشطة الرياضية، والثقافية والاجتماعية وغيرها.",
    "تراعي المدرسة الجوانب النفسية والاجتماعية والجسدية بما يعزز شعور ابني/ ابنتي بالأمان.",
    "يحرص الأخصائي الاجتماعي والنفسي على رعاية ابني/ ابنتي وإرشاده وتوجيهه.",
    "تهتم المدرسة برعاية ذوي الإعاقة/ الاحتياجات الخاصة (صعوبات التعلم، الدمج الفكري، الدمج السمعي ...الخ).",
    "تساعد المدرسة ابني/ ابنتي على اتخاذ قرارات سليمة حول مستقبله بما يتوافق مع قدراته وميوله.",
    "تدعم المدرسة ابني/ ابنتي في اختيار مساره الأكاديمي بما يتوافق مع قدراته وميوله.",
    "تنمي المدرسة مهارات البحث العلمي لدى ابني/ ابنتي وتبرز نتاجاته.",
    "تشاركني المدرسة في إعداد رؤية ورسالة المدرسة، وتنفيذ خطتها.",
    "تتيح المدرسة فرصاً مناسبة لابني/ ابنتي في تحسين تعلمهم.",
    "تخطرني المدرسة بغياب ابني/ ابنتي منذ بداية الحصة الأولى.",
    "أحرص على التواصل المباشر والمستمر مع المدرسة.",
    "تظهر المدرسة اهتماماً بزيارتي، وتأخذ بآرائي ومقترحاتي.",
    "تسعى المدرسة إلى توظيف خبرات ومهارات أولياء الأمور في برامجها المختلفة.",
    "تطلعني المدرسة باستمرار على الأنظمة واللوائح والقوانين والمستجدات التربوية."
  ]
};
  const COUNTS = { parent: ITEMS.parent.length, student: ITEMS.student.length };
  const TYPE_AR = { parent: 'أولياء الأمور', student: 'الطلبة' };
  const STORE_KEY = 'store';
  const hasCfg = () => !!tok();

  /* ---------------- التخزين ---------------- */
  function loadStore() {
    try { return JSON.parse(GM_getValue(STORE_KEY, '') || '{"recs":{}}'); } catch (e) { return { recs: {} }; }
  }
  function saveStore(st) { GM_setValue(STORE_KEY, JSON.stringify(st)); }
  const keyOf = (type, sid) => type + ':' + String(sid).replace(/^0+/, '');

  /* ---------------- قراءة البيانات المنسوخة من جوجل شيت (TSV مع دعم الخلايا المقتبسة) ---------------- */
  function parseTSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"' && cell === '') q = true;
      else if (c === '\t') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(x => String(x).trim() !== ''));
  }

  function importData(text) { return importRows(parseTSV(text)); }
  function importRows(rows) {
    rows = (rows || []).filter(r => r.some(x => String(x).trim() !== ''));
    if (!rows.length) throw new Error('لا توجد بيانات.');
    const h = rows[0].map(x => String(x).trim());
    const iSid = h.indexOf('الرقم المدرسي');
    const iName = h.indexOf('اسم الطالب');
    const iGrade = h.indexOf('الصف');
    const iSec = h.indexOf('الشعبة');
    const iSug = h.indexOf('المقترحات');
    const iSynced = h.indexOf('تمت المزامنة');
    const qCols = [];
    for (let n = 1; ; n++) { const k = h.indexOf('ب' + n); if (k < 0) break; qCols.push(k); }
    if (iSid < 0 || iSug < 0 || !qCols.length) throw new Error('انسخ الورقة كاملة مع صف العناوين (التاريخ، الرقم المدرسي، ... ب1، ب2 ...).');
    const type = qCols.length === COUNTS.parent ? 'parent' : qCols.length === COUNTS.student ? 'student' : null;
    if (!type) throw new Error('عدد البنود (' + qCols.length + ') لا يطابق أيًا من الاستمارتين.');
    const st = loadStore(); let added = 0, skipped = 0, already = 0;
    rows.slice(1).forEach(r => {
      const sid = String(r[iSid] || '').trim();
      const answers = qCols.map(k => Number(r[k]));
      if (!sid || answers.some(v => !(v >= 1 && v <= 5))) { skipped++; return; }
      const k = keyOf(type, sid);
      if (iSynced >= 0 && String(r[iSynced] || '').trim() === 'نعم') { // أُضيفت لموقع الوزارة سابقًا
        already++;
        if (st.recs[k]) { st.recs[k].status = 'done'; st.recs[k].sheet = true; }
        return;
      }
      if (st.recs[k]) return; // موجود سابقًا (لا نغيّر حالة المزامنة)
      st.recs[k] = { type, sid, name: r[iName] || '', grade: r[iGrade] || '', sec: r[iSec] || '',
        answers, text: String(r[iSug] || '').trim() || 'لا يوجد', status: 'pending' };
      added++;
    });
    saveStore(st);
    return { type, added, skipped, already };
  }

  /* ---------------- كتابة «نعم» في جوجل شيت لما تمت إضافته ---------------- */
  function sheetPending() { return Object.values(loadStore().recs).filter(r => r.status === 'done' && !r.sheet); }
  function pushSheetMarks(force, cb) {
    const items = sheetPending().map(r => ({ type: r.type, sid: r.sid }));
    if (!items.length) { if (cb) cb(true, 0); return; }
    if (!hasCfg()) { GM_setValue('svPushErr', 'سجّل الدخول بحساب بوابة المعلم.'); if (cb) cb(false); return; }
    const last = Number(GM_getValue('svPushAt', 0));
    if (!force && Date.now() - last < 20000) return;
    GM_setValue('svPushAt', Date.now());
    api('moeSurveysMarked', [tok(), items]).then(j => {
      const st = loadStore();
      (j.marked || []).concat(j.missing || []).forEach(k => { if (st.recs[k]) st.recs[k].sheet = true; });
      saveStore(st); GM_setValue('svPushErr', ''); GM_setValue('svPushAt', 0);
      if (cb) cb(true, (j.marked || []).length);
    }).catch(e => { GM_setValue('svPushErr', e.message || 'تعذّر الاتصال — ستُعاد المحاولة تلقائيًا'); if (cb) cb(false); });
  }

  /* جلب الردود غير المنقولة من بوابة أولياء الأمور (بدل النسخ واللصق) */
  function fetchFromServer() {
    return api('moeSurveys', [tok()]).then(d => {
      const r = {};
      ['parent', 'student'].forEach(t => { const rows = d[t] || []; r[t] = rows.length > 1 ? importRows(rows) : { type: t, added: 0, skipped: 0, already: 0 }; });
      return r;
    });
  }

  function stats(type) {
    const recs = Object.values(loadStore().recs).filter(r => !type || r.type === type);
    return { total: recs.length, done: recs.filter(r => r.status === 'done').length,
      pending: recs.filter(r => r.status === 'pending').length };
  }
  function nextPending(type) {
    return Object.values(loadStore().recs).find(r => r.type === type && r.status === 'pending') || null;
  }
  function setStatus(rec, status) {
    const st = loadStore(); const k = keyOf(rec.type, rec.sid);
    if (st.recs[k]) { st.recs[k].status = status; st.recs[k].at = new Date().toISOString(); saveStore(st); }
  }

  /* ---------------- مطابقة البنود في صفحة الوزارة ---------------- */
  const norm = s => String(s || '').replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[^ء-ي0-9a-zA-Z]+/g, '');
  function bigrams(s) { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.substr(i, 2); m.set(g, (m.get(g) || 0) + 1); } return m; }
  function dice(a, b) {
    if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0;
    const A = bigrams(a), B = bigrams(b); let inter = 0;
    A.forEach((v, g) => { inter += Math.min(v, B.get(g) || 0); });
    return 2 * inter / (a.length + b.length - 2);
  }
  const isRatingSelect = sel => Array.from(sel.options).some(o => /متميز/.test(o.text)) &&
    Array.from(sel.options).some(o => /تدخل/.test(o.text));

  function ratingSelects() { return Array.from(document.querySelectorAll('select')).filter(s => isRatingSelect(s) && (s.offsetWidth || s.offsetHeight || s.getClientRects().length)); }

  function labelOf(sel) {
    const tr = sel.closest('tr');
    if (tr) {
      const cells = Array.from(tr.children).filter(td => !td.contains(sel));
      const t = cells.map(td => td.innerText || td.textContent).join(' ').trim();
      if (t) return t;
    }
    let el = sel.parentElement;
    for (let d = 0; el && d < 4; d++, el = el.parentElement) {
      const t = (el.innerText || el.textContent || '').replace(sel.innerText || '', '').trim();
      if (t.length > 8) return t;
    }
    return '';
  }

  function detectType(sels) {
    const formSel = Array.from(document.querySelectorAll('select')).find(s => !isRatingSelect(s) &&
      /استبان/.test(s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : ''));
    const t = formSel ? formSel.options[formSel.selectedIndex].text : '';
    if (/أولياء|اولياء/.test(t)) return 'parent';
    if (/الطلبة|الطلاب/.test(t)) return 'student';
    if (sels.length === COUNTS.parent) return 'parent';
    if (sels.length === COUNTS.student) return 'student';
    return null;
  }

  /** يربط كل قائمة تقييم في الصفحة برقم البند — يرجّع {map} أو {error} */
  function mapSelects(type, sels) {
    const targets = ITEMS[type].map(norm);
    const map = new Array(sels.length).fill(-1); const used = new Set(); const bad = [];
    sels.forEach((sel, i) => {
      const lab = norm(labelOf(sel)); let best = -1, score = 0;
      targets.forEach((t, k) => { if (used.has(k)) return; const sc = dice(lab, t); if (sc > score) { score = sc; best = k; } });
      if (best >= 0 && score >= 0.6) { map[i] = best; used.add(best); }
      else bad.push(labelOf(sel).slice(0, 60));
    });
    if (bad.length || used.size !== targets.length) {
      return { error: 'تعذّرت مطابقة ' + (bad.length || (targets.length - used.size)) + ' بند. ' +
        (bad.length ? 'مثل: «' + bad[0] + '»' : 'عدد البنود في الصفحة: ' + sels.length + ' والمتوقع: ' + targets.length) };
    }
    return { map };
  }

  function fire(el, ev) { el.dispatchEvent(new Event(ev, { bubbles: true })); }

  function fillForm(rec) {
    const sels = ratingSelects();
    const m = mapSelects(rec.type, sels);
    if (m.error) return m.error;
    for (let i = 0; i < sels.length; i++) {
      const v = rec.answers[m.map[i]];
      const opt = Array.from(sels[i].options).find(o => new RegExp('^\\s*' + v + '\\s*-').test(o.text));
      if (!opt) return 'لم أجد الخيار رقم ' + v + ' في أحد البنود.';
      sels[i].value = opt.value; fire(sels[i], 'change');
    }
    const ta = document.querySelector('textarea');
    if (ta) { ta.value = rec.text.slice(0, 1000); fire(ta, 'input'); fire(ta, 'change'); }
    else return 'لم أجد خانة المقترحات.';
    return '';
  }

  function findSaveButton() {
    return Array.from(document.querySelectorAll('input[type=button],input[type=submit],input[type=image],button,a'))
      .find(b => /^\s*حفظ\s*$/.test(b.value || b.innerText || b.title || b.alt || ''));
  }

  /* ---------------- المزامنة التلقائية ----------------
   * الصفحة الرئيسية: تضغط «إضافة» لفتح استمارة جديدة كلما وُجد رد متبقٍ ولا توجد استمارة مفتوحة.
   * نافذة الاستمارة: تختار الاستبانة المناسبة، تعبّئ البنود والمقترحات، تضغط «حفظ»، ثم تغلق النافذة.
   * رسائل الموقع (alert/confirm) تُلتقط وتُقبل تلقائيًا أثناء التشغيل فقط، ويتوقف التشغيل عند أي رسالة خطأ.
   */
  const now = () => Date.now();
  function getRun() { try { return JSON.parse(GM_getValue('svRun_v2', '') || '{}'); } catch (e) { return {}; } }
  function setRun(patch) { GM_setValue('svRun_v2', JSON.stringify(Object.assign(getRun(), patch))); }
  const W = window;
  let lastMsg = '';
  function hookDialogs() {
    if (W.__svHooked) return; W.__svHooked = true;
    const oa = W.alert, oc = W.confirm;
    W.alert = function (m) { lastMsg = String(m || ''); setRun({ lastMsg, lastMsgAt: now() }); if (!getRun().auto) return oa.call(W, m); };
    W.confirm = function (m) { setRun({ lastConfirm: String(m || ''), lastConfirmAt: now() }); return getRun().auto ? true : oc.call(W, m); };
  }
  hookDialogs();

  const visible = el => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const txt = el => (el.value || el.innerText || el.textContent || el.title || el.alt || '').trim();

  /** زر «إضافة» في صفحة قائمة الاستبانات (أيقونة +) */
  function findAddButton() {
    const direct = document.getElementById('ctl00_applicationPageContentPlaceHolder_ImgAdd') ||
      document.querySelector('input[type=image][id$="ImgAdd"],input[type=image][src*="TBAdd"]');
    if (direct && visible(direct)) return direct;
    const c = Array.from(document.querySelectorAll('input[type=image],img,a,button,input[type=button]')).filter(visible);
    return c.find(e => /اضافة|إضافة|جديد|add|new/i.test((e.title || '') + ' ' + (e.alt || '') + ' ' + (e.id || '') + ' ' + (e.getAttribute('src') || '') + ' ' + (e.getAttribute('onclick') || '') + ' ' + txt(e)))
      || null;
  }
  /** زر إغلاق نافذة الاستمارة (X الحمراء أعلى النافذة) — يُبحث عنه في هذه الصفحة وفي الصفحة الأم */
  function findCloseButton(doc) {
    const dlg = doc.querySelector('dialog[open]');
    const known = doc.querySelector('#dialog-close') || (dlg && dlg.querySelector('a,input[type=button],button,img'));
    if (known && visible(known)) return known;
    const c = Array.from(doc.querySelectorAll('a,img,input,button,span,div')).filter(e => visible(e) && e.children.length === 0);
    return c.find(e => /^[xX×✕]$/.test(txt(e))) ||
      c.find(e => /اغلاق|إغلاق|close/i.test((e.title || '') + ' ' + (e.alt || '') + ' ' + (e.id || '') + ' ' + (e.className || '') + ' ' + (e.getAttribute('src') || '') + ' ' + (e.getAttribute('onclick') || '')))
      || null;
  }
  function formSelect() {
    return Array.from(document.querySelectorAll('select')).find(s => !isRatingSelect(s) && visible(s) &&
      Array.from(s.options).some(o => /استبان/.test(o.text))) || null;
  }
  function typeOfText(t) { return /أولياء|اولياء/.test(t) ? 'parent' : /الطلبة|الطلاب/.test(t) ? 'student' : null; }
  function pendingTypes() {
    const recs = Object.values(loadStore().recs);
    return ['parent', 'student'].filter(t => recs.some(r => r.type === t && r.status === 'pending'));
  }
  function status(t) { setRun({ status: t, statusAt: now() }); }
  const dialogOpenHere = () => !!document.querySelector('dialog[open]');
  function stopAuto(reason) {
    setRun({ auto: false, stopReason: reason || '' });
    if (reason) try { (W.__origAlert || console.log)(reason); } catch (e) {}
  }

  /** خطوة واحدة داخل نافذة الاستمارة أثناء التشغيل التلقائي */
  function autoFormStep() {
    const run = getRun(); if (!run.auto) return;
    setRun({ formAlive: now() });
    // بعد الحفظ: ننتظر رسالة الموقع ثم نغلق النافذة
    if (run.stage === 'saved') {
      const msg = run.lastMsgAt > run.savedAt ? run.lastMsg : '';
      const waited = now() - run.savedAt;
      if (msg && !/تم|نجاح|بنجاح/.test(msg)) {
        const st = loadStore(); const r = st.recs[run.curKey]; if (r) { r.status = 'pending'; saveStore(st); }
        setRun({ stage: '' }); stopAuto('توقفت المزامنة — رسالة من الموقع: ' + msg); return;
      }
      if (msg || waited > 3500) {
        const st = loadStore(); const r = st.recs[run.curKey]; if (r) { r.status = 'done'; r.at = new Date().toISOString(); saveStore(st); }
        let close = null;
        try { close = (window.parent !== window ? findCloseButton(window.parent.document) : null) || findCloseButton(document); } catch (e) {}
        setRun({ stage: 'closing', closingAt: now(), done: (run.done || 0) + 1 });
        status('تم حفظ رد — جارٍ إغلاق الاستمارة');
        if (close) close.click();
      }
      return;
    }
    if (run.stage === 'closing') return;
    const types = pendingTypes();
    if (!types.length) { stopAuto('✅ انتهت المزامنة — تم حفظ كل الردود.'); return; }
    // اختيار الاستبانة المناسبة في القائمة المنسدلة
    const fs = formSelect();
    const wanted = types[0];
    if (fs) {
      const curT = typeOfText(fs.options[fs.selectedIndex] ? fs.options[fs.selectedIndex].text : '');
      if (curT !== wanted) {
        const opt = Array.from(fs.options).find(o => typeOfText(o.text) === wanted);
        if (!opt) { stopAuto('لم أجد استبانة ' + TYPE_AR[wanted] + ' في قائمة الاستمارات.'); return; }
        if (now() - (run.pickAt || 0) > 4000) { fs.value = opt.value; fire(fs, 'change'); setRun({ pickAt: now() }); status('اختيار استبانة ' + TYPE_AR[wanted]); }
        return; // ننتظر تحميل بنود الاستبانة
      }
    }
    const sels = ratingSelects();
    if (sels.length < 10) return;
    const type = detectType(sels);
    if (type !== wanted) return;
    const rec = nextPending(type); if (!rec) return;
    const err = fillForm(rec);
    if (err) { stopAuto('توقفت المزامنة: ' + err); return; }
    const save = findSaveButton();
    if (!save) { stopAuto('لم أجد زر «حفظ» في الاستمارة.'); return; }
    const k = keyOf(rec.type, rec.sid);
    const st = loadStore(); st.recs[k].status = 'saving'; saveStore(st);
    setRun({ stage: 'saved', savedAt: now(), curKey: k });
    status('تمت تعبئة رد ' + rec.name + ' — جارٍ الحفظ');
    setTimeout(() => save.click(), 400);
  }

  /** خطوة واحدة في صفحة القائمة أثناء التشغيل التلقائي: إنهاء الرد السابق ثم فتح استمارة جديدة */
  function autoListStep() {
    const run = getRun(); if (!run.auto) return;
    const open = dialogOpenHere() || now() - (run.formAlive || 0) < 3000;
    // رد تم ضغط «حفظ» له وأُغلقت نافذته (الموقع يغلقها بنفسه بعد الحفظ أحيانًا)
    if ((run.stage === 'saved' || run.stage === 'closing') && !open && now() - (run.savedAt || 0) > 2500) {
      const msg = run.lastMsgAt > run.savedAt ? run.lastMsg : '';
      const st = loadStore(); const r = st.recs[run.curKey];
      if (msg && !/تم|نجاح|بنجاح/.test(msg)) {
        if (r) { r.status = 'pending'; saveStore(st); }
        setRun({ stage: '' }); stopAuto('توقفت المزامنة — رسالة من الموقع: ' + msg); return;
      }
      if (r && r.status !== 'done') { r.status = 'done'; r.at = new Date().toISOString(); saveStore(st); }
      setRun({ stage: '', addAt: 0, addTries: 0 }); status('تم حفظ رد ' + (r ? r.name : ''));
      return;
    }
    if (run.stage === 'closing' && open && now() - (run.closingAt || 0) > 6000) {
      const d = document.querySelector('dialog[open]'); if (d) try { d.close(); } catch (e) {}
      return;
    }
    if (open) { setRun({ addTries: 0 }); return; }                       // توجد استمارة مفتوحة
    if (!pendingTypes().length) { stopAuto('✅ انتهت المزامنة — تم حفظ كل الردود.'); return; }
    if (now() - (run.addAt || 0) < 10000) return;                        // ننتظر فتح النافذة
    if ((run.addTries || 0) >= 2) {
      stopAuto('ضغطت زر «إضافة» لكن لم تُفتح الاستمارة. اضغط ⊕ بنفسك لترى ماذا يحدث، ثم أرسل «معلومات الصفحة» للمطوّر.'); return;
    }
    const add = findAddButton();
    if (!add) { stopAuto('لم أجد زر «إضافة» في صفحة الاستبانات. أرسل «معلومات الصفحة» للمطوّر.'); return; }
    setRun({ addAt: now(), stage: '', addTries: (run.addTries || 0) + 1 });
    status('فتح استمارة جديدة (زر ' + (add.id || add.tagName) + ')');
    add.click();
  }

  /** صفحة رسائل الموقع (Messages.aspx) التي تظهر بعد الحفظ أو عند الخطأ: نقرأ نصها، ونضغط «موافق» أثناء التشغيل */
  function handleMessagesPage() {
    if (!/Messages\.aspx/i.test(location.pathname)) return false;
    const text = (document.body.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 300);
    const run = getRun();
    if (text && !/؟/.test(text) && (run.lastMsg !== text || now() - (run.lastMsgAt || 0) > 5000)) setRun({ lastMsg: text, lastMsgAt: now() });
    if (run.auto && !window.__svMsgClicked) {
      const ok = Array.from(document.querySelectorAll('input[type=button],input[type=submit],button,a,img')).find(visible);
      if (ok) { window.__svMsgClicked = true; setTimeout(() => ok.click(), 500); }
    }
    return true;
  }

  /** معلومات تشخيصية عن الصفحة (أزرار، صور، قوائم، إطارات) لإرسالها للمطوّر عند أي مشكلة */
  function diagnostics() {
    const pick = sel => Array.from(document.querySelectorAll(sel)).filter(e => visible(e) && (e.id || e.getAttribute('onclick') || e.tagName === 'INPUT' || e.closest('dialog'))).slice(0, 80).map(e =>
      [e.tagName, e.id, e.name, e.type, e.title, e.alt, (e.getAttribute('src') || '').slice(-60), (e.getAttribute('onclick') || '').slice(0, 80), txt(e).slice(0, 40)].join(' | '));
    return ['URL: ' + location.href, '--- buttons/images/links:', ...pick('input,img,button,a'),
      '--- selects:', ...Array.from(document.querySelectorAll('select')).map(s => s.name + ' :: ' + Array.from(s.options).slice(0, 7).map(o => o.value + '=' + o.text).join(' ; ')),
      '--- iframes:', ...Array.from(document.querySelectorAll('iframe')).map(f => f.id + ' ' + f.src + ' visible=' + visible(f)),
      '--- dialogs:', ...Array.from(document.querySelectorAll('dialog')).map(d => 'open=' + d.open + ' ' + d.innerHTML.slice(0, 400)),
      '--- run:', JSON.stringify(getRun()).slice(0, 600),
      '--- showModalDialog:', (W.showModalDialog ? String(W.showModalDialog).slice(0, 1500) : 'none')].join('\n');
  }

  /* ---------------- الواجهة ---------------- */
  const CSS = `
  #svSync{position:fixed;left:14px;bottom:14px;z-index:2147483647;width:300px;font:13px/1.7 Tahoma,Arial,sans-serif;direction:rtl;
    background:#fff;border:2px solid #7d2d32;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);color:#222}
  #svSync .hd{background:#7d2d32;color:#fff;padding:6px 10px;border-radius:9px 9px 0 0;font-weight:bold;display:flex;justify-content:space-between;align-items:center;cursor:pointer}
  #svSync .bd{padding:10px}
  #svSync button{font:bold 12.5px Tahoma,Arial;border:0;border-radius:8px;padding:7px 10px;margin:3px 0;cursor:pointer;width:100%}
  #svSync .p{background:#7d2d32;color:#fff} #svSync .g{background:#14876e;color:#fff} #svSync .s{background:#eee;color:#333}
  #svSync textarea{width:100%;height:70px;box-sizing:border-box;font-size:11px}
  #svSync .msg{margin:6px 0;padding:6px;border-radius:6px;background:#f6f1e4} #svSync .err{background:#fde8e6;color:#8a1f12}
  #svSync .ok{background:#e6f4ee;color:#0e5c4b} #svSync.min .bd{display:none}`;

  function ui() {
    let box = document.getElementById('svSync');
    if (!box) {
      const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      box = document.createElement('div'); box.id = 'svSync';
      box.innerHTML = '<div class="hd"><span>🔄 استبانات ← البوابة التعليمية</span><span>—</span></div><div class="bd"></div>';
      box.querySelector('.hd').onclick = () => box.classList.toggle('min');
      document.body.appendChild(box);
    }
    return box.querySelector('.bd');
  }

  let current = null; let lastMode = '';

  function renderSettingsPanel(msg) {
    const bd = ui(); lastMode = 'settings';
    bd.innerHTML =
      '<div class="msg">سجّل الدخول بحسابك في <b>بوابة المعلم</b> (يلزم صلاحية «النقل التلقائي»).</div>' +
      '<input id="svCiv" placeholder="الرقم المدني" inputmode="numeric" style="width:100%;box-sizing:border-box;margin:3px 0">' +
      '<input id="svPw" type="password" placeholder="كلمة المرور" style="width:100%;box-sizing:border-box;margin:3px 0">' +
      '<button class="p" id="svLogin">دخول</button>' +
      '<div id="svMsg" class="msg' + (msg ? ' err' : '') + '"' + (msg ? '' : ' style="display:none"') + '>' + (msg || '') + '</div>';
    const go = () => {
      const b = bd.querySelector('#svLogin'); b.disabled = true; b.textContent = 'جارٍ الدخول…';
      api('login', [bd.querySelector('#svCiv').value.trim(), bd.querySelector('#svPw').value, false]).then(r => {
        if (r.moveMarks !== true && r.permAdmin !== true) { renderSettingsPanel('ليست لديك صلاحية «النقل التلقائي» في بوابة المعلم.'); return; }
        GM_setValue('tok', r.token); GM_setValue('name', r.name || ''); GM_setValue('svPushErr', ''); lastSig = ''; renderImportPanel();
      }).catch(e => renderSettingsPanel(e.message));
    };
    bd.querySelector('#svLogin').onclick = go;
    bd.querySelector('#svPw').onkeydown = e => { if (e.key === 'Enter') go(); };
  }

  function renderImportPanel() {
    if (!hasCfg()) { renderSettingsPanel(); return; }
    const bd = ui(); lastMode = 'import';
    const sp = stats('parent'), ss = stats('student');
    bd.innerHTML =
      '<div class="msg">' + String(GM_getValue('name', '')).replace(/</g, '&lt;') + '</div>' +
      '<div class="msg">أولياء الأمور: تمت ' + sp.done + ' من ' + sp.total + '<br>الطلبة: تمت ' + ss.done + ' من ' + ss.total + '</div>' +
      '<button class="p" id="svImport">📥 جلب الردود الجديدة من بوابة أولياء الأمور</button>' +
      (getRun().auto ? '<button class="s" id="svStop">⏸ إيقاف المزامنة التلقائية</button>'
                     : '<button class="g" id="svStart">▶ بدء المزامنة التلقائية</button>') +
      (getRun().stopReason ? '<div class="msg">' + getRun().stopReason + '</div>' : '') +
      (getRun().auto && getRun().status ? '<div class="msg ok">⏳ ' + getRun().status + '</div>' : '') +
      '<button class="s" id="svDiag">نسخ معلومات الصفحة (للمطوّر)</button>' +
      '<div class="msg' + (GM_getValue('svPushErr', '') ? ' err' : '') + '">عمود «تمت المزامنة» في جوجل شيت: ' +
        (sheetPending().length ? 'بانتظار كتابة «نعم» لـ ' + sheetPending().length + ' رد' : 'محدّث ✅') +
        (GM_getValue('svPushErr', '') ? '<br>' + GM_getValue('svPushErr', '') : '') + '</div>' +
      '<button class="s" id="svPush">كتابة «نعم» في جوجل شيت الآن</button>' +
      '<button class="s" id="svCopyDone">نسخ الأرقام المدرسية التي تمت مزامنتها</button>' +
      '<button class="s" id="svReset">مسح البيانات المحفوظة</button>' +
      '<button class="s" id="svCfg">تسجيل الخروج من بوابة المعلم</button>' +
      '<div id="svMsg"></div>' +
      '<div style="font-size:11.5px;color:#666">بعد الجلب اضغط «بدء المزامنة التلقائية» واترك الصفحة مفتوحة حتى تنتهي. إن أُعيد تحميل الصفحة واختفت هذه النافذة فاضغط الزر في شريط الإشارات المرجعية مرة أخرى، فتكمل من حيث توقفت.</div>';
    bd.querySelector('#svImport').onclick = () => {
      const out = bd.querySelector('#svMsg'), btn = bd.querySelector('#svImport');
      btn.disabled = true; out.className = 'msg'; out.textContent = '⏳ جارٍ جلب الردود من بوابة أولياء الأمور…';
      fetchFromServer().then(r => {
        out.className = 'msg ok';
        out.textContent = ['parent', 'student'].map(t => TYPE_AR[t] + ': ' + r[t].added + ' رد جديد' + (r[t].skipped ? ' (تجاهل ' + r[t].skipped + ' صف غير مكتمل)' : '')).join(' — ');
        setTimeout(() => { lastSig = ''; renderImportPanel(); }, 2500);
      }).catch(e => { btn.disabled = false; out.className = 'msg err'; out.textContent = e.message; if (!tok()) setTimeout(() => renderSettingsPanel(e.message), 1500); });
    };
    const b1 = bd.querySelector('#svStart'), b2 = bd.querySelector('#svStop');
    if (b1) b1.onclick = () => {
      if (!pendingTypes().length) { alert('لا توجد ردود متبقية. اضغط «جلب الردود الجديدة» أولًا.'); return; }
      // نعيد أي رد بقي «قيد الحفظ» من تشغيل سابق إلى الانتظار
      const st = loadStore(); Object.values(st.recs).forEach(r => { if (r.status === 'saving') r.status = 'pending'; }); saveStore(st);
      setRun({ auto: true, stage: '', addAt: 0, addTries: 0, stopReason: '', formAlive: 0, status: 'بدء المزامنة…' }); lastMode = ''; renderImportPanel();
    };
    if (b2) b2.onclick = () => { stopAuto('أوقفت المزامنة يدويًا.'); lastMode = ''; renderImportPanel(); };
    bd.querySelector('#svDiag').onclick = () => navigator.clipboard.writeText(diagnostics()).then(() => alert('تم نسخ معلومات الصفحة. الصقها في المحادثة.'));
    bd.querySelector('#svPush').onclick = () => {
      const out = bd.querySelector('#svMsg'); out.className = 'msg'; out.textContent = '⏳ جارٍ التحديث…';
      pushSheetMarks(true, (ok, n) => { out.className = 'msg ' + (ok ? 'ok' : 'err');
        out.textContent = ok ? 'تم تحديث عمود «تمت المزامنة» (' + (n || 0) + ' رد).' : GM_getValue('svPushErr', 'تعذّر التحديث');
        setTimeout(() => { lastSig = ''; renderImportPanel(); }, 1800); });
    };
    bd.querySelector('#svCopyDone').onclick = () => {
      const ids = Object.values(loadStore().recs).filter(r => r.status === 'done').map(r => TYPE_AR[r.type] + '\t' + r.sid);
      navigator.clipboard.writeText(ids.join('\n')).then(() => alert('تم نسخ ' + ids.length + ' رقم.'));
    };
    bd.querySelector('#svCfg').onclick = () => { GM_setValue('tok', ''); renderSettingsPanel(); };
    bd.querySelector('#svReset').onclick = () => {
      if (confirm('سيتم مسح كل الردود المستوردة وحالة المزامنة من هذا المتصفح. متأكد؟')) { saveStore({ recs: {} }); renderImportPanel(); }
    };
  }

  function renderFormPanel(type) {
    const bd = ui(); lastMode = 'form:' + type;
    if (getRun().auto) {
      const s0 = stats(); bd.innerHTML = '<div class="msg ok">⏳ المزامنة التلقائية تعمل… تمت ' + s0.done + ' من ' + s0.total + '</div>' +
        '<button class="s" id="svStop2">⏸ إيقاف</button><button class="s" id="svDiag2">نسخ معلومات الصفحة (للمطوّر)</button>';
      bd.querySelector('#svStop2').onclick = () => { stopAuto('أوقفت المزامنة يدويًا.'); lastMode = ''; };
      bd.querySelector('#svDiag2').onclick = () => navigator.clipboard.writeText(diagnostics()).then(() => alert('تم النسخ.'));
      return;
    }
    const s = stats(type);
    current = nextPending(type);
    if (!current) {
      bd.innerHTML = '<div class="msg ok">لا توجد ردود متبقية لاستبانة ' + TYPE_AR[type] + ' (تمت ' + s.done + ' من ' + s.total + ').</div>' +
        '<div style="font-size:11.5px">لجلب ردود جديدة: من نافذة المزامنة في صفحة قائمة الاستبانات.</div>';
      return;
    }
    bd.innerHTML =
      '<div class="msg"><b>استبانة ' + TYPE_AR[type] + '</b> — المتبقي ' + s.pending + ' من ' + s.total + '<br>' +
      'الطالب: ' + current.name + '<br>' + current.grade + ' / ' + current.sec + ' — ' + current.sid + '</div>' +
      '<button class="p" id="svFill">١) تعبئة الاستمارة بهذا الرد</button>' +
      '<button class="g" id="svDone">٣) تم الحفظ ✓ — الرد التالي</button>' +
      '<button class="s" id="svSkip">تخطي هذا الرد</button>' +
      '<div id="svMsg" class="msg">بعد التعبئة راجع الاستمارة ثم اضغط «حفظ» في الموقع (الخطوة ٢).</div>';
    bd.querySelector('#svFill').onclick = () => {
      const err = fillForm(current); const out = bd.querySelector('#svMsg');
      if (err) { out.className = 'msg err'; out.textContent = err; }
      else { out.className = 'msg ok'; out.textContent = 'تمت التعبئة. راجعها ثم اضغط «حفظ» في الموقع، وبعد نجاح الحفظ اضغط الخطوة ٣.'; }
    };
    bd.querySelector('#svDone').onclick = () => { setStatus(current, 'done'); renderFormPanel(type); };
    bd.querySelector('#svSkip').onclick = () => { setStatus(current, 'skipped'); renderFormPanel(type); };
  }

  /* وضع الإشارة المرجعية: يُحقن السكربت نفسه في نوافذ الاستمارة والرسائل داخل الصفحة (نفس الموقع) كلما فُتحت */
  function injectFrames(win) {
    let frames = [];
    try { frames = Array.from(win.document.querySelectorAll('iframe,frame')); } catch (e) { return; }
    frames.forEach(f => {
      try {
        const w = f.contentWindow, d = f.contentDocument;
        if (!w || !d || !d.body || d.readyState === 'loading') return;
        if (!w.__hmSv && !w.__hmSvInj) {        // نافذة جديدة (أو أُعيد تحميلها): يُحمَّل السكربت فيها مرة واحدة
          w.__hmSvInj = 1; const sc = d.createElement('script'); sc.charset = 'utf-8'; sc.src = SELF + '?v=' + Date.now(); d.body.appendChild(sc);
        }
        injectFrames(w);
      } catch (e) {}
    });
  }
  window.__hmSv.show = () => { const b = document.getElementById('svSync'); if (b) { b.style.display = ''; b.classList.remove('min'); } lastSig = ''; tick(); };

  let lastSig = '';
  function tick() {
    injectFrames(window);
    if (!document.body) return;
    if (handleMessagesPage()) return;
    const run = getRun();
    const sels = ratingSelects();
    const isForm = sels.length >= 10 || !!formSelect();
    if (isForm) {
      if (run.auto) autoFormStep();
      const type = sels.length >= 10 ? detectType(sels) : null;
      const sig = 'form:' + type + ':' + !!getRun().auto + ':' + stats().done;
      if (type && sig !== lastSig) { lastSig = sig; lastMode = ''; renderFormPanel(type); }
    } else if (window.top === window.self && /Questionaire/i.test(location.pathname)) {
      if (run.auto) autoListStep();
      pushSheetMarks(false);
      const r2 = getRun();
      const sig = 'list:' + !!r2.auto + ':' + stats().done + ':' + (r2.stopReason || '') + ':' + (r2.status || '') + ':' + sheetPending().length + ':' + GM_getValue('svPushErr', '');
      if (sig !== lastSig && lastMode !== 'settings') { lastSig = sig; lastMode = ''; renderImportPanel(); }
    }
  }
  setInterval(tick, 1200);
  if (window.top === window.self && !/Questionaire/i.test(location.pathname) && !ratingSelects().length && !formSelect()) {
    setTimeout(() => { if (!document.getElementById('svSync')) alert('افتح صفحة «استبانات تطوير الأداء» في البوابة التعليمية ثم اضغط الزر مرة أخرى.'); }, 1500);
  }
  tick();
})();
