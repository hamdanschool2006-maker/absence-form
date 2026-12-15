// ==UserScript==
// @name         استبانات ← البوابة التعليمية (بوابة المعلم)
// @namespace    https://hamdanschool2006-maker.github.io/absence-form/
// @version      1.0
// @description  يجلب ردود استبانات أولياء الأمور والطلبة من بوابة أولياء الأمور ويُدخلها في «استبانات تطوير الأداء» بالبوابة التعليمية
// @match        https://moe.gov.om/SMS/*
// @match        https://*.moe.gov.om/SMS/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  // اختياري: بديل الزر في شريط الإشارات المرجعية، فيعمل السكربت تلقائيًا في كل صفحة ونافذة دون ضغط الزر بعد إعادة التحميل.
  // لا يُحمَّل إلا في صفحة الاستبانات ونوافذها (الاستمارة والرسائل)
  if (!/Questionaire|Messages\.aspx/i.test(location.pathname) && window.top === window.self) return;
  var s = document.createElement('script');
  s.charset = 'utf-8';
  s.src = 'https://hamdanschool2006-maker.github.io/absence-form/moe-surveys.js?v=' + Date.now();
  document.body.appendChild(s);
})();
