/* Luzovi four tower model: theme toggle and share dialog.
   Theme is stored on <html data-theme>. Share opens one dialog fed by
   data attributes on the button that opened it. */
(function(){
  var root = document.documentElement;

  /* Two themes (Dec 2026): Light, Dark. Rose is gone. White & Black
     ("mono") was removed Dec 2026; a saved "mono" migrates to Light.
     Saved under luzovi_theme; the old luzovi-theme value is migrated.
     The button icon shows the NEXT theme (light -> moon, dark -> sun)
     and the label names the current and the next theme. */
  var ORDER = ["light", "dark"];
  var NAMES = { light: "Light", dark: "Dark" };
  var ICONS = { light: "\u263E", dark: "\u2600" };
  var state = "light";
  function paint(t){
    root.setAttribute("data-theme", t);
    if (root.hasAttribute("data-tone")) root.removeAttribute("data-tone");
  }
  function readTheme(){
    try{
      var sv = localStorage.getItem("luzovi_theme") || localStorage.getItem("luzovi-theme");
      if (sv === "mono" || sv === "rose") { try{ localStorage.setItem("luzovi_theme", "light"); }catch(e2){} return "light"; }
      if(ORDER.indexOf(sv) > -1) return sv;
    }catch(e){}
    return "light";
  }
  function syncThemeBtns(){
    var next = ORDER[(ORDER.indexOf(state) + 1) % ORDER.length];
    var label = "Theme: " + NAMES[state] + ". Tap for " + NAMES[next];
    document.querySelectorAll(".theme-toggle, .sg-themeb").forEach(function(btn){
      btn.textContent = ICONS[next];
      btn.setAttribute("aria-label", label);
    });
  }
  function setTheme(t){
    if(ORDER.indexOf(t) < 0) return state;
    state = t;
    paint(t);
    try{ localStorage.setItem("luzovi_theme", t); }catch(e){}
    syncThemeBtns();
    return state;
  }
  function nextTheme(){
    return setTheme(ORDER[(ORDER.indexOf(state) + 1) % ORDER.length]);
  }
  state = readTheme();
  paint(state);
  window.LuzoviTheme = { order: ORDER.slice(), names: NAMES, get: function(){ return state; }, set: setTheme, next: nextTheme };
  document.addEventListener("click", function(ev){
    var t = ev.target.closest(".theme-toggle, .sg-themeb");
    if(!t) return;
    nextTheme();
  });
  syncThemeBtns();

  /* Share dialog */
  var dlg = null;
  function closeDlg(){
    if(dlg){ dlg.remove(); dlg = null; }
  }
  function openShare(cfg){
    closeDlg();
    var text = encodeURIComponent(cfg.title + " " + cfg.desc);
    var url = encodeURIComponent(cfg.link);
    dlg = document.createElement("div");
    dlg.className = "share-backdrop";
    dlg.setAttribute("role", "dialog");
    dlg.setAttribute("aria-label", "Share");
    dlg.innerHTML =
      '<div class="share-panel">' +
        '<button class="share-close" type="button" aria-label="Close share">\u00D7</button>' +
        '<h3>Share</h3>' +
        '<p>' + escapeHtml(cfg.title) + '</p>' +
        '<div class="share-links">' +
          '<a href="https://www.linkedin.com/sharing/share-offsite/?url=' + url + '" target="_blank" rel="noopener">LinkedIn</a>' +
          '<a href="https://twitter.com/intent/tweet?text=' + text + '&amp;url=' + url + '" target="_blank" rel="noopener">X</a>' +
          '<a href="https://wa.me/?text=' + text + '%20' + url + '" target="_blank" rel="noopener">WhatsApp</a>' +
          '<button type="button" data-copy="' + escapeAttr(cfg.link) + '">Copy link</button>' +
        '</div>' +
        '<p class="share-foot">luzovi.com</p>' +
      '</div>';
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function(ev){
      if(ev.target === dlg || ev.target.closest(".share-close")){ closeDlg(); return; }
      var copyBtn = ev.target.closest("[data-copy]");
      if(copyBtn){
        var link = copyBtn.getAttribute("data-copy");
        var done = function(){ copyBtn.textContent = "Copied"; setTimeout(closeDlg, 600); };
        if(navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(link).then(done, function(){ fallbackCopy(link); done(); });
        } else { fallbackCopy(link); done(); }
      }
    });
    document.addEventListener("keydown", function onKey(ev){
      if(ev.key === "Escape"){ closeDlg(); document.removeEventListener("keydown", onKey); }
    });
  }
  function fallbackCopy(text){
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); }catch(e){}
    ta.remove();
  }
  function escapeHtml(s){
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }
  function escapeAttr(s){
    return String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;");
  }
  document.addEventListener("click", function(ev){
    var btn = ev.target.closest("[data-share]");
    if(!btn) return;
    openShare({
      title: btn.getAttribute("data-share-title") || document.title,
      desc: btn.getAttribute("data-share-desc") || "",
      link: btn.getAttribute("data-share-link") || location.href,
      tag: btn.getAttribute("data-share-tag") || ""
    });
  });
})();

