# Well Visit

A free, interactive study guide for the **ANCC Family Nurse Practitioner** exam (FNP-BC).

**Open it: https://planter50.github.io/well-visit-fnp/**

- **54 lessons** in nine units, from history taking to billing. They follow the ANCC test content outline that took effect on October 30, 2026.
- **618 written questions** and **77 question generators** that make new patients and numbers every time.
- **62 clinical tools:** heart and lung sounds, ECG strips, eardrums, retinas, skin lesions, a growth chart, screening and vaccine planners, clinical scores, drug choices and calculators.
- **18 clinic visits** where each choice changes how the patient does, **414 flashcards** with spaced review, and a skills lab with sounds, rhythms, pictures and doses.
- **Practice exam:** 175 questions in 3.5 hours with 25 unscored, as on the real exam, or a 50-question version. Flags, a calculator, a review at the end and an estimated score on the 500-point scale.
- Reference pages for drugs, screening, cutoffs, scores, red flags, mnemonics and terms.
- Works offline after the first visit. No sign-up, ads or tracking. Progress stays in your browser.

Well Visit is a study aid. It is not medical advice, and it must not be used to treat a real patient. It is not affiliated with or endorsed by ANCC or the American Nurses Association, and it contains no real exam questions. Guidelines were checked in December 2026. Sources are listed in the site under Reference.

## Android test app

A test build for Android 7 or newer is on the [releases page](https://github.com/planter50/well-visit-fnp/releases/tag/android-test).

## Run it on your computer

There is no build step.

    python3 -m http.server 8000

Then open http://localhost:8000.

## Edit the content

Everything you study is plain text in `data/`.

- `data/lessons/u1.txt` to `u9.txt`: lessons
- `data/questions/q1.txt` to `q9.txt`: questions
- `data/cards.txt`, `data/cases.txt`, `data/ref.txt`: flashcards, visits and reference pages

A question looks like this. The first word is the exam area (`as`, `dx`, `pl`, `im`, `ev`) and the level (1 recall, 2 interpret, 3 problem-solving). `=` marks the right answer, `-` a wrong one and `:` the explanation.

    im1 Before you numb a cut on the finger, what must you check?
    = Feeling, movement and blood flow
    - Hemoglobin and platelets
    - Blood pressure in both arms and both legs
    - A photo for the chart
    : Numbing hides a nerve injury.

After a change, run the checks:

    node tests/validate.mjs

Found a mistake? Please [open an issue](https://github.com/planter50/well-visit-fnp/issues/new).

Fonts: Gabarito and Figtree, under the SIL Open Font License (see `fonts/LICENSES.txt`).
