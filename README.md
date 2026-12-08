# 🌉 NoticeBridge

**School notices, made simple.** Paste a letter from your child's school and NoticeBridge pulls out **what to do**, **when**, and **how much it costs**. Then you can translate the short checklist, hear it read aloud, or add the dates to your phone calendar.

**Live app:** https://marksheininwork-netizen.github.io/noticebridge/
**Help test it (5 minutes):** https://marksheininwork-netizen.github.io/noticebridge/test.html

Made for the **Future Impact Challenge 2027**, theme *Education, Growth & Opportunity*.

---

## The problem

Schools send families a lot of paperwork: permission slips, fees, early dismissals, health forms. Missing one can mean a child misses a trip, gets marked late, or is kept out of school.

For many families these notices are hard to use:

- About **5.3 million U.S. public school students (10.6%)** are English learners ([NCES, fall 2021](https://nces.ed.gov/programs/coe/indicator/cgf/english-learners)).
- In New York City, about **42%** of public school students speak a language other than English at home, and more than **329,000 students (30%)** have no parent who speaks English fluently ([Advocates for Children of New York, 2022](https://advocatesforchildren.org/wp-content/uploads/2022/06/more_than_translation.pdf)).
- An estimated **29,608** NYC students have parents with limited English who speak a language *outside* the nine languages that city school documents are routinely translated into (same source).
- Even in English, notices are written in long, formal sentences. Our four example notices score between **grade 6.7 and grade 12** on the Flesch-Kincaid reading scale.

Translation alone isn't enough: a perfectly translated three-paragraph letter is still three paragraphs. Parents need the **action items**.

## What NoticeBridge does

1. **Finds the important sentences**: anything with a request word (*please, must, required, by...*), a date, a time, or a cost.
2. **Sorts them** into types a parent understands: ✍️ Sign, 💵 Pay, 📨 Send back, 📝 Sign up, 🎒 Bring, 🏫 Come to school, 🕒 Schedule change, 🩺 Health, ⚠️ Warning, 🤝 Money help, 🗣️ Language help, 🙂 Optional.
3. **Rewrites hard phrases** in plain words ("prior to" → "before", "remit payment" → "pay") and keeps only the main part of long sentences.
4. **Builds a timeline** of key dates, soonest first, with "in 3 days" countdowns.
5. **Explains school words** like *permission slip, PTA, IEP, early dismissal*.
6. **Helps you act**:
   - 🌐 Translate the short checklist into 21 languages (opens Google Translate)
   - 🔊 Read it aloud
   - 📆 Download a calendar file with a reminder the day before
   - 📋 Copy or 🖨️ print it
7. Always shows **the original sentence** under each item, so nothing is hidden or changed without you seeing it.

**Privacy:** everything runs in your browser. The notice is never uploaded or stored. Only the short checklist is sent to Google Translate, and only if you press Translate.

## How we test it

`test.html` is a small user study built into the app:

- Each tester reads **two notices**: one as the original text, one as a NoticeBridge checklist.
- They answer **3 questions** about each (deadline, cost, what to do) and rate how easy it was.
- The app times each notice and alternates which notice gets which format for each new tester, so the comparison is fair.
- No names are collected. Results stay on the testing device and can be downloaded as a CSV.

There are also **15 automated tests** for the extraction rules:

```bash
npm test
```

## How it's built

| Part | File | What it does |
|---|---|---|
| Brain | `js/extract.js` | Splits sentences, finds dates/times/money/contacts, sorts actions, rewrites plain words, measures reading level, makes calendar files |
| Page | `index.html`, `js/app.js`, `css/style.css` | The app people use |
| Examples | `js/samples.js` | Four made-up notices in the style of real ones |
| User test | `test.html`, `js/test.js` | The comprehension study |
| Tests | `tests/extract.test.js` | Automated checks |

Plain HTML, CSS and JavaScript with **no libraries and no server**, hosted free on GitHub Pages. It works on any phone with a browser.

### Why rules instead of a chatbot?

We chose transparent pattern rules for the first version because:
- **Trust:** every checklist line links back to the exact sentence it came from. An AI chatbot can "hallucinate" a date that isn't in the letter.
- **Privacy:** no notice text has to be sent to an AI company.
- **Cost:** it is free to run for any number of families.

AI *is* used where it's strongest: neural machine translation (Google Translate) for the short checklist. Research shows it is mostly accurate but not perfect (92% of sentences accurate for Spanish and 81% for Chinese in hospital instructions, [Khoong et al., JAMA Internal Medicine, 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6450297/)), which is why we translate short, simple sentences and remind families to confirm important things with the school.

## Limitations

- Works on English notices only (as input).
- Rules can miss unusual wording; that's why the original sentence is always shown.
- Dates without a year are assumed to be the next time that date comes.
- Text in photos or PDFs must be copied first (a future version could read photos).

## Run it yourself

Download the code and open `index.html` in any browser. No install needed.

## AI use

This project was built with help from Claude (Anthropic), an AI assistant, which wrote much of the code and helped find research sources. The student chose the problem, made design decisions, ran the user tests, and wrote the report. The app itself uses Google Translate (neural machine translation) only when a user presses Translate.

## License

MIT
