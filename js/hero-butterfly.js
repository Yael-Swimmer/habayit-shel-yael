/*
 * פרפר לבן קטן שמתעופף בתוך איור הפתיח בלבד (נחתך בקצוות האיור, לא יוצא ממנו).
 * מחזור: מתעופף בחדר -> מתקרב ונוחת על העציץ הגדול שעל הריצפה -> נח עם כנפיים מקופלות -> ממריא שוב.
 * כנפיים מרפרפות ב-CSS. מכבד "הפחתת תנועה" ועוצר כשהאיור מחוץ למסך.
 */
(function () {
  var stage = document.querySelector("#hero-art .hero-art-stage");
  if (!stage) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var W = 2000;                       // רוחב הפנורמה (פיקסלים) - המסלול מחושב בהם
  var PERCH = { x: 1203, y: 538 };    // שפת העציץ הגדול על הריצפה (הצד הימני)
  var CYCLE = 36;                     // שניות במחזור שלם
  var T_APPROACH = 19, T_LAND = 24, T_LEAVE = 31, T_AWAY = 35;   // מתי מתחילים להתקרב / נוחתים / ממריאים / חוזרים לתעופה חופשית

  // הפרפר מצויר ביד (כנף אחת מהקובץ של יעל, והשנייה שיקוף שלה)
  var VER = "?v=60";
  var SVG =
    '<img class="hb-wing hb-wing-l" src="images/butterfly-wing-l.png' + VER + '" alt="" draggable="false">' +
    '<img class="hb-wing hb-wing-r" src="images/butterfly-wing-r.png' + VER + '" alt="" draggable="false">';

  var el = document.createElement("div");
  el.className = "hero-butterfly";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = SVG;
  stage.appendChild(el);

  var raf = 0, visible = true, skew = 0;

  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  // מסלול התעופפות חופשי בתוך החדר (פיקסלים של הפנורמה). בטלפון מוצג רק החלק המרכזי - המסלול נשאר בו
  function wander(t) {
    return {
      x: 1000 + 300 * Math.sin(t * 0.23) + 85 * Math.sin(t * 0.61 + 1.2),
      y: 360 + 210 * Math.sin(t * 0.17 + 0.6) + 60 * Math.sin(t * 0.43)
    };
  }

  // w = כמה "נוחת": 0 = תעופה חופשית, 1 = עומד על העציץ
  function landing(c) {
    if (c < T_APPROACH) return 0;
    if (c < T_LAND) return ease((c - T_APPROACH) / (T_LAND - T_APPROACH));
    if (c < T_LEAVE) return 1;
    if (c < T_AWAY) return 1 - ease((c - T_LEAVE) / (T_AWAY - T_LEAVE));
    return 0;
  }

  function place(t) {
    var c = ((t % CYCLE) + CYCLE) % CYCLE;
    var w = landing(c);
    var p = wander(t);
    var flutter = 8 * Math.sin(t * 6.3) * (1 - w);
    return { x: p.x + (PERCH.x - p.x) * w, y: p.y + (PERCH.y - p.y) * w + flutter, w: w };
  }

  function draw(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    var t = now / 1000 + skew;
    var p = place(t), q = place(t + 0.08);
    var k = stage.clientWidth / W;
    var size = stage.clientWidth * 0.015;                      // רוחב הפרפר (קטן)
    var tilt = Math.max(-1, Math.min(1, (q.x - p.x) / 12)) * 0.4 * (1 - p.w);   // נוטה לכיוון התנועה, ישר כשנח
    el.style.width = size + "px";
    el.style.transform = "translate3d(" + (p.x * k - size / 2).toFixed(1) + "px," + (p.y * k - size * 0.41).toFixed(1) + "px,0) rotate(" + tilt.toFixed(3) + "rad)";
    el.classList.toggle("is-perched", p.w > 0.97);
    if (!el.classList.contains("is-on")) el.classList.add("is-on");
    raf = requestAnimationFrame(draw);
  }

  function start() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw); }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }).observe(stage);
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });

  // כלי בדיקה בלבד: ?heroartdebug מאפשר לקפוץ לנקודה במחזור
  if (/[?&]heroartdebug/.test(location.search)) {
    window.__butterfly = { jumpToCycle: function (c) { skew = c - (performance.now() / 1000) % CYCLE; } };
  }
  start();
})();
