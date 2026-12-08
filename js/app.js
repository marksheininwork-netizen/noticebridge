/*
 * NoticeBridge — the page. This file connects the buttons and boxes on the
 * screen to the "brain" in extract.js and shows the results.
 */
(function () {
  "use strict";
  var NB = window.NoticeBridge;
  var $ = function (id) { return document.getElementById(id); };
  var lastResult = null;

  // Languages most spoken by English-learner families in U.S. schools,
  // plus the languages New York City schools translate documents into.
  var LANGUAGES = [
    ["es", "Español (Spanish)"], ["zh-CN", "中文 简体 (Chinese, Simplified)"], ["zh-TW", "中文 繁體 (Chinese, Traditional)"],
    ["ar", "العربية (Arabic)"], ["bn", "বাংলা (Bengali)"], ["ht", "Kreyòl ayisyen (Haitian Creole)"],
    ["ru", "Русский (Russian)"], ["ko", "한국어 (Korean)"], ["ur", "اردو (Urdu)"], ["fr", "Français (French)"],
    ["vi", "Tiếng Việt (Vietnamese)"], ["pt", "Português (Portuguese)"], ["uk", "Українська (Ukrainian)"],
    ["so", "Soomaali (Somali)"], ["hi", "हिन्दी (Hindi)"], ["tl", "Tagalog"], ["pl", "Polski (Polish)"],
    ["ne", "नेपाली (Nepali)"], ["fa", "فارسی (Farsi)"], ["ps", "پښتو (Pashto)"], ["yi", "ייִדיש (Yiddish)"]
  ];

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "className") node.className = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function niceDate(isoDate) {
    var p = isoDate.split("-").map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }

  function daysFromToday(isoDate) {
    var p = isoDate.split("-").map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    var t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    return Math.round((d - t) / 86400000);
  }

  function whenWords(n) {
    if (n === 0) return "today";
    if (n === 1) return "tomorrow";
    if (n < 0) return Math.abs(n) + " days ago";
    return "in " + n + " days";
  }

  // ---------------------------------------------------------------------------
  function render(result) {
    lastResult = result;
    $("results").hidden = false;

    // Summary chips
    var todo = result.items.filter(function (i) {
      return ["sign", "pay", "return", "register", "bring", "attend", "health", "contact"].indexOf(i.type) >= 0;
    }).length;
    var summary = $("summary");
    summary.innerHTML = "";
    [
      ["✅", todo, todo === 1 ? "thing to do" : "things to do"],
      ["📅", result.timeline.length, result.timeline.length === 1 ? "date" : "dates"],
      ["💵", result.totalCost ? "$" + result.totalCost.toFixed(result.totalCost % 1 ? 2 : 0) : "$0", "money mentioned"]
    ].forEach(function (c) {
      summary.appendChild(el("div", { className: "stat" }, [
        el("span", { className: "stat-icon", "aria-hidden": "true", text: c[0] }),
        el("span", { className: "stat-num", text: String(c[1]) }),
        el("span", { className: "stat-label", text: c[2] })
      ]));
    });

    if (!result.items.length) {
      summary.appendChild(el("p", { className: "muted", text: "We didn't find any dates, costs or requests. Read the notice carefully or ask the school if you're unsure." }));
    }

    // Timeline
    var tl = $("timeline");
    tl.innerHTML = "";
    $("timeline-card").hidden = !result.timeline.length;
    result.timeline.forEach(function (t) {
      var n = daysFromToday(t.iso);
      tl.appendChild(el("li", { className: n < 0 ? "past" : "" }, [
        el("div", { className: "tl-date" }, [
          el("strong", { text: niceDate(t.iso) }),
          el("span", { className: "muted small", text: (t.time ? t.time + " · " : "") + whenWords(n) })
        ]),
        el("div", { className: "tl-what", text: t.icon + " " + t.short })
      ]));
    });

    // Checklist
    var list = $("checklist");
    list.innerHTML = "";
    result.items.forEach(function (it, n) {
      var id = "chk-" + n;
      var meta = [];
      it.dates.forEach(function (d) { meta.push("📅 " + niceDate(d.iso)); });
      it.times.forEach(function (t) { meta.push("🕒 " + t.text); });
      it.money.forEach(function (m) { meta.push("💵 " + m.text); });
      if (it.free) meta.push("🆓 free");

      var details = el("details", { className: "orig" }, [
        el("summary", { text: "Show original" }),
        el("p", { text: "“" + it.original + "”" })
      ]);
      var li = el("li", { className: "item type-" + it.type }, [
        el("input", { type: "checkbox", id: id }),
        el("label", { "for": id }, [
          el("span", { className: "tag", text: it.icon + " " + it.label }),
          el("span", { className: "item-text", text: it.short })
        ]),
        meta.length ? el("div", { className: "meta", text: meta.join("   ") }) : null,
        details
      ]);
      list.appendChild(li);
    });

    // Glossary
    var gl = $("glossary");
    gl.innerHTML = "";
    $("glossary-card").hidden = !result.glossary.length;
    result.glossary.forEach(function (g) {
      gl.appendChild(el("dt", { text: g.term.replace(/\b\w/g, function (c) { return c.toUpperCase(); }).replace(/\b(Pta|Pto|Iep|Rsvp)\b/g, function (w) { return w.toUpperCase(); }) }));
      gl.appendChild(el("dd", { text: g.meaning }));
    });

    // Contacts
    var ct = $("contacts");
    ct.innerHTML = "";
    var hasContacts = result.contacts.emails.length || result.contacts.phones.length;
    $("contacts-card").hidden = !hasContacts;
    result.contacts.phones.forEach(function (p) {
      var a = el("a", { href: "tel:" + p.replace(/[^\d+]/g, ""), text: "📞 " + p });
      ct.appendChild(el("li", {}, [a]));
    });
    result.contacts.emails.forEach(function (e) {
      var a = el("a", { href: "mailto:" + e, text: "✉️ " + e });
      ct.appendChild(el("li", {}, [a]));
    });

    // Reading level
    var rd = $("reading");
    rd.innerHTML = "";
    if (result.gradeBefore !== null) {
      var after = result.gradeAfter === null ? result.gradeBefore : result.gradeAfter;
      var max = Math.max(14, result.gradeBefore, after);
      [["Original notice", result.gradeBefore, "bar-before"], ["NoticeBridge checklist", after, "bar-after"]].forEach(function (r) {
        rd.appendChild(el("div", { className: "bar-row" }, [
          el("span", { className: "bar-name small", text: r[0] }),
          el("span", { className: "bar " + r[2], style: "width:" + Math.max(6, (r[1] / max) * 100) + "%" }),
          el("span", { className: "bar-val small", text: "grade " + r[1] })
        ]));
      });
      var words = $("notice").value.match(/[A-Za-z]+/g) || [];
      var shortWords = result.items.map(function (i) { return i.short; }).join(" ").match(/[A-Za-z]+/g) || [];
      rd.appendChild(el("p", { className: "muted small", text:
        "Reading level uses the Flesch-Kincaid formula (U.S. school grade). The checklist has " + shortWords.length +
        " words instead of " + words.length + ". Health guidance suggests writing for about a 6th-grade level." }));
    }

    $("feedback-thanks").hidden = true;
    $("results").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------------------------------------------------------------------------
  function checklistText() {
    if (!lastResult) return "";
    var lines = [];
    lastResult.items.forEach(function (it) {
      var extra = [];
      it.dates.forEach(function (d) { extra.push(niceDate(d.iso)); });
      it.times.forEach(function (t) { extra.push(t.text); });
      it.money.forEach(function (m) { extra.push(m.text); });
      lines.push("- " + it.label + ": " + it.short + (extra.length ? " (" + extra.join(", ") + ")" : ""));
    });
    return lines.join("\n");
  }

  function run() {
    var text = $("notice").value.trim();
    if (!text) { $("notice").focus(); return; }
    render(NB.analyze(text));
  }

  function download(name, content, type) {
    var blob = new Blob([content], { type: type });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function flash(button, text) {
    var old = button.textContent;
    button.textContent = text;
    setTimeout(function () { button.textContent = old; }, 1600);
  }

  // ---------------------------------------------------------------------------
  function setup() {
    // Sample buttons
    var row = $("sample-buttons");
    (window.NOTICE_SAMPLES || []).forEach(function (s) {
      var b = el("button", { className: "chip", type: "button", text: s.title });
      b.addEventListener("click", function () { $("notice").value = s.text; run(); });
      row.appendChild(b);
    });

    // Language list (remember last choice on this device)
    var sel = $("lang");
    LANGUAGES.forEach(function (l) { sel.appendChild(el("option", { value: l[0], text: l[1] })); });
    try { var saved = localStorage.getItem("nb-lang"); if (saved) sel.value = saved; } catch (e) {}
    sel.addEventListener("change", function () { try { localStorage.setItem("nb-lang", sel.value); } catch (e) {} });

    $("go").addEventListener("click", run);
    $("notice").addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
    });
    $("clear").addEventListener("click", function () {
      $("notice").value = ""; $("results").hidden = true; lastResult = null; $("notice").focus();
    });

    $("translate").addEventListener("click", function () {
      var text = checklistText();
      if (!text) return;
      var url = "https://translate.google.com/?sl=en&tl=" + encodeURIComponent(sel.value) +
        "&text=" + encodeURIComponent(text.slice(0, 4500)) + "&op=translate";
      window.open(url, "_blank", "noopener");
    });

    $("speak").addEventListener("click", function () {
      if (!("speechSynthesis" in window)) { flash(this, "Not supported here"); return; }
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(checklistText().replace(/^- /gm, ""));
      u.lang = "en-US";
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    });

    $("calendar").addEventListener("click", function () {
      if (!lastResult || !lastResult.timeline.length) { flash(this, "No dates found"); return; }
      var dated = lastResult.items.filter(function (i) { return i.dates.length; });
      download("school-dates.ics", NB.toICS(dated, "School"), "text/calendar");
    });

    $("copy").addEventListener("click", function () {
      var btn = this;
      var text = checklistText();
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { flash(btn, "Copied!"); });
    });

    $("print").addEventListener("click", function () { window.print(); });

    Array.prototype.forEach.call(document.querySelectorAll("#feedback-buttons button"), function (b) {
      b.addEventListener("click", function () {
        try {
          var log = JSON.parse(localStorage.getItem("nb-feedback") || "[]");
          log.push({ score: Number(b.getAttribute("data-score")), at: new Date().toISOString(), items: lastResult ? lastResult.items.length : 0 });
          localStorage.setItem("nb-feedback", JSON.stringify(log));
        } catch (e) {}
        $("feedback-thanks").hidden = false;
      });
    });
  }

  setup();
})();
