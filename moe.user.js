// ==UserScript==
// @name         غياب ← البوابة التعليمية — بوابة المعلم
// @namespace    https://hamdanschool2006-maker.github.io/absence-form/
// @version      1.0
// @description  يُظهر زر «غياب ← البوابة التعليمية» في صفحة تسجيل الغياب والتأخر الصباحي، فينقل غياب الطلاب من بوابة المعلم
// @match        https://moe.gov.om/SMS/StudentAttendanceUI/StudentAttendanceSheet.aspx*
// @match        https://*.moe.gov.om/SMS/StudentAttendanceUI/StudentAttendanceSheet.aspx*
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  if (window.top !== window.self) return;   // لا يعمل داخل الإطار المخفي الذي يفتحه السكربت نفسه
  // زر عائم؛ وبالضغط عليه يُحمَّل السكربت الفعلي moe.js من بوابة المعلم (أحدث نسخة دائمًا)
  var b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'غياب ← البوابة';
  b.title = 'نقل غياب الطلاب من بوابة المعلم';
  b.style.cssText = 'position:fixed;bottom:22px;left:22px;z-index:2147483646;background:#7a1c22;color:#fff;border:0;border-radius:28px;padding:12px 20px;font:bold 15px Tahoma,Arial;box-shadow:0 6px 18px rgba(0,0,0,.3);cursor:pointer';
  b.onclick = function () {
    if (window.__hmMoe) { window.__hmMoe.show(); return; }
    var s = document.createElement('script');
    s.charset = 'utf-8';
    s.src = 'https://hamdanschool2006-maker.github.io/absence-form/moe.js?v=' + Date.now();
    s.onerror = function () { alert('تعذر تحميل زر بوابة المعلم. تحقق من الإنترنت.'); };
    document.body.appendChild(s);
  };
  document.body.appendChild(b);
})();
