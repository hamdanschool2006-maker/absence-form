// ==UserScript==
// @name         رصد الدرجات — بوابة المعلم
// @namespace    https://hamdanschool2006-maker.github.io/absence-form/
// @version      1.0
// @description  يُظهر زر «رصد الدرجات من بوابة المعلم» في صفحة إدخال الدرجات بالبوابة التعليمية
// @match        https://moe.gov.om/SMS/ExamsUI/MarksDataEntry.aspx*
// @match        https://*.moe.gov.om/SMS/ExamsUI/MarksDataEntry.aspx*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  if (window.top !== window.self) return;   // لا يعمل داخل الإطار المخفي الذي يفتحه السكربت نفسه
  // السكربت الفعلي يُحمَّل من بوابة المعلم في كل مرة، فأي تحديث له يصل دون إعادة تثبيت
  var s = document.createElement('script');
  s.charset = 'utf-8';
  s.src = 'https://hamdanschool2006-maker.github.io/absence-form/moe-marks.js?v=' + Date.now();
  document.body.appendChild(s);
})();
