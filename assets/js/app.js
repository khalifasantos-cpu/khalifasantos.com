(function(){
  "use strict";
  var data = JSON.parse(document.getElementById("stories-data").textContent);
  var stories = data.stories, WA = data.wa;
  var viewer = document.getElementById("viewer");
  var frame = viewer.querySelector(".frame");
  var bars = viewer.querySelector(".bars");
  var stage = viewer.querySelector(".stage");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = -1, opener = null, pressT = 0, startY = 0, startX = 0, holdTimer = null;

  function waLink(text){ return "https://wa.me/" + WA + "?text=" + encodeURIComponent(text); }

  function build(i){
    var s = stories[i];
    var art = s.wide
      ? '<div class="art wide t-' + s.theme + '"><img src="' + s.wide + '" alt="" decoding="async"></div>'
      : s.img
      ? '<div class="art t-' + s.theme + (s.contain ? ' contain" style="background:' + s.contain : '') + '"><img src="' + s.img + '" alt="" decoding="async"></div>'
      : '<div class="art t-' + s.theme + '">' + s.artInner + '</div>';
    var orgs = s.orgsHtml || "";
    stage.innerHTML =
      '<div class="slide">' + art + '<div class="shade"></div>' +
      '<div class="txt"><div class="kicker">' + s.kicker + '</div><h3>' + s.title + '</h3>' +
      '<p class="what">' + s.what + '</p><p class="rl"><b>Mon rôle.</b> ' + s.roleShort + '</p>' + orgs +
      '<a class="btn btn-wa" href="' + waLink(s.wa) + '" target="_blank" rel="noopener">' + data.waIcon + 'En parler sur WhatsApp</a></div></div>';
    var n = stories[i + 1];
    if (n && (n.wide || n.img)) { var im = new Image(); im.src = n.wide || n.img; }
  }

  function renderBars(){
    bars.innerHTML = stories.map(function(_, k){
      return '<i class="' + (k < cur ? "done" : k === cur ? "cur" : "") + '"><b></b></i>';
    }).join("");
    var c = bars.querySelector(".cur b");
    if (c && !reduce) c.addEventListener("animationend", function(){ go(cur + 1); }, { once: true });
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
    viewer.querySelector(".x").focus({ preventScroll: true });
  }

  function close(fromPop){
    if (viewer.hidden) return;
    viewer.hidden = true;
    document.documentElement.style.overflow = "";
    stage.innerHTML = ""; bars.innerHTML = ""; cur = -1;
    if (!fromPop && history.state && history.state.story) history.back();
    if (opener) opener.focus({ preventScroll: true });
  }

  document.querySelectorAll("[data-open]").forEach(function(el){
    el.addEventListener("click", function(e){ e.preventDefault(); open(+el.getAttribute("data-open"), el); });
  });
  viewer.querySelector(".x").addEventListener("click", function(){ close(); });
  viewer.querySelector(".varrow.l").addEventListener("click", function(){ go(cur - 1); });
  viewer.querySelector(".varrow.r").addEventListener("click", function(){ go(cur + 1); });
  window.addEventListener("popstate", function(){ close(true); });

  // Appui long = pause ; tape courte = navigation ; glisser vers le bas = fermer
  frame.addEventListener("pointerdown", function(e){
    if (e.target.closest("a,button")) return;
    pressT = Date.now(); startY = e.clientY; startX = e.clientX;
    holdTimer = setTimeout(function(){ viewer.classList.add("paused"); }, 180);
  });
  frame.addEventListener("pointerup", function(e){
    if (e.target.closest("a,button")) return;
    clearTimeout(holdTimer);
    var dt = Date.now() - pressT, dy = e.clientY - startY, dx = e.clientX - startX;
    viewer.classList.remove("paused");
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

  // Barre WhatsApp collante, visible une fois les boutons du haut dépassés
  var sticky = document.querySelector(".sticky"), anchor = document.querySelector(".ctas"), end = document.querySelector(".contact");
  if (sticky && anchor && "IntersectionObserver" in window) {
    var past = false, atEnd = false;
    var upd = function(){ sticky.classList.toggle("on", past && !atEnd); };
    new IntersectionObserver(function(en){ past = !en[0].isIntersecting && en[0].boundingClientRect.top < 0; upd(); }).observe(anchor);
    if (end) new IntersectionObserver(function(en){ atEnd = en[0].isIntersecting; upd(); }, { threshold: 0.2 }).observe(end);
  }
})();
