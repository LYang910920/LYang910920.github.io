/* Homepage film. Loops: every .reel holds a <picture> with loop-KEY-h|v.webp; the video is the file of the same name with the
   ending .mp4, laid over the poster while it runs. The whole film opens in <dialog id="cine">. Nothing here knows what the films show. */
(function () {
  "use strict";
  var root = document.documentElement, film = document.getElementById("film"), dlg = document.getElementById("cine");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)"), net = navigator.connection || {}, busy = false;
  var slots = [].map.call(film.querySelectorAll(".reel"), function (el) { return { el: el, img: el.querySelector("img"), v: null, near: false, seen: 0 }; });
  function postersOnly() { return calm.matches || net.saveData === true; }
  function resting() { return busy || document.hidden || postersOnly() || root.classList.contains("still"); }
  function noop() {}

  /* one loop: made when it comes near, thrown away (with its decoder) when it is far */
  function make(s) {
    var v = document.createElement("video");
    v.muted = v.defaultMuted = v.loop = true; v.preload = "auto"; v.tabIndex = -1;
    ["muted", "loop", "playsinline", "webkit-playsinline", "x5-playsinline", "disablepictureinpicture", "disableremoteplayback"].forEach(function (a) { v.setAttribute(a, ""); });
    v.setAttribute("x5-video-player-type", "h5-page"); v.setAttribute("aria-hidden", "true");
    v.addEventListener("playing", function () { v.classList.add("on"); });
    v.addEventListener("error", function () { if (s.v === v) drop(s, true); });
    s.src = v.src = source(s); s.v = v; s.el.appendChild(v);
  }
  function drop(s, bad) {
    var v = s.v; if (!v) return;
    s.v = null; s.bad = bad ? s.src : ""; v.pause(); v.remove(); v.removeAttribute("src"); v.load();
  }
  function source(s) { return s.img.naturalWidth ? (s.img.currentSrc || s.img.src).replace(".webp", ".mp4") : ""; }     // the poster comes first

  /* at most two loops run at a time: the two that fill most of the screen */
  function sync() {
    var rest = resting(), top = slots.filter(function (s) { return s.seen > 0.04; }).sort(function (a, b) { return b.seen - a.seen; }).slice(0, 2);
    slots.forEach(function (s) {
      var src = source(s);
      if (s.v && (!s.near || postersOnly() || s.src !== src)) drop(s);
      if (src && s.near && !s.v && !rest && s.bad !== src) make(s);
      if (!s.v) return;
      if (!rest && top.indexOf(s) > -1) { if (s.v.paused) { var p = s.v.play(); if (p) p.catch(noop); } }
      else if (!s.v.paused) s.v.pause();
    });
  }
  if ("IntersectionObserver" in window) {
    var by = function (es) { return function (en) { var s = slots.filter(function (x) { return x.el === en.target; })[0]; es(s, en); }; };
    var near = new IntersectionObserver(function (l) { l.forEach(by(function (s, en) { s.near = en.isIntersecting; })); sync(); }, { rootMargin: "80% 0px" });
    var seen = new IntersectionObserver(function (l) { l.forEach(by(function (s, en) { var r = en.intersectionRect; s.seen = r.width * r.height / (window.innerWidth * window.innerHeight); })); sync(); }, { threshold: [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1] });
    slots.forEach(function (s) { near.observe(s.el); seen.observe(s.el); s.img.addEventListener("load", sync); });
  }
  document.addEventListener("visibilitychange", sync);
  if (calm.addEventListener) calm.addEventListener("change", sync);
  if (window.MutationObserver) new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["class"] });
  /* WeChat and phones that save power let a film start only after their bridge is ready or after a touch */
  document.addEventListener("WeixinJSBridgeReady", sync);
  if (window.WeixinJSBridge && window.WeixinJSBridge.invoke) window.WeixinJSBridge.invoke("getNetworkType", {}, sync);
  ["touchend", "click"].forEach(function (e) { window.addEventListener(e, sync, { passive: true }); });

  /* the whole film */
  var vid = dlg.querySelector("video"), link = dlg.querySelector(".cl"), from = null;
  if (!dlg.showModal) return;                                   // very old browsers: the button stays a plain link to the file
  function failed() { if (busy) { vid.hidden = true; link.hidden = false; link.focus(); } }
  function show(a) {
    var zh = root.getAttribute("data-lang") === "zh", url = a.href.replace(/film-(en|zh)-[hv]/, "film-" + (zh ? "zh" : "en") + "-" + (window.innerHeight > window.innerWidth ? "v" : "h"));
    from = a; busy = true; sync(); root.classList.add("cine-on");
    try { history.scrollRestoration = "manual"; history.pushState({ cine: 1 }, ""); } catch (e) {}      // "manual": going back must not scroll the page
    link.href = url; link.hidden = true; vid.hidden = false; vid.src = url; dlg.showModal(); vid.focus({ preventScroll: true });
    var p = vid.play(); if (p) p.catch(function (e) { if (e && e.name === "NotSupportedError") failed(); });
  }
  vid.addEventListener("error", failed);
  dlg.querySelector(".cx").addEventListener("click", function () { dlg.close(); });
  window.addEventListener("popstate", function () {
    if (dlg.open) dlg.close();                                  // "back" on a phone closes the film, not the page
    if (history.state && history.state.cine) return;
    setTimeout(function () {                                    // the browser looks at this setting right after the event
      try { history.scrollRestoration = "auto"; } catch (e) {}
      if (from && document.activeElement === document.body) from.focus({ preventScroll: true });
    }, 120);
  });
  dlg.addEventListener("close", function () {
    if (history.state && history.state.cine) history.back();
    busy = false; vid.pause(); vid.removeAttribute("src"); vid.load(); root.classList.remove("cine-on"); sync();
    if (from) from.focus({ preventScroll: true });
  });
  [].forEach.call(film.querySelectorAll(".fplay"), function (a) {
    a.setAttribute("role", "button"); a.setAttribute("aria-haspopup", "dialog");
    a.addEventListener("click", function (e) { e.preventDefault(); show(a); });
    a.addEventListener("keydown", function (e) { if (e.key === " ") { e.preventDefault(); show(a); } });
  });
})();
