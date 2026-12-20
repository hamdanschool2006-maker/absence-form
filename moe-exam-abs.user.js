// ==UserScript==
// @name         غياب الامتحانات — بوابة المعلم
// @namespace    https://hamdanschool2006-maker.github.io/absence-form/
// @version      1.0
// @description  يُظهر زر 🚫 في صفحة «تسجيل حالات الغياب والغش» بالبوابة التعليمية: يعلّم الغائبين المرصودين في بوابة المعلم «غياب بدون عذر»
// @match        https://moe.gov.om/SMS/ExamsUI/StudentAbsenceCheat.aspx*
// @match        https://*.moe.gov.om/SMS/ExamsUI/StudentAbsenceCheat.aspx*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  if (window.top !== window.self) return;
  // السكربت الفعلي يُحمَّل من بوابة المعلم في كل مرة، فأي تحديث له يصل دون إعادة تثبيت
  var s = document.createElement('script');
  s.charset = 'utf-8';
  s.src = 'https://hamdanschool2006-maker.github.io/absence-form/moe-exam-abs.js?v=' + Date.now();
  document.body.appendChild(s);
})();
