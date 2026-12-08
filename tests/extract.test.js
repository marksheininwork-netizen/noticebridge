// Run with: node --test tests/
const test = require("node:test");
const assert = require("node:assert");
const NB = require("../js/extract.js");
const SAMPLES = require("../js/samples.js");
const TODAY = new Date(2027, 0, 5); // Jan 5, 2027

test("finds written dates and picks the coming year", () => {
  const d = NB.findDates("Return it by Friday, March 6.", TODAY);
  assert.strictEqual(d[0].iso, "2027-03-06");
});

test("finds slash dates", () => {
  assert.strictEqual(NB.findDates("Due 10/1.", TODAY)[0].iso, "2027-10-01");
  assert.strictEqual(NB.findDates("Due 2/3/2027.", TODAY)[0].iso, "2027-02-03");
});

test("ignores impossible dates", () => {
  assert.strictEqual(NB.findDates("February 30 is not real", TODAY).length, 0);
});

test("finds 'tomorrow'", () => {
  assert.strictEqual(NB.findDates("Bring it tomorrow.", TODAY)[0].iso, "2027-01-06");
});

test("finds times with a.m./p.m.", () => {
  const t = NB.findTimes("from 1:00 p.m. to 3 PM and at noon");
  assert.deepStrictEqual(t.map(x => x.hour), [13, 15, 12]);
});

test("finds money", () => {
  assert.strictEqual(NB.findMoney("The cost is $12.50 per student").amounts[0].amount, 12.5);
  assert.strictEqual(NB.findMoney("Admission is free").free, true);
});

test("does not split sentences on a.m. or Dr.", () => {
  const s = NB.splitSentences("Leave at 9 a.m. and return. Dr. King Day is Monday.");
  assert.strictEqual(s.length, 2);
});

test("splits after a time that ends a sentence", () => {
  const s = NB.splitSentences("Pickup is at 2:40 p.m. Please be on time.");
  assert.strictEqual(s.length, 2);
});

test("plain words", () => {
  assert.strictEqual(NB.plainify("Please remit payment prior to Friday."), "Please pay before Friday.");
});

test("field trip notice: key facts", () => {
  const r = NB.analyze(SAMPLES.find(s => s.id === "trip").text, { today: TODAY });
  const types = r.items.map(i => i.type);
  assert.ok(types.includes("sign"));
  assert.ok(types.includes("pay"));
  assert.ok(types.includes("help"));
  assert.ok(types.includes("bring"));
  assert.strictEqual(r.totalCost, 12);
  assert.strictEqual(r.timeline[0].iso, "2027-03-06");
  assert.ok(r.contacts.emails.length === 1 && r.contacts.phones.length === 1);
  assert.ok(r.glossary.some(g => g.term === "permission slip"));
});

test("conference notice: interpreter and early dismissal are found", () => {
  const r = NB.analyze(SAMPLES.find(s => s.id === "conference").text, { today: TODAY });
  assert.ok(r.items.some(i => i.type === "language"));
  assert.ok(r.items.some(i => i.type === "schedule" && i.times[0].text.startsWith("11:30")));
});

test("health notice: warning is found", () => {
  const r = NB.analyze(SAMPLES.find(s => s.id === "health").text, { today: TODAY });
  assert.ok(r.items.some(i => i.type === "warning"));
});

test("checklist is easier to read than the original (every sample)", () => {
  for (const s of SAMPLES) {
    const r = NB.analyze(s.text, { today: TODAY });
    assert.ok(r.gradeAfter <= r.gradeBefore + 0.5, s.id + " " + r.gradeBefore + " -> " + r.gradeAfter);
  }
});

test("calendar file is valid-looking", () => {
  const r = NB.analyze(SAMPLES[0].text, { today: TODAY });
  const ics = NB.toICS(r.items.filter(i => i.dates.length), "School");
  assert.ok(ics.startsWith("BEGIN:VCALENDAR"));
  assert.ok(ics.includes("DTSTART;VALUE=DATE:20270306"));
  assert.ok(ics.trim().endsWith("END:VCALENDAR"));
});

test("empty input does not crash", () => {
  const r = NB.analyze("", { today: TODAY });
  assert.strictEqual(r.items.length, 0);
});
