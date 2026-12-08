/*
 * NoticeBridge user test.
 *
 * Each tester reads two notices. One is shown as the ORIGINAL text, the other
 * as the NoticeBridge CHECKLIST. Which notice gets which format alternates
 * between testers, so both notices are tested both ways (this is called
 * "counterbalancing" and makes the comparison fair).
 *
 * We record: correct answers (out of 3) and seconds taken, per format.
 * Results are stored only in this browser (localStorage) and can be
 * downloaded as a CSV file for the report.
 */
(function () {
  "use strict";
  var NB = window.NoticeBridge;
  var SAMPLES = window.NOTICE_SAMPLES;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = "nb-study-v1";

  function sample(id) { return SAMPLES.filter(function (s) { return s.id === id; })[0]; }

  var NOTICES = [
    {
      id: "trip",
      questions: [
        { q: "By what date must the permission slip be returned?", options: ["March 6", "March 12", "March 16", "There is no deadline"], answer: 0 },
        { q: "How much does the trip cost?", options: ["$2.40", "$9.15", "$12", "It is free"], answer: 2 },
        { q: "If the family cannot afford the trip, what happens?", options: ["The child stays home", "Contact Ms. Alvarez and the child can go for free", "Pay later in June", "Nothing can be done"], answer: 1 }
      ]
    },
    {
      id: "conference",
      questions: [
        { q: "On conference day, what time do students go home?", options: ["At the normal time", "3:00 p.m.", "11:30 a.m.", "7:30 p.m."], answer: 2 },
        { q: "By what date should you return the sign-up form?", options: ["November 10", "November 13", "November 18", "You don't need to return it"], answer: 1 },
        { q: "Can you get an interpreter at the conference?", options: ["No", "Yes, but it costs money", "Only for Spanish", "Yes, free, in any language"], answer: 3 }
      ]
    }
  ];

  var state = null;

  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function store(rows) { try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) {} }

  function shortDate(isoDate) {
    var p = isoDate.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  function checklistHTML(text) {
    var r = NB.analyze(text);
    var ul = document.createElement("ul");
    ul.className = "checklist";
    r.items.forEach(function (it) {
      var li = document.createElement("li");
      li.className = "item type-" + it.type;
      li.style.gridTemplateColumns = "1fr";
      var tag = document.createElement("span"); tag.className = "tag"; tag.textContent = it.icon + " " + it.label;
      var body = document.createElement("div"); body.textContent = it.short;
      li.appendChild(tag); li.appendChild(body);
      var meta = [];
      it.dates.forEach(function (d) { meta.push("📅 " + shortDate(d.iso)); });
      it.times.forEach(function (t) { meta.push("🕒 " + t.text); });
      it.money.forEach(function (m) { meta.push("💵 " + m.text); });
      if (meta.length) { var m = document.createElement("div"); m.className = "meta"; m.style.gridColumn = "1"; m.textContent = meta.join("   "); li.appendChild(m); }
      ul.appendChild(li);
    });
    return ul;
  }

  function begin() {
    var rows = load();
    var comfort = document.querySelector("input[name=comfort]:checked");
    // Alternate the order for each new tester (counterbalancing).
    var flip = rows.length % 2 === 1;
    state = {
      tester: rows.length + 1,
      role: $("role").value,
      homeLanguage: $("homelang").value.trim(),
      englishComfort: comfort ? Number(comfort.value) : null,
      rounds: [
        { notice: NOTICES[0], format: flip ? "checklist" : "original" },
        { notice: NOTICES[1], format: flip ? "original" : "checklist" }
      ],
      index: 0,
      results: []
    };
    $("step-start").hidden = true;
    showRound();
  }

  function showRound() {
    var round = state.rounds[state.index];
    var s = sample(round.notice.id);
    $("step-round").hidden = false;
    $("round-label").textContent = "Notice " + (state.index + 1) + " of 2 · " + (round.format === "checklist" ? "NoticeBridge checklist" : "Original notice");
    $("round-title").textContent = s.title;
    var box = $("round-notice");
    box.innerHTML = "";
    if (round.format === "original") {
      var pre = document.createElement("div"); pre.className = "notice-box"; pre.textContent = s.text; box.appendChild(pre);
    } else {
      box.appendChild(checklistHTML(s.text));
    }
    var form = $("round-form");
    form.innerHTML = "";
    round.notice.questions.forEach(function (q, qi) {
      var wrap = document.createElement("div"); wrap.className = "q";
      var lab = document.createElement("label"); lab.textContent = (qi + 1) + ". " + q.q; wrap.appendChild(lab);
      q.options.forEach(function (opt, oi) {
        var l = document.createElement("label"); l.className = "choice";
        var r = document.createElement("input"); r.type = "radio"; r.name = "q" + qi; r.value = oi;
        l.appendChild(r); l.appendChild(document.createTextNode(" " + opt));
        wrap.appendChild(l);
      });
      form.appendChild(wrap);
    });
    var ease = document.createElement("div"); ease.className = "q";
    ease.innerHTML = "<label>How easy was this notice to understand?</label>";
    var row = document.createElement("div"); row.className = "row";
    [1, 2, 3, 4, 5].forEach(function (n) {
      var l = document.createElement("label"); l.className = "choice";
      var r = document.createElement("input"); r.type = "radio"; r.name = "ease"; r.value = n;
      l.appendChild(r); l.appendChild(document.createTextNode(" " + n + (n === 1 ? " (hard)" : n === 5 ? " (easy)" : "")));
      row.appendChild(l);
    });
    ease.appendChild(row); form.appendChild(ease);
    var btn = document.createElement("button"); btn.type = "submit"; btn.className = "btn primary";
    btn.textContent = state.index === 0 ? "Next notice" : "Finish";
    form.appendChild(btn);
    form.onsubmit = function (e) { e.preventDefault(); finishRound(); };
    state.startedAt = Date.now();
    window.scrollTo(0, 0);
  }

  function finishRound() {
    var round = state.rounds[state.index];
    var seconds = Math.round((Date.now() - state.startedAt) / 1000);
    var correct = 0, answered = 0;
    round.notice.questions.forEach(function (q, qi) {
      var pick = document.querySelector("input[name=q" + qi + "]:checked");
      if (pick) { answered++; if (Number(pick.value) === q.answer) correct++; }
    });
    if (answered < round.notice.questions.length && !confirm("Some questions have no answer. Continue anyway?")) return;
    var ease = document.querySelector("input[name=ease]:checked");
    state.results.push({ notice: round.notice.id, format: round.format, correct: correct, seconds: seconds, ease: ease ? Number(ease.value) : null });
    state.index++;
    if (state.index < state.rounds.length) showRound();
    else { $("step-round").hidden = true; $("step-done").hidden = false; $("saved-msg").hidden = true; }
  }

  function save() {
    var pref = document.querySelector("input[name=prefer]:checked");
    var rows = load();
    var byFormat = {};
    state.results.forEach(function (r) { byFormat[r.format] = r; });
    rows.push({
      tester: rows.length + 1,
      date: new Date().toISOString().slice(0, 10),
      role: state.role,
      homeLanguage: state.homeLanguage,
      englishComfort: state.englishComfort,
      originalNotice: byFormat.original.notice,
      originalCorrect: byFormat.original.correct,
      originalSeconds: byFormat.original.seconds,
      originalEase: byFormat.original.ease,
      checklistNotice: byFormat.checklist.notice,
      checklistCorrect: byFormat.checklist.correct,
      checklistSeconds: byFormat.checklist.seconds,
      checklistEase: byFormat.checklist.ease,
      preferred: pref ? pref.value : "",
      comment: $("comment").value.trim()
    });
    store(rows);
    $("saved-msg").hidden = false;
    $("save").disabled = true;
    renderResults();
  }

  function again() {
    $("step-done").hidden = true;
    $("step-start").hidden = false;
    $("save").disabled = false;
    $("comment").value = "";
    $("homelang").value = "";
    Array.prototype.forEach.call(document.querySelectorAll("input[name=prefer]"), function (r) { r.checked = false; });
    window.scrollTo(0, 0);
  }

  var COLUMNS = ["tester", "date", "role", "homeLanguage", "englishComfort", "originalNotice", "originalCorrect", "originalSeconds", "originalEase",
    "checklistNotice", "checklistCorrect", "checklistSeconds", "checklistEase", "preferred", "comment"];

  function avg(rows, key) {
    var vals = rows.map(function (r) { return r[key]; }).filter(function (v) { return typeof v === "number"; });
    if (!vals.length) return null;
    return vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
  }

  function renderResults() {
    var rows = load();
    var sum = $("results-summary");
    var table = $("results-table");
    table.innerHTML = "";
    if (!rows.length) { sum.innerHTML = "<p class='muted'>No testers yet.</p>"; return; }
    var oc = avg(rows, "originalCorrect"), cc = avg(rows, "checklistCorrect");
    var os = avg(rows, "originalSeconds"), cs = avg(rows, "checklistSeconds");
    var oe = avg(rows, "originalEase"), ce = avg(rows, "checklistEase");
    var prefer = rows.filter(function (r) { return r.preferred === "checklist"; }).length;
    function f(n, d) { return n === null ? "–" : n.toFixed(d); }
    sum.innerHTML =
      "<p><span class='pill'>" + rows.length + " testers</span></p>" +
      "<table><tr><th></th><th>Original notice</th><th>NoticeBridge</th></tr>" +
      "<tr><td>Average correct (of 3)</td><td>" + f(oc, 2) + "</td><td>" + f(cc, 2) + "</td></tr>" +
      "<tr><td>Average seconds</td><td>" + f(os, 0) + "</td><td>" + f(cs, 0) + "</td></tr>" +
      "<tr><td>Average ease (1-5)</td><td>" + f(oe, 1) + "</td><td>" + f(ce, 1) + "</td></tr>" +
      "<tr><td>Preferred NoticeBridge</td><td colspan='2'>" + prefer + " of " + rows.length + "</td></tr></table>";
    var head = document.createElement("tr");
    COLUMNS.forEach(function (c) { var th = document.createElement("th"); th.textContent = c; head.appendChild(th); });
    table.appendChild(head);
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      COLUMNS.forEach(function (c) { var td = document.createElement("td"); td.textContent = r[c] === undefined || r[c] === null ? "" : r[c]; tr.appendChild(td); });
      table.appendChild(tr);
    });
  }

  function exportCSV() {
    var rows = load();
    var esc = function (v) { v = v === undefined || v === null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var csv = [COLUMNS.join(",")].concat(rows.map(function (r) { return COLUMNS.map(function (c) { return esc(r[c]); }).join(","); })).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "noticebridge-test-results.csv";
    document.body.appendChild(a); a.click(); a.remove();
  }

  $("begin").addEventListener("click", begin);
  $("save").addEventListener("click", save);
  $("again").addEventListener("click", again);
  $("export").addEventListener("click", exportCSV);
  $("wipe").addEventListener("click", function () {
    if (confirm("Delete all saved test results on this device?")) { store([]); renderResults(); }
  });
  renderResults();
})();
