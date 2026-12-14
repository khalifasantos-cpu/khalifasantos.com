(function(){
  "use strict";
  var data = JSON.parse(document.getElementById("stories-data").textContent);
  var stories = data.stories, WA = data.wa;
  var viewer = document.getElementById("viewer");
  var frame = viewer.querySelector(".frame");
  var bars = viewer.querySelector(".bars");
  var stage = viewer.querySelector(".stage");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = -1, opener = null, pressT = 0, startY = 0, startX = 0, holdTimer = null, vid = null, heldVid = false;
  var ICON_SND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';

  function waLink(text){ return "https://wa.me/" + WA + "?text=" + encodeURIComponent(text); }

  function build(i){
    var s = stories[i], media;
    var ovl = s.logosHtml || "";
    if (s.video) {
      media = '<div class="media contain vid"><video src="' + s.video.src + '" poster="' + s.video.poster + '" playsinline autoplay muted preload="auto"></video>' +
        '<button class="snd" type="button">' + ICON_SND + '<span>Activer le son</span></button>' + ovl + '</div>';
    } else if (s.img) {
      media = '<div class="media' + (s.contain ? ' contain" style="background:' + s.contain : '') + '"><img src="' + s.img + '" alt="" decoding="async">' + ovl + '</div>';
    } else {
      media = '<div class="media"><div class="art t-' + s.theme + (s.poster ? ' poster' : '') + '">' + s.artInner + '</div>' + ovl + '</div>';
    }
    stage.innerHTML =
      '<div class="slide">' + media +
      '<div class="txt"><div class="kicker">' + s.kicker + '</div><h3>' + s.title + '</h3>' +
      '<p class="what">' + s.what + '</p><p class="rl"><b>Mon rôle.</b> ' + s.roleShort + '</p>' + (s.orgsHtml || "") +
      '<a class="btn btn-wa btn-2l" href="' + waLink(s.wa) + '" target="_blank" rel="noopener">' + data.waIcon +
      '<span><b>M’écrire sur WhatsApp</b><small>À propos de ce projet</small></span></a></div></div>';
    vid = s.video ? stage.querySelector("video") : null;
    if (vid) setupVideo();
    var n = stories[i + 1];
    if (n && n.img) { var im = new Image(); im.src = n.img; }
  }

  function setupVideo(){
    var snd = stage.querySelector(".snd");
    vid.addEventListener("timeupdate", function(){
      var b = bars.querySelector(".cur b");
      if (b && vid.duration) b.style.width = (vid.currentTime / vid.duration * 100) + "%";
    });
    vid.addEventListener("ended", function(){ go(cur + 1); });
    snd.addEventListener("click", function(e){
      e.stopPropagation();
      vid.muted = !vid.muted;
      if (!vid.muted) vid.play().catch(function(){});
      snd.classList.toggle("on", !vid.muted);
      snd.querySelector("span").textContent = vid.muted ? "Activer le son" : "Couper le son";
    });
    var p = vid.play(); if (p && p.catch) p.catch(function(){});
  }

  function renderBars(){
    var isVid = !!stories[cur].video;
    bars.innerHTML = stories.map(function(_, k){
      return '<i class="' + (k < cur ? "done" : k === cur ? "cur" + (isVid ? " vid" : "") : "") + '"><b></b></i>';
    }).join("");
    var c = bars.querySelector(".cur b");
    if (c && !reduce && !isVid) c.addEventListener("animationend", function(){ go(cur + 1); }, { once: true });
  }

  function go(i){
    if (i < 0) i = 0;
    if (i >= stories.length) { close(); return; }
    cur = i; build(i); renderBars();
    var b = document.querySelector('.bubble[data-i="' + i + '"]');
    if (b) b.classList.add("seen");
  }

  function open(i, el){
    opener = el || null;
    viewer.hidden = false;
    document.documentElement.style.overflow = "hidden";
    viewer.classList.remove("paused");
    if (!history.state || !history.state.story) history.pushState({ story: 1 }, "");
    go(i);
    viewer.setAttribute("tabindex", "-1"); viewer.focus({ preventScroll: true });
  }

  function close(fromPop){
    if (viewer.hidden) return;
    viewer.hidden = true;
    document.documentElement.style.overflow = "";
    stage.innerHTML = ""; bars.innerHTML = ""; cur = -1; vid = null;
    if (!fromPop && history.state && history.state.story) history.back();
    if (opener) opener.focus({ preventScroll: true });
  }

  document.querySelectorAll("[data-open]").forEach(function(el){
    var act = function(e){ e.preventDefault(); open(+el.getAttribute("data-open"), el); };
    el.addEventListener("click", act);
    el.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.key === " ") act(e); });
  });
  viewer.querySelector(".x").addEventListener("click", function(){ close(); });
  viewer.querySelector(".varrow.l").addEventListener("click", function(){ go(cur - 1); });
  viewer.querySelector(".varrow.r").addEventListener("click", function(){ go(cur + 1); });
  window.addEventListener("popstate", function(){ close(true); });

  // Appui long = pause ; tape courte = navigation ; glisser vers le bas = fermer
  frame.addEventListener("pointerdown", function(e){
    if (e.target.closest("a,button")) return;
    pressT = Date.now(); startY = e.clientY; startX = e.clientX;
    holdTimer = setTimeout(function(){
      viewer.classList.add("paused");
      if (vid && !vid.paused) { vid.pause(); heldVid = true; }
    }, 180);
  });
  frame.addEventListener("pointerup", function(e){
    if (e.target.closest("a,button")) return;
    clearTimeout(holdTimer);
    var dt = Date.now() - pressT, dy = e.clientY - startY, dx = e.clientX - startX;
    viewer.classList.remove("paused");
    if (heldVid && vid) { vid.play().catch(function(){}); }
    heldVid = false;
    if (dy > 90 && Math.abs(dy) > Math.abs(dx)) { close(); return; }
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) { go(dx < 0 ? cur + 1 : cur - 1); return; }
    if (dt < 260) {
      var r = frame.getBoundingClientRect();
      go(e.clientX - r.left < r.width / 3 ? cur - 1 : cur + 1);
    }
  });
  frame.addEventListener("pointercancel", function(){ clearTimeout(holdTimer); viewer.classList.remove("paused"); });

  document.addEventListener("keydown", function(e){
    if (viewer.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") go(cur + 1);
    else if (e.key === "ArrowLeft") go(cur - 1);
  });

  // Vidéos d'aperçu des cartes : lecture seulement quand elles sont visibles
  var loops = document.querySelectorAll("video.vloop");
  if (reduce) loops.forEach(function(v){ v.removeAttribute("autoplay"); v.pause(); });
  else if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function(en){
      en.forEach(function(x){ if (x.isIntersecting) x.target.play().catch(function(){}); else x.target.pause(); });
    }, { threshold: 0.25 });
    loops.forEach(function(v){ io.observe(v); });
  }

  // Barre WhatsApp collante, visible une fois les boutons du haut dépassés
  var sticky = document.querySelector(".sticky"), anchor = document.querySelector(".ctas"), end = document.querySelector(".contact");
  if (sticky && anchor && "IntersectionObserver" in window) {
    var past = false, atEnd = false;
    var upd = function(){ sticky.classList.toggle("on", past && !atEnd); };
    new IntersectionObserver(function(en){ past = !en[0].isIntersecting && en[0].boundingClientRect.top < 0; upd(); }).observe(anchor);
    if (end) new IntersectionObserver(function(en){ atEnd = en[0].isIntersecting; upd(); }, { threshold: 0.2 }).observe(end);
  }
})();