/* Box pattern (v2): closed by default, expand in place on click. */
(function(){
  document.addEventListener("click", function(ev){
    var btn = ev.target.closest("[data-expand]");
    if(!btn) return;
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    if(!panel) return;
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    panel.hidden = open;
    var cue = btn.querySelector(".box-cue");
    if(cue){
      cue.textContent = open ? btn.getAttribute("data-open-text")
                             : btn.getAttribute("data-close-text");
    }
  });
})();

/* Live Signal top (v3): Learning Space menu, phone sheet.
   The theme button is handled by the three-theme cycle above. */
(function(){
  var root = document.documentElement;
  var mega = document.querySelector(".sg-mega");
  var sheet = document.querySelector(".sg-sheet");
  var backdrop = document.querySelector(".sg-backdrop");
  var menub = document.querySelector(".sg-menub");
  function closeMenus(){
    if(mega) mega.classList.remove("open");
    if(sheet) sheet.classList.remove("open");
    if(backdrop) backdrop.classList.remove("on");
    document.documentElement.classList.remove("sg-noscroll");
    if(menub) menub.setAttribute("aria-expanded", "false");
  }
  document.addEventListener("click", function(ev){
    if(ev.target.closest("[data-menu]")){
      var wasOpen = mega && mega.classList.contains("open");
      closeMenus();
      if(!wasOpen && mega){ mega.classList.add("open"); if(backdrop) backdrop.classList.add("on"); }
      return;
    }
    if(ev.target.closest(".sg-menub")){
      var wasSheet = sheet && sheet.classList.contains("open");
      closeMenus();
      if(!wasSheet && sheet){
        sheet.classList.add("open");
        if(backdrop) backdrop.classList.add("on");
        document.documentElement.classList.add("sg-noscroll");
        if(menub) menub.setAttribute("aria-expanded", "true");
      }
      return;
    }
    if(ev.target.closest(".sg-mega") || ev.target.closest(".sg-sheet")) return;
    if(ev.target === backdrop) closeMenus();
  });
  document.addEventListener("keydown", function(ev){
    if(ev.key === "Escape") closeMenus();
  });
})();

/* Live news strip: same format as the live Signal strip (assets/live-strip.js).
   Fetches the live data/live.json (CORS *), renders nothing on failure. */
(function(){
  var SIGROOT = "https://signal.luzovi.com/";
  function ist(iso, o){
    var opts = { timeZone: "Asia/Kolkata" };
    for (var k in o) opts[k] = o[k];
    return new Date(iso).toLocaleString("en-GB", opts);
  }
  function hm(iso){ return ist(iso, { hour: "2-digit", minute: "2-digit", hour12: false }); }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  var mount = document.getElementById("liveStripMount");
  if(!mount) return;
  fetch(SIGROOT + "data/live.json?" + Math.floor(Date.now() / 60000)).then(function(r){ return r.json(); }).then(function(d){
    if(!d || !d.items || !d.items.length) return;
    var today = ist(new Date().toISOString(), { day: "numeric", month: "short" });
    var upd = ist(d.updated, { day: "numeric", month: "short" });
    var stamp = "Updated " + hm(d.updated) + " IST" + (upd !== today ? " \u00b7 " + upd : "") + " \u00b7 up to " + (d.delay_hours || 2) + " hours behind";
    var one = d.items.map(function(it){
      return '<a href="' + SIGROOT + 'live/#' + esc(it.id) + '"><b>' + hm(it.published) + ' \u00b7 ' + esc(it.category) + '</b> ' + esc(it.headline) + '</a>';
    }).join('<span class="ls-sep">\u2022</span>');
    var half = one + '<span class="ls-sep">\u2022</span>' + one + '<span class="ls-sep">\u2022</span>' + one + '<span class="ls-sep">\u2022</span>';
    var el = document.createElement("div");
    el.className = "live-strip";
    el.setAttribute("role", "region");
    el.setAttribute("aria-label", "Live news");
    el.innerHTML = '<a class="ls-label" href="' + SIGROOT + 'live/"><span class="ls-ring" aria-hidden="true"></span>Live news</a><span class="ls-meta">' + stamp + '</span><div class="ls-trk"><div class="ls-mv">' + half + half + '</div></div>';
    mount.appendChild(el);
    var mv = el.querySelector(".ls-mv");
    if(mv){ var w = mv.scrollWidth / 2; mv.style.animationDuration = Math.max(30, Math.round(w / 45)) + "s"; }
  }).catch(function(){});
})();
