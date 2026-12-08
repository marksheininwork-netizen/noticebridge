/*
 * NoticeBridge — the "brain" of the app.
 *
 * This file reads a school notice (plain English text) and pulls out the
 * things a busy parent actually needs:
 *   - WHEN things happen (dates and times)
 *   - WHAT it COSTS (money)
 *   - WHAT TO DO (sign, bring, pay, return, sign up, attend...)
 *   - WHO TO CONTACT (emails and phone numbers)
 *   - school words that may be confusing, with plain meanings
 *
 * It works with simple, explainable rules (patterns), not a hidden model,
 * so every result can be traced back to a sentence in the notice.
 * Everything runs inside the browser: the notice is never sent anywhere.
 *
 * The same file also runs in Node.js so we can test it (see tests/).
 */
(function (root) {
  "use strict";

  var MONTHS = ["january", "february", "march", "april", "may", "june", "july",
    "august", "september", "october", "november", "december"];
  var MONTH_SHORT = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7,
    sep: 8, sept: 8, oct: 9, nov: 10, dec: 11 };
  var WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

  // ---------------------------------------------------------------------------
  // 1. Split the notice into sentences
  // ---------------------------------------------------------------------------
  function splitSentences(text) {
    var clean = String(text || "")
      .replace(/\r/g, "")
      .replace(/[•▪●◦]\s*/g, "\n")           // bullet characters start new lines
      .replace(/[ \t]+/g, " ");
    var pieces = [];
    clean.split(/\n+/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      // Split on . ! ? followed by a space and a capital letter or number.
      // Avoid splitting "a.m." / "p.m." / "Mr." / "Dr." / "St.".
      var protectedLine = line
        .replace(/\b([ap])\.m\./gi, "$1_m_")
        .replace(/\b(Mr|Mrs|Ms|Dr|Jr|Sr|St|Ave|No|Rm|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|e\.g|i\.e)\./g, "$1_DOT_");
      protectedLine.split(/(?<=[.!?]|_m_)\s+(?=["'(A-Z0-9$])/).forEach(function (s) {
        s = s.replace(/_m_/g, ".m.").replace(/_DOT_/g, ".").trim();
        if (s) pieces.push(s);
      });
    });
    return pieces;
  }

  // ---------------------------------------------------------------------------
  // 2. Dates
  // ---------------------------------------------------------------------------
  var MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
  var DAY_RE = "(\\d{1,2})(?:st|nd|rd|th)?";
  var WEEKDAY_RE = "(?:(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?\\.?,?\\s+)?";

  function monthIndex(word) {
    word = word.toLowerCase().replace(".", "");
    var full = MONTHS.indexOf(word);
    if (full >= 0) return full;
    return MONTH_SHORT[word.slice(0, 4)] !== undefined ? MONTH_SHORT[word.slice(0, 4)] : MONTH_SHORT[word.slice(0, 3)];
  }

  // Choose a year for a date with no year: the next time that day comes
  // (a notice almost always talks about the near future).
  function inferYear(month, day, today) {
    var y = today.getFullYear();
    var candidate = new Date(y, month, day);
    var sixtyDaysAgo = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 60);
    if (candidate < sixtyDaysAgo) y += 1;
    return y;
  }

  function iso(y, m, d) {
    return y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }

  function validDay(y, m, d) {
    var dt = new Date(y, m, d);
    return dt.getFullYear() === y && dt.getMonth() === m && dt.getDate() === d;
  }

  function findDates(sentence, today) {
    today = today || new Date();
    var found = [];
    var used = [];
    function add(index, length, text, y, m, d) {
      for (var i = 0; i < used.length; i++) {
        if (index < used[i][1] && index + length > used[i][0]) return; // overlaps
      }
      if (!validDay(y, m, d)) return;
      used.push([index, index + length]);
      found.push({ text: text.trim(), iso: iso(y, m, d), index: index });
    }
    var m;
    // "Friday, March 14, 2027" / "March 14" / "Mar. 14th"
    var reMonthFirst = new RegExp("\\b" + WEEKDAY_RE + MONTH_RE + "\\s+" + DAY_RE + "(?:,?\\s+(\\d{4}))?\\b", "gi");
    while ((m = reMonthFirst.exec(sentence))) {
      var mi = monthIndex(m[2]);
      var day = parseInt(m[3], 10);
      var year = m[4] ? parseInt(m[4], 10) : inferYear(mi, day, today);
      add(m.index, m[0].length, m[0], year, mi, day);
    }
    // "14 March 2027" / "the 14th of March"
    var reDayFirst = new RegExp("\\b(?:the\\s+)?" + DAY_RE + "\\s+(?:of\\s+)?" + MONTH_RE + "(?:,?\\s+(\\d{4}))?\\b", "gi");
    while ((m = reDayFirst.exec(sentence))) {
      var mi2 = monthIndex(m[2]);
      var day2 = parseInt(m[1], 10);
      var year2 = m[3] ? parseInt(m[3], 10) : inferYear(mi2, day2, today);
      add(m.index, m[0].length, m[0], year2, mi2, day2);
    }
    // "3/14" / "3/14/27" / "3/14/2027"  (US style month/day)
    var reSlash = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g;
    while ((m = reSlash.exec(sentence))) {
      var mo = parseInt(m[1], 10) - 1;
      var dd = parseInt(m[2], 10);
      if (mo < 0 || mo > 11) continue;
      var yy = m[3] ? parseInt(m[3], 10) : inferYear(mo, dd, today);
      if (yy < 100) yy += 2000;
      add(m.index, m[0].length, m[0], yy, mo, dd);
    }
    // "tomorrow", "today", "this Friday", "next Monday", "by Friday"
    var reRelative = /\b(today|tonight|tomorrow|(?:this|next|by|on)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday))\b/gi;
    while ((m = reRelative.exec(sentence))) {
      var word = m[1].toLowerCase();
      var target = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      if (word === "tomorrow") target.setDate(target.getDate() + 1);
      else if (word !== "today" && word !== "tonight") {
        var wd = WEEKDAYS.indexOf(m[2].toLowerCase());
        var diff = (wd - target.getDay() + 7) % 7;
        if (diff === 0) diff = 7;
        if (/^next/.test(word) && diff < 7) diff += 0; // "next Friday" = the coming Friday (most common meaning)
        target.setDate(target.getDate() + diff);
      }
      add(m.index, m[0].length, m[0], target.getFullYear(), target.getMonth(), target.getDate());
    }
    found.sort(function (a, b) { return a.index - b.index; });
    return found;
  }

  // ---------------------------------------------------------------------------
  // 3. Times
  // ---------------------------------------------------------------------------
  function findTimes(sentence) {
    var out = [];
    var re = /\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?=[\s,;)\-–]|$)|\b(noon|midnight)\b/gi;
    var m;
    while ((m = re.exec(sentence))) {
      if (m[4]) {
        out.push({ text: m[4], hour: m[4].toLowerCase() === "noon" ? 12 : 0, minute: 0 });
        continue;
      }
      var h = parseInt(m[1], 10);
      var min = m[2] ? parseInt(m[2], 10) : 0;
      if (h < 1 || h > 12 || min > 59) continue;
      var pm = /p/i.test(m[3]);
      var hour24 = (h % 12) + (pm ? 12 : 0);
      out.push({ text: m[0].trim(), hour: hour24, minute: min });
    }
    return out;
  }

  // ---------------------------------------------------------------------------
  // 4. Money
  // ---------------------------------------------------------------------------
  function findMoney(sentence) {
    var out = [];
    var re = /\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)|\b(\d+(?:\.\d{2})?)\s+dollars\b/gi;
    var m;
    while ((m = re.exec(sentence))) {
      var amount = parseFloat((m[1] || m[2]).replace(/,/g, ""));
      out.push({ text: m[0].trim(), amount: amount });
    }
    var free = /\b(free of charge|at no cost|no cost|free)\b/i.exec(sentence);
    return { amounts: out, free: !!free && out.length === 0 };
  }

  // ---------------------------------------------------------------------------
  // 5. Contacts
  // ---------------------------------------------------------------------------
  function findContacts(text) {
    var emails = (String(text).match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) || []);
    var phones = (String(text).match(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g) || []);
    return {
      emails: unique(emails),
      phones: unique(phones.map(function (p) { return p.trim(); }))
    };
  }

  function unique(list) {
    var seen = {};
    return list.filter(function (x) {
      var k = x.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Actions: what the parent has to DO
  // ---------------------------------------------------------------------------
  // Order matters: the first matching rule names the action.
  var ACTION_RULES = [
    { type: "warning", label: "Important warning", icon: "⚠️", re: /\b(excluded|will not be (?:allowed|permitted|admitted)|not be able to (?:attend|participate)|marked (?:absent|tardy|late)|will be marked)\b/i },
    { type: "language", label: "Language help available", icon: "🗣️", re: /\b(interpret(?:ation|er|ers)|translat(?:ion|ions|ed|or|ors)|in your (?:home )?language|any language)\b/i },
    { type: "optional", label: "Optional", icon: "🙂", re: /\b(optional|not required|voluntary)\b/i },
    { type: "help", label: "Money help available", icon: "🤝", re: /\b(cost is a concern|financial (?:help|assistance|aid)|cannot afford|can't afford|fee waiver|scholarships? (?:are|is) available)\b/i },
    { type: "sign", label: "Sign", icon: "✍️", re: /\b(sign(?:ed|ing)?|signature|permission (?:slip|form)|consent form)\b/i },
    { type: "pay", label: "Pay", icon: "💵", re: /\b(pay|payment|fee|fees|cost|costs|tuition|remit|cash|check payable|money order)\b|\$\s?\d/i },
    { type: "return", label: "Send back", icon: "📨", re: /\b(return(?:ed)?\s+(?:the|this|it|them|a|your|signed|all|by)|(?:is|be|are)\s+returned|send (?:it |them )?back|turn(?:ed)? in|hand in|submit(?:ted)?|due)\b/i },
    { type: "register", label: "Sign up", icon: "📝", re: /\b(register|registration|sign[- ]up|enroll|rsvp|apply|application|reserve)\b/i },
    { type: "bring", label: "Bring / pack", icon: "🎒", re: /\b(bring|pack|wear|dress|send (?:your child|students?) with|lunch|water bottle|supplies|uniform|sneakers|jacket)\b/i },
    { type: "attend", label: "Come to school", icon: "🏫", re: /\b(attend|join us|meeting|conference|open house|workshop|invited|ceremony|performance|concert|curriculum night|back[- ]to[- ]school night)\b/i },
    { type: "schedule", label: "Schedule change", icon: "🕒", re: /\b(no school|closed|closure|early dismissal|half[- ]day|dismiss(?:al|ed)|delayed opening|snow day|holiday|recess|remote learning|day off)\b/i },
    { type: "health", label: "Health", icon: "🩺", re: /\b(vaccin\w*|immuniz\w*|physical exam|medical|medication|nurse|allerg\w*|lice|screening|health form)\b/i },
    { type: "event", label: "Event", icon: "📅", re: /\b(trip|take place|takes place|will be held|is scheduled|event|day)\b/i },
    { type: "contact", label: "Contact school", icon: "📞", re: /\b(call|contact|email|reach out|questions\?|let us know|notify|inform the)\b/i }
  ];

  // Words that show a sentence is a request, not just information.
  var REQUEST_WORDS = /\b(please|must|need(?:s)? to|required|mandatory|should|will need|make sure|be sure|remember|don't forget|do not forget|reminder|deadline|no later than|by)\b/i;

  function classify(sentence) {
    for (var i = 0; i < ACTION_RULES.length; i++) {
      if (ACTION_RULES[i].re.test(sentence)) return ACTION_RULES[i];
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // 7. Plain-language rewrite (simple word swaps, always shown next to the original)
  // ---------------------------------------------------------------------------
  var PLAIN_SWAPS = [
    [/\bprior to\b/gi, "before"],
    [/\bin lieu of\b/gi, "instead of"],
    [/\bin order to\b/gi, "to"],
    [/\bno later than\b/gi, "by"],
    [/\bat (?:your|the) earliest convenience\b/gi, "soon"],
    [/\bwe kindly ask that you\b/gi, "please"],
    [/\bwe ask that you\b/gi, "please"],
    [/\bparents and guardians\b/gi, "parents"],
    [/\bparents\/guardians\b/gi, "parents"],
    [/\butilize\b/gi, "use"],
    [/\bcommence(?:s)?\b/gi, "start"],
    [/\bterminate(?:s)?\b/gi, "end"],
    [/\bremit payment\b/gi, "pay"],
    [/\bremit\b/gi, "pay"],
    [/\bmandatory\b/gi, "required"],
    [/\bobligatory\b/gi, "required"],
    [/\bregarding\b/gi, "about"],
    [/\bpertaining to\b/gi, "about"],
    [/\bapproximately\b/gi, "about"],
    [/\bsufficient\b/gi, "enough"],
    [/\bassist\b/gi, "help"],
    [/\bassistance\b/gi, "help"],
    [/\bpurchase\b/gi, "buy"],
    [/\bfacilitate\b/gi, "help with"],
    [/\bensure\b/gi, "make sure"],
    [/\bnotify\b/gi, "tell"],
    [/\binquiries\b/gi, "questions"],
    [/\bsubsequently\b/gi, "then"],
    [/\bhowever,\s*/gi, "but "],
    [/\btardy\b/gi, "late"],
    [/\bin attendance\b/gi, "there"],
    [/\bexcused absence\b/gi, "allowed absence (with a reason)"],
    [/\bdismissal\b/gi, "pickup / end of the school day"]
  ];

  function plainify(sentence) {
    var s = sentence;
    PLAIN_SWAPS.forEach(function (pair) { s = s.replace(pair[0], pair[1]); });
    // Remove polite filler at the start.
    s = s.replace(/^(?:kindly\s+)?(?:please be advised that|please note that|this is to inform you that|we would like to (?:inform|remind) you that|we are writing to (?:inform|let) you (?:know )?that)\s*/i, "");
    s = s.replace(/\s{2,}/g, " ").trim();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  // Long sentences are split into parts ("clauses"). The part that holds the
  // action becomes the short checklist line; the full sentence stays available.
  function mainClause(sentence, rule) {
    var parts = sentence
      .split(/;\s+|,\s+(?:and|but|so|which|where)\s+|\s+and\s+(?=(?:please|students|you|we|there|each)\b)/i)
      .map(function (p) { return p.trim(); })
      .filter(function (p) { return p.split(/\s+/).length >= 3; });
    if (parts.length <= 1) return sentence;
    var pick = null;
    for (var i = 0; i < parts.length && !pick; i++) {
      if (rule && rule.re.test(parts[i])) pick = parts[i];
    }
    pick = pick || parts[0];
    pick = pick.replace(/[,;:]$/, "");
    if (!/[.!?]$/.test(pick)) pick += ".";
    return pick.charAt(0).toUpperCase() + pick.slice(1);
  }

  // ---------------------------------------------------------------------------
  // 8. School words glossary
  // ---------------------------------------------------------------------------
  var GLOSSARY = [
    ["permission slip", "A form you sign to say your child is allowed to do something (like a trip)."],
    ["field trip", "A class trip outside the school, usually during the school day."],
    ["early dismissal", "School ends earlier than usual that day. Pick your child up earlier."],
    ["half day", "Students go home around the middle of the day."],
    ["parent-teacher conference", "A short meeting with your child's teacher about how your child is doing."],
    ["parent teacher conference", "A short meeting with your child's teacher about how your child is doing."],
    ["report card", "The paper that shows your child's grades."],
    ["progress report", "A note in the middle of a term that shows how your child is doing so far."],
    ["pta", "Parent Teacher Association: a group of parents and teachers who help the school. Joining is optional."],
    ["pto", "Parent Teacher Organization: a group of parents and teachers who help the school. Joining is optional."],
    ["iep", "Individualized Education Program: a written plan of special help for a student with a disability."],
    ["504 plan", "A written plan that gives a student changes (like extra time) because of a health need or disability."],
    ["chaperone", "An adult who goes with the class on a trip to help watch the students."],
    ["open house", "An event where families can visit the school and meet teachers."],
    ["curriculum night", "An evening when teachers explain what your child will learn this year."],
    ["back-to-school night", "An evening when teachers explain what your child will learn this year."],
    ["regents", "New York State tests that high school students must pass to graduate."],
    ["state test", "A test given to all students in the state, usually in reading and math."],
    ["standardized test", "A test given the same way to many students so results can be compared."],
    ["immunization", "A vaccine (shot) that protects against a disease. Schools may require proof."],
    ["vaccination", "A vaccine (shot) that protects against a disease. Schools may require proof."],
    ["attendance", "Whether your child came to school. Missing many days can cause problems."],
    ["truancy", "Missing school without an allowed reason."],
    ["guidance counselor", "A school staff member who helps students with classes, problems and college plans."],
    ["school counselor", "A school staff member who helps students with classes, problems and college plans."],
    ["free and reduced-price lunch", "A program that gives school meals for free or cheaper to families who qualify."],
    ["free lunch", "School meals at no cost."],
    ["after-school program", "Supervised activities at school after classes end."],
    ["picture day", "The day students have their school photos taken. Buying photos is usually optional."],
    ["fundraiser", "An event or sale to raise money for the school. Taking part is usually optional."],
    ["dress code", "School rules about what students may wear."],
    ["detention", "A punishment where a student must stay in a room for a set time."],
    ["suspension", "A punishment where a student cannot come to class for some days."],
    ["midterm", "A big test in the middle of a term."],
    ["semester", "Half of the school year."],
    ["trimester", "One third of the school year."],
    ["snow day", "School is closed because of bad weather."],
    ["remote learning", "Classes happen online from home instead of in the building."],
    ["rsvp", "Tell the school if you will come or not."],
    ["homeroom", "The class where your child starts the day and attendance is taken."],
    ["parent portal", "A website or app where you can see your child's grades, attendance and messages."],
    ["nycschools account", "New York City's parent website account to see your child's grades, attendance and schedule."]
  ];

  function findGlossary(text) {
    var lower = " " + String(text).toLowerCase().replace(/[^a-z0-9\- ]+/g, " ") + " ";
    var out = [];
    var seenMeaning = {};
    GLOSSARY.forEach(function (g) {
      var term = g[0];
      var re = new RegExp("[^a-z0-9]" + term.replace(/[-]/g, "[- ]?") + "s?[^a-z0-9]", "i");
      if (re.test(lower) && !seenMeaning[g[1]]) {
        seenMeaning[g[1]] = true;
        out.push({ term: term, meaning: g[1] });
      }
    });
    return out;
  }

  // ---------------------------------------------------------------------------
  // 9. Readability: Flesch-Kincaid grade level (a standard formula)
  //    grade = 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59
  // ---------------------------------------------------------------------------
  function countSyllables(word) {
    word = word.toLowerCase().replace(/[^a-z]/g, "");
    if (!word) return 0;
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
    var groups = word.match(/[aeiouy]{1,2}/g);
    return Math.max(1, groups ? groups.length : 1);
  }

  function readingGrade(text) {
    var sentences = splitSentences(text).filter(function (s) { return /[a-z]/i.test(s); });
    var words = String(text).match(/[A-Za-z][A-Za-z'’-]*/g) || [];
    if (!sentences.length || !words.length) return null;
    var syllables = words.reduce(function (sum, w) { return sum + countSyllables(w); }, 0);
    var grade = 0.39 * (words.length / sentences.length) + 11.8 * (syllables / words.length) - 15.59;
    return Math.max(0, Math.round(grade * 10) / 10);
  }

  // ---------------------------------------------------------------------------
  // 10. Put it all together
  // ---------------------------------------------------------------------------
  function analyze(text, options) {
    options = options || {};
    var today = options.today || new Date();
    var sentences = splitSentences(text);
    var items = [];

    sentences.forEach(function (sentence, i) {
      var dates = findDates(sentence, today);
      var times = findTimes(sentence);
      var money = findMoney(sentence);
      var rule = classify(sentence);
      var isRequest = REQUEST_WORDS.test(sentence);
      // Keep a sentence if it asks the parent to do something, or it has a
      // date/time/cost tied to an action or schedule change.
      var important = rule && (isRequest || dates.length || times.length || money.amounts.length ||
        ["schedule", "sign", "pay", "warning", "help", "language", "optional"].indexOf(rule.type) >= 0);
      if (rule && rule.type === "event" && !dates.length && !times.length) important = false;
      if (!important) return;
      items.push({
        id: i,
        type: rule.type,
        label: rule.label,
        icon: rule.icon,
        original: sentence,
        plain: plainify(sentence),
        short: mainClause(plainify(sentence), rule),
        dates: dates,
        times: times,
        money: money.amounts,
        free: money.free
      });
    });

    // Keep the notice's own order for the checklist (it is usually logical),
    // and build a separate timeline of dated items, soonest first.
    var timeline = [];
    items.forEach(function (it) {
      it.dates.forEach(function (d) {
        timeline.push({ iso: d.iso, text: d.text, label: it.label, icon: it.icon, short: it.short, itemId: it.id,
          time: it.times[0] ? it.times[0].text : null });
      });
    });
    timeline.sort(function (a, b) { return a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : a.itemId - b.itemId; });

    var allMoney = [];
    items.forEach(function (it) { it.money.forEach(function (m) { allMoney.push(m); }); });
    var plainText = items.map(function (it) { return it.short; }).join(" ");

    return {
      sentenceCount: sentences.length,
      items: items,
      timeline: timeline,
      contacts: findContacts(text),
      glossary: findGlossary(text),
      totalCost: allMoney.reduce(function (s, m) { return s + m.amount; }, 0),
      gradeBefore: readingGrade(text),
      gradeAfter: plainText ? readingGrade(plainText) : null
    };
  }

  // ---------------------------------------------------------------------------
  // 11. Calendar file (.ics) so a parent can add dates to their phone
  // ---------------------------------------------------------------------------
  function toICS(items, title) {
    function esc(s) { return String(s).replace(/\\/g, "\\\\").replace(/[,;]/g, "\\$&").replace(/\n/g, "\\n"); }
    function stamp(d) { return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); }
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NoticeBridge//EN", "CALSCALE:GREGORIAN"];
    var now = stamp(new Date());
    items.forEach(function (it, n) {
      if (!it.dates.length) return;
      var d = it.dates[0].iso.replace(/-/g, "");
      lines.push("BEGIN:VEVENT");
      lines.push("UID:noticebridge-" + d + "-" + n + "@noticebridge");
      lines.push("DTSTAMP:" + now);
      if (it.times.length) {
        var t = it.times[0];
        var hh = String(t.hour).padStart(2, "0");
        var mm = String(t.minute).padStart(2, "0");
        lines.push("DTSTART:" + d + "T" + hh + mm + "00");
        var endHour = Math.min(23, t.hour + 1);
        lines.push("DTEND:" + d + "T" + String(endHour).padStart(2, "0") + mm + "00");
      } else {
        lines.push("DTSTART;VALUE=DATE:" + d);
      }
      lines.push("SUMMARY:" + esc((title ? title + ": " : "") + it.label));
      lines.push("DESCRIPTION:" + esc(it.plain));
      lines.push("BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:" + esc(it.label), "END:VALARM");
      lines.push("END:VEVENT");
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n");
  }

  var api = {
    splitSentences: splitSentences,
    findDates: findDates,
    findTimes: findTimes,
    findMoney: findMoney,
    findContacts: findContacts,
    findGlossary: findGlossary,
    plainify: plainify,
    mainClause: mainClause,
    readingGrade: readingGrade,
    analyze: analyze,
    toICS: toICS
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NoticeBridge = api;
})(this);
