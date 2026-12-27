import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { FIXTURES } from "../src/lib/fixtures";
import { gate } from "../src/lib/gate";
import { mockAnswer, mockedServices, mockGivesAway, mockHint, mockJobId, mockJobResult, mockScore, mockScript } from "../src/lib/mock";
import { safeHint } from "../src/lib/recallLines";
import { buildSample } from "../src/lib/samples";
import { SERVICES } from "../src/lib/types";

const original = process.env.SARVAM_MOCK;
afterEach(() => {
  if (original === undefined) delete process.env.SARVAM_MOCK;
  else process.env.SARVAM_MOCK = original;
});

test("SARVAM_MOCK picks services", () => {
  process.env.SARVAM_MOCK = "all";
  assert.equal(mockedServices().length, SERVICES.length);
  process.env.SARVAM_MOCK = "tts, stt";
  assert.deepEqual(mockedServices(), ["tts", "stt"]);
  process.env.SARVAM_MOCK = "";
  assert.deepEqual(mockedServices(), []);
  process.env.SARVAM_MOCK = "none";
  assert.deepEqual(mockedServices(), []);
});

test("mock parse waits, then returns the requested sample page", () => {
  const id = mockJobId("kn-IN", 1);
  assert.equal(mockJobResult(id, Date.now()), null);
  const page = mockJobResult(id, Date.now() + 5000);
  assert.ok(page);
  assert.deepEqual(
    page.blocks.map((b) => b.text),
    FIXTURES["kn-IN"].pages[1].blocks,
  );
});

test("mock script reuses the hand-written sample script", () => {
  const blocks = FIXTURES["hi-IN"].pages[0].blocks.map((text, i) => ({ id: `x${i}`, text }));
  const script = mockScript("hi-IN", blocks);
  assert.deepEqual(
    script.characters.map((c) => c.name),
    ["मीरा", "दादाजी"],
  );
  assert.ok(script.lines.every((l) => blocks.some((b) => b.id === l.blockId)));
  assert.equal(script.points.length, 2);
});

test("mock script splits quoted dialogue from narration for any text", () => {
  const script = mockScript("hi-IN", [
    { id: "a", text: "राम ने कहा, “चलो चलें!” फिर वह रुका और सोचने लगा कि अब क्या करना चाहिए।" },
    { id: "b", text: "“कहाँ?” सीता ने पूछा।" },
  ]);
  assert.deepEqual(
    script.lines.map((l) => l.speaker),
    ["Narrator", "पात्र १", "Narrator", "पात्र २", "Narrator"],
  );
  assert.equal(script.lines[1].emotion, "excited");
  assert.equal(script.characters.length, 2);
  assert.equal(script.points.length, 1);
});

test("mock scoring needs about half of a point's keywords", () => {
  const points = [
    { id: "pt1", keywords: ["आँधी", "गाँव", "इकट्ठा"] },
    { id: "pt2", keywords: ["डिब्बा", "खोखले", "छिपा"] },
  ];
  const results = mockScore("रात को आँधी आई और पूरा गाँव पेड़ के नीचे आ गया", points);
  assert.deepEqual(
    results.map((r) => r.hit),
    [true, false],
  );
});

test("mock answers and hints stay in the story language", () => {
  const story = buildSample("kn-IN", 0);
  const context = gate({ lines: story.lines, facts: story.facts, characters: story.characters }, 5);
  assert.match(mockAnswer("kn-IN", "ತಾತ", context), /ನಾನು ತಾತ/);
  assert.match(mockHint("kn-IN", { point: "ತಾತ ಮರದ ಕೆಳಗೆ ಒಂದು ಹಳೆಯ ಪೆಟ್ಟಿಗೆ ತೋರಿಸಿದರು", keywords: ["ಪೆಟ್ಟಿಗೆ"] }), /ನೆನಪಿದೆಯಾ/);
});

test("free hints start the moment without naming its key words", () => {
  const point = { point: "दादाजी ने पेड़ के खोखले में छिपा एक पुराना डिब्बा दिखाया", keywords: ["डिब्बा", "खोखले", "छिपा"] };
  const hint = mockHint("hi-IN", point);
  assert.match(hint, /दादाजी ने/);
  assert.equal(mockGivesAway(hint, point.keywords), false);
  assert.equal(mockHint("hi-IN", { point: "डिब्बा मिला", keywords: ["डिब्बा"] }), safeHint("hi-IN"));
});

test("free hints quote the story's own line when the moment is written in English", () => {
  const lines = [{ text: "गाँव के किनारे एक बूढ़ा बरगद खड़ा था।" }, { text: "मीरा ने देखा कि तने के खोखले में एक डिब्बा छिपा था।" }];
  const point = { point: "Meera finds a box hidden in the trunk.", keywords: ["डिब्बा", "खोखले"], line: 1 };
  assert.equal(mockHint("hi-IN", point, lines), "याद है? “मीरा ने देखा…” उसके बाद क्या हुआ था?");
  assert.equal(mockHint("hi-IN", { ...point, line: undefined }, lines), safeHint("hi-IN"));
  assert.equal(mockHint("hi-IN", { ...point, line: 0 }, [{ text: "“बेटा, यह पेड़ बहुत पुराना है,” दादाजी बोले।" }]), "याद है? “बेटा, यह…” उसके बाद क्या हुआ था?");
});

test("a hint that uses a key word is caught", () => {
  assert.equal(mockGivesAway("पेड़ के अंदर एक डिब्बा था, याद है?", ["डिब्बा"]), true);
  assert.equal(mockGivesAway("वो चीज़ कहाँ छिपी थी, याद है?", ["डिब्बा"]), false);
  assert.equal(mockGivesAway("anything", ["", " "]), false);
});
