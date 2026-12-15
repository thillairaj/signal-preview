/* The Signal homepage redesign (preview, Dec 2026).
   Small behaviours for the new home view only: Learning Space tabs,
   topic chips + page filter, directory navigation, and per-item share
   buttons using the existing SignalShare implementation. All data comes
   from the same JSON files the rest of the homepage reads. Nothing here
   changes app.js, brief.js or signal-share.js. */
(function () {
  var BASE = "https://signal.luzovi.com";
  var SS = window.SignalShare;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function firstSentence(s) {
    s = String(s || "").trim();
    var m = s.match(/^.*?[.!?](\s|$)/);
    return m ? m[0].trim() : s;
  }
  function fmtDur(sec) {
    sec = Math.round(Number(sec) || 0);
    return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  }
  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "");
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  }
  function fmtDateW(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "");
    return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  }
  function cutWords(s, max) {
    s = String(s || "").trim();
    if (s.length <= max) return s;
    var cut = s.slice(0, max);
    var sp = cut.lastIndexOf(" ");
    return (sp > 40 ? cut.slice(0, sp) : cut).trim() + " …";
  }
  function fetchJson(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  /* ---------- Learning format boxes: expand in place ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-expand]");
    if (!btn) return;
    var panel = document.getElementById(btn.getAttribute("aria-controls"));
    if (!panel) return;
    var open = btn.getAttribute("aria-expanded") === "true";
    btn.setAttribute("aria-expanded", String(!open));
    panel.hidden = open;
    var cue = btn.querySelector(".box-cue");
    if (cue) {
      cue.textContent = open ? btn.getAttribute("data-open-text")
                             : btn.getAttribute("data-close-text");
    }
  });

  /* ---------- Two themes (Dec 2026): Light, Dark ----------
     Rose is gone entirely. White & Black ("mono") was removed Dec 2026:
     it washed headings out on the white cards inside the black bands.
     A saved "mono" migrates to Light. This wrapper is what the shell's
     theme button calls: it owns order, names, get, set and next, so the
     button label and the tooltip show the right theme name. */
  (function () {
    var T0 = window.SignalTheme;
    if (!T0) return;
    var KEY = "luzovi_theme";
    var ORDER = ["light", "dark"];
    var NAMES = { light: "Light", dark: "Dark" };
    var state = "light";
    function paint(t) {
      T0.set(t);
      if (document.documentElement.hasAttribute("data-tone")) document.documentElement.removeAttribute("data-tone");
    }
    function fire(t) {
      try { document.dispatchEvent(new CustomEvent("signal-theme", { detail: { theme: t, name: NAMES[t] } })); } catch (e) {}
    }
    function read() {
      try {
        var sv = localStorage.getItem(KEY);
        if (sv === "mono" || sv === "rose") { try { localStorage.setItem(KEY, "light"); } catch (e2) {} return "light"; }
        if (ORDER.indexOf(sv) > -1) return sv;
      } catch (e) {}
      var g = T0.get();
      return g === "rose" ? "light" : g;
    }
    state = read();
    window.SignalTheme = {
      order: ORDER.slice(),
      names: NAMES,
      get: function () { return state; },
      set: function (t) {
        if (ORDER.indexOf(t) < 0) return state;
        state = t;
        paint(t);
        try { localStorage.setItem(KEY, t); } catch (e) {}
        fire(t);
        return state;
      },
      next: function () {
        return this.set(ORDER[(ORDER.indexOf(state) + 1) % ORDER.length]);
      }
    };
    paint(state);
    try { localStorage.setItem(KEY, state); } catch (e) {}
    fire(state);
  })();

  /* ---------- Tower dropdowns (Dec 2026) ----------
     Home is the selected tab; the four tower tabs open menus instead of
     navigating away. Mouse and keyboard: click or Down opens, Escape
     closes, clicking elsewhere closes. A Learning menu item expands its
     format panel on the homepage and scrolls to it. */
  (function () {
    var nav = document.getElementById("topTabs");
    if (!nav) return;
    function closeAll(except) {
      nav.querySelectorAll(".lv-drop-btn[aria-expanded='true']").forEach(function (btn) {
        if (btn === except) return;
        btn.setAttribute("aria-expanded", "false");
        var m = document.getElementById(btn.getAttribute("aria-controls"));
        if (m) m.hidden = true;
      });
    }
    function openMenu(btn) {
      closeAll(btn);
      btn.setAttribute("aria-expanded", "true");
      var m = document.getElementById(btn.getAttribute("aria-controls"));
      if (m) m.hidden = false;
      return m;
    }
    nav.addEventListener("click", function (e) {
      var btn = e.target.closest(".lv-drop-btn");
      if (btn) {
        var wasOpen = btn.getAttribute("aria-expanded") === "true";
        closeAll();
        if (!wasOpen) openMenu(btn);
        return;
      }
      if (e.target.closest(".lv-menu-it")) closeAll();
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest("#topTabs")) closeAll();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        var openBtn = nav.querySelector(".lv-drop-btn[aria-expanded='true']");
        closeAll();
        if (openBtn) openBtn.focus();
      }
      if (e.key === "ArrowDown" && document.activeElement && document.activeElement.classList &&
          document.activeElement.classList.contains("lv-drop-btn")) {
        var b = document.activeElement;
        var m = openMenu(b);
        if (m) { var first = m.querySelector(".lv-menu-it"); if (first) first.focus(); }
        e.preventDefault();
      }
    });
    nav.addEventListener("click", function (e) {
      var it = e.target.closest(".lv-menu-it[data-panel]");
      if (!it) return;
      var panel = document.getElementById(it.getAttribute("data-panel"));
      if (!panel) return;
      var box = document.querySelector('[aria-controls="' + it.getAttribute("data-panel") + '"]');
      if (box && box.getAttribute("aria-expanded") !== "true") box.click();
      setTimeout(function () { if (box) box.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    });
  })();

  /* ---------- Topic chips + page filter ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll(".hr-chip[data-topic]"));
  var searchInput = document.getElementById("hrSearch");
  var searchForm = document.getElementById("hrSearchForm");
  var activeTopic = "all";
  function topicOf(el) {
    if (el.dataset.topic) return el.dataset.topic;
    var meta = el.querySelector(".hm-meta");
    if (meta) {
      var m = meta.textContent.match(/Signal Brief\s*·\s*(.+)/);
      if (m) return m[1].trim();
    }
    return "";
  }
  function applyFilter() {
    var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
    document.querySelectorAll("#home-view .hr-filterable, #hrBriefList .hm-ritem").forEach(function (el) {
      var t = topicOf(el);
      var topicOk = activeTopic === "all" || !t || t === activeTopic;
      var qOk = !q || el.textContent.toLowerCase().indexOf(q) !== -1;
      el.hidden = !(topicOk && qOk);
    });
  }
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      activeTopic = chip.dataset.topic || "all";
      chips.forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
      });
      applyFilter();
    });
  });
  if (searchInput) searchInput.addEventListener("input", applyFilter);
  if (searchForm) searchForm.addEventListener("submit", function (e) { e.preventDefault(); applyFilter(); });

  /* ---------- Directory navigation (through the existing top tabs) ---------- */
  document.querySelectorAll("[data-hr-goto]").forEach(function (el) {
    el.addEventListener("click", function () {
      var tab = document.querySelector('.top-tab[data-view="' + el.dataset.hrGoto + '"]');
      if (tab) tab.click();
    });
  });

  /* ---------- Learning door cards: whole card navigates, share button does not ---------- */
  document.querySelectorAll(".hr-door").forEach(function (card) {
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "link");
    function go() { if (card.dataset.href) window.location.href = card.dataset.href; }
    card.addEventListener("click", function (e) {
      if (e.target.closest(".hr-share-slot, a, button")) return;
      go();
    });
    card.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && !e.target.closest(".hr-share-slot, a, button")) {
        e.preventDefault();
        go();
      }
    });
  });

  /* ---------- Share mounting ---------- */
  function mountShare(slot, spec) {
    if (!SS || !slot || slot.children.length || !spec) return;
    var b = SS.iconShareButton(spec);
    b.addEventListener("click", function (e) { e.stopPropagation(); });
    slot.appendChild(b);
  }
  function staticImageSpec(title, desc, inside, link, tag, imageUrl) {
    var name = imageUrl.split("/").pop() || "the-signal.png";
    return {
      title: title, line: inside, link: link,
      caption: SS.buildCaption([title, desc, "Open on The Signal, free:\n" + link, "#TheSignal " + tag]),
      tags: "#TheSignal " + tag,
      image: { url: imageUrl, filename: name }
    };
  }
  function feedSpec(a) {
    var tag = SS.categoryHashtag(a.category);
    return {
      title: a.title, line: "Source: " + a.source, link: a.link,
      caption: SS.feedCaption(a.title, a.source, a.link, tag),
      tags: "#TheSignal " + tag,
      xText: SS.feedShort(a.title, a.source, a.link, tag),
      waText: SS.feedWa(a.title, a.source, a.link),
      image: SS.cardImage({ type: "RSS Feed", tech: SS.techForCategory(a.category), heading: a.title, body: a.summary, source: a.source }, a.id + ".png")
    };
  }
  function episodeSpec(a) {
    var parts = episodeParts(a);
    var link = BASE + "/podcast/" + a.id + "/";
    return {
      title: parts.heading, line: parts.facts, link: link,
      caption: SS.podcastCaption(parts.heading, parts.facts, link),
      tags: "#TheSignal #Podcast",
      image: SS.cardImage({ type: parts.cardType, tech: SS.techForSeries(a.source), pill: a.source, heading: parts.heading, body: SS.episodeBody(a.summary, a.title), source: a.source, cover: SS.coverForSeries(a.source) }, a.id + ".png")
    };
  }
  /* Mirrors app.js episodeParts: heading, facts and card type for an episode. */
  function episodeParts(a) {
    var t = String(a.title || ""), heading = t, num = "", track = "", m;
    if ((m = t.match(/^(.+?)\s+—\s+Episode\s+(\d+)\s*(?:\([^)]*\))?\s*:\s*(.+)$/))) { num = m[2]; heading = m[3].trim(); }
    else if ((m = t.match(/^Tech Learning:\s*(.+?)\s+—\s*Ep\s*(\d+)\s*:\s*(.+)$/))) { track = m[1].trim(); num = m[2]; heading = m[3].trim(); }
    else if ((m = t.match(/^Tech Learning Series\s+—\s+Ep\s*(\d+)\s*:\s*(.+)$/))) { num = m[1]; heading = m[2].trim(); }
    else if ((m = t.match(/^(.+?)\s+—\s+Episode\s+(\d+)$/))) { num = m[2]; heading = "Episode " + num; }
    else if (a.source && t.indexOf(a.source + " — ") === 0) { heading = t.slice(a.source.length + 3); }
    var facts = [a.source, (a.source === "Technology Learnings" && track) ? track : "", num ? "Episode " + num : "", fmtDate(a.published), a.duration ? fmtDur(a.duration) : ""].filter(Boolean).join(" · ");
    var cardType = num ? "Episode " + num + " · " + fmtDate(a.published) : fmtDate(a.published);
    return { heading: heading, num: num, track: track, facts: facts, cardType: cardType };
  }

  /* Door cards: specs are data attributes written at build time from the
     same page_share_data source the hub pages use. */
  if (SS) {
    document.querySelectorAll(".hr-door[data-share-title]").forEach(function (card) {
      var slot = card.querySelector(".hr-share-slot");
      mountShare(slot, staticImageSpec(
        card.dataset.shareTitle, card.dataset.shareDesc, card.dataset.shareInside,
        card.dataset.shareLink, card.dataset.shareTag, card.dataset.shareImage));
    });
  }

  /* ---------- Live data: Brief, wire, articles, podcast ---------- */
  var articlesP = fetchJson("data/articles.json");
  var researchP = fetchJson("data/research.json");
  var briefP = fetchJson("data/brief.json");
  var transcriptsP = fetchJson("data/transcripts.json");

  articlesP.then(function (data) {
    if (!data || !data.articles) return;
    var all = data.articles;
    var wire = all.filter(function (a) { return a.category !== "Podcast"; });
    var eps = all.filter(function (a) { return a.category === "Podcast" && a.audio_url; })
      .sort(function (a, b) { return new Date(b.published) - new Date(a.published); });
    var bySeries = function (s) { return eps.filter(function (e) { return e.source === s; })[0] || null; };

    document.querySelectorAll("[data-pod-total]").forEach(function (el) { el.textContent = eps.length; });
    document.querySelectorAll("[data-hm-wire-count]").forEach(function (el) { el.textContent = wire.length; });

    /* Wire slots, in the same order fillHomeWire uses. */
    document.querySelectorAll("[data-hm-wire]").forEach(function (slot, i) {
      var a = wire[i];
      if (!a) return;
      slot.dataset.topic = a.category || "";
      var sum = slot.querySelector(".hr-wire-sum");
      if (sum) sum.textContent = cutWords(a.summary, 140);
      mountShare(slot.querySelector(".hr-share-slot"), feedSpec(a));
    });

    /* Podcast featured: latest Daily AI Intelligence episode. */
    var feat = document.getElementById("hrPodFeat");
    var daily = bySeries("Daily AI Intelligence");
    if (feat && daily && SS) {
      var parts = episodeParts(daily);
      var proxy = (typeof AUDIO_PROXY !== "undefined") ? AUDIO_PROXY : "https://signal-audio-proxy.raj-thillai.workers.dev/?u=";
      feat.innerHTML =
        '<p class="pod-kicker">Latest episode · Daily AI Intelligence</p>' +
        '<h3>' + esc(parts.heading) + '</h3>' +
        '<p class="pod-meta">' + esc(parts.facts) + '</p>' +
        '<audio controls preload="none" src="' + esc(proxy + encodeURIComponent(daily.audio_url)) + '"></audio>' +
        '<span class="hr-pod-feat-actions"><span class="hr-text-slot"></span><span class="hr-share-slot"></span></span>';
      mountShare(feat.querySelector(".hr-share-slot"), episodeSpec(daily));
      transcriptsP.then(function (map) {
        var slot = feat.querySelector(".hr-text-slot");
        if (map && map[daily.id] && slot) {
          var a = document.createElement("a");
          a.className = "pod-text-btn";
          a.href = map[daily.id];
          a.textContent = "Text";
          slot.appendChild(a);
        }
      });
    }

    /* Series cards share the latest episode of their series. */
    if (SS) {
      var d = bySeries("Daily AI Intelligence");
      var dCard = document.querySelector('[data-series="Daily AI Intelligence"]');
      if (d && dCard) mountShare(dCard.querySelector(".hr-share-slot"), episodeSpec(d));
      var q = bySeries("Quantum Intelligence");
      var qCard = document.querySelector('[data-series="Quantum Intelligence"]');
      if (q && qCard) mountShare(qCard.querySelector(".hr-share-slot"), episodeSpec(q));
      var tl = bySeries("Technology Learnings");
      var tlCard = document.querySelector('[data-series="Technology Learnings"]');
      if (tl && tlCard) mountShare(tlCard.querySelector(".hr-share-slot"), episodeSpec(tl));
    }
  });

  researchP.then(function (data) {
    var items = data && data.articles ? data.articles.slice().sort(function (a, b) { return String(b.date || "").localeCompare(String(a.date || "")); }) : [];
    document.querySelectorAll("[data-hm-art-count]").forEach(function (el) { el.textContent = items.length; });
    document.querySelectorAll("[data-hm-art]").forEach(function (slot, i) {
      var a = items[i];
      if (!a) return;
      var sum = slot.querySelector(".hr-art-sum");
      if (sum) sum.textContent = a.subtitle || "";
      if (SS) {
        var url = BASE + "/research/" + a.id + "/";
        mountShare(slot.querySelector(".hr-share-slot"), {
          title: a.title, line: (a.kind || "Research") + " · " + fmtDate(a.date), link: url,
          caption: SS.articleCaption(a.title, a.subtitle || "", url),
          tags: "#TheSignal #Research",
          image: SS.cardImage({ type: "Research", tech: "signal", heading: a.title, body: a.subtitle || "", source: "The Signal" }, a.id + ".png")
        });
      }
    });
  });

  briefP.then(function (data) {
    var eds = data && data.editions ? data.editions.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }) : [];
    var ed = eds[0];
    if (!ed) return;
    var meta = document.getElementById("hrBriefMeta");
    if (meta) meta.textContent = fmtDateW(ed.date) + " · " + ed.items.length + " items";
    if (!SS) return;
    var byId = {};
    ed.items.forEach(function (it) { byId[it.id] = it; });
    document.querySelectorAll("#hrBriefList .hm-ritem").forEach(function (card) {
      var slot = document.createElement("span");
      slot.className = "hr-share-slot";
      card.appendChild(slot);
      var id = card.dataset.briefItem;
      if (id && byId[id]) {
        var item = byId[id];
        var nn = id.split("-").pop();
        var url = BASE + "/brief/" + ed.date + "/" + nn + "/";
        var srcName = item.sources && item.sources[0] ? item.sources[0].label : "";
        var catTag = { "AI": "#AI", "Quantum": "#Quantum", "Cloud & DevOps": "#Cloud", "Cybersecurity": "#Cybersecurity", "Industry": "#Industry", "Policy": "#Policy" }[item.category] || "#AI";
        mountShare(slot, {
          title: item.headline, line: firstSentence(item.summary), link: url,
          caption: SS.buildCaption([item.headline, item.summary, "Why it matters: " + item.why, "Source: " + srcName, "Read on Signal Brief, free:\n" + url, "#TheSignal " + catTag]),
          tags: "#TheSignal " + catTag,
          image: SS.cardImage({ type: "Signal Brief · " + fmtDate(ed.date), tech: SS.techForCategory(item.category), heading: item.headline, body: item.summary, boxLabel: "Why it matters", box: item.why, source: srcName }, item.id + ".png")
        });
      } else if (window.__ssHomeShareConfigs && window.__ssHomeShareConfigs.brief) {
        mountShare(slot, window.__ssHomeShareConfigs.brief);
      }
    });
  });
})();
