import assert from "node:assert/strict";
import { test } from "node:test";
import { FIXTURES } from "../src/lib/fixtures";
import { mockHint, mockScore } from "../src/lib/mock";
import { PHRASES } from "../src/lib/phrases";
import { openingLine } from "../src/lib/recallLines";
import { romanise } from "../src/lib/romanise";
import { buildSample } from "../src/lib/samples";
import { LANGUAGES, NARRATOR, NATIVE_NAMES, htmlLang, speechLang, type Language } from "../src/lib/types";
import { castVoices, voicesFor } from "../src/lib/voices";

const ALL = Object.keys(LANGUAGES) as Language[];
const INDIC = /[ऀ-ൿ]/u;

test("ten Indian languages are offered", () => {
  assert.equal(ALL.length, 10);
  assert.deepEqual(Object.keys(NATIVE_NAMES).sort(), [...ALL].sort());
  assert.equal(speechLang("od-IN"), "or-IN");
  assert.equal(htmlLang("od-IN"), "or");
  assert.equal(htmlLang("ta-IN"), "ta");
});

test("every language has a sample story whose lines rebuild its paragraphs", () => {
  for (const language of ALL) {
    const fixture = FIXTURES[language];
    const story = buildSample(language, 0);
    const names = fixture.characters.map((c) => c.name);
    assert.equal(story.pages.length, 2, language);
    assert.equal(fixture.pages[0].lines[0].text, fixture.title, language);
    for (const page of fixture.pages) {
      page.blocks.forEach((block, b) => {
        const joined = page.lines
          .filter((l) => l.block === b)
          .map((l) => l.text)
          .join(" ");
        assert.equal(joined, block, `${language} block ${b}`);
      });
      for (const line of page.lines) assert.ok(line.speaker === NARRATOR || names.includes(line.speaker), `${language} ${line.speaker}`);
    }
    const text = fixture.pages.flatMap((p) => p.blocks).join(" ");
    for (const point of story.points) {
      assert.equal(point.keywords.length, 3, `${language} ${point.point}`);
      for (const keyword of point.keywords) assert.ok(text.includes(keyword), `${language} keyword ${keyword}`);
    }
  }
});

test("retelling the sample out loud lights every lamp in every language", () => {
  for (const language of ALL) {
    const story = buildSample(language, 0);
    const told = story.lines.map((l) => l.text).join(" ");
    const results = mockScore(told, story.points.map((p) => ({ id: p.id, keywords: p.keywords })));
    assert.ok(results.every((r) => r.hit), language);
  }
});

test("every language has its own lines for the next-day retelling", () => {
  for (const language of ALL) {
    const phrases = PHRASES[language];
    const name = FIXTURES[language].characters[0].name;
    assert.ok(openingLine(language, name).includes(name), language);
    assert.notEqual(openingLine(language, NARRATOR), openingLine(language, name), language);
    for (const line of [phrases.greet, phrases.praise, phrases.retry, phrases.safeHint, phrases.hint("x")]) {
      assert.match(line, INDIC, language);
    }
    const story = buildSample(language, 0);
    const point = story.points[1];
    const hint = mockHint(language, point, story.lines);
    assert.ok(!point.keywords.some((k) => hint.includes(k)), `${language} hint gives away: ${hint}`);
  }
});

test("every language casts distinct male and female voices from its own pool", () => {
  for (const language of ALL) {
    const cast = castVoices(language, [
      { name: "a", gender: "female", age: "adult", description: "" },
      { name: "b", gender: "male", age: "adult", description: "" },
    ]);
    const voices = voicesFor(language);
    assert.ok(voices.length >= 4, language);
    assert.equal(new Set(Object.values(cast)).size, 3, language);
    assert.ok(Object.values(cast).every((v) => voices.includes(v)), language);
  }
});

test("free Roman letters cover every script without leaving any letters behind", () => {
  for (const language of ALL) {
    const text = FIXTURES[language].pages.flatMap((p) => p.blocks).join(" ");
    const roman = romanise(text, language);
    assert.doesNotMatch(roman, INDIC, language);
    assert.equal(roman.split(/\s+/).length, text.split(/\s+/).length, language);
  }
});

test("free Roman letters follow each language's sounds", () => {
  const cases: [Language, string, string][] = [
    ["bn-IN", "গ্রামের ধারে একটা বুড়ো বটগাছ", "graamer dhaare ekta buro batgaachh"],
    ["bn-IN", "বিশ্বাস বিদ্যা", "bishwaas bidya"],
    ["gu-IN", "ગામના પાદરે એક ઘરડો વડ", "gaamna paadre ek ghardo vad"],
    ["ml-IN", "മുത്തച്ഛൻ കാറ്റ് എന്റെ നിങ്ങൾ", "muthachhan kaattu ente ningal"],
    ["mr-IN", "म्हातारा वड उभा होता.", "mhaataara vad ubha hota."],
    ["od-IN", "ବୁଢ଼ା ବରଗଛ ଜଗନ୍ନାଥ", "burha baragachh jagannaath"],
    ["pa-IN", "ਬੁੱਢਾ ਬੋਹੜ ਦਾਦਾ ਜੀ ਪੁੱਤ", "buddha bohar daada ji putt"],
    ["ta-IN", "தம்பி பச்சை வெற்றி ஒன்று அகம்", "thambi pacchai vetri ondru agam"],
    ["te-IN", "ముసలి మర్రిచెట్టు", "musali marrichettu"],
  ];
  for (const [language, text, roman] of cases) assert.equal(romanise(text, language), roman, language);
});
