import assert from "node:assert/strict";
import { test } from "node:test";
import { romanise, splitForLimit } from "../src/lib/romanise";
import { buildSample } from "../src/lib/samples";
import { withRoman } from "../src/lib/story";
import { activeToken, pairedTokens, tokenize } from "../src/lib/wordTiming";

test("free Roman letters read naturally in Hindi", () => {
  assert.equal(romanise("मीरा की आँखें चमक उठीं।", "hi-IN"), "meera ki aankhen chamak uthin.");
  assert.equal(romanise("बूढ़ा बरगद", "hi-IN"), "boodha bargad");
  assert.equal(romanise("करना समझ मित्र इकट्ठा", "hi-IN"), "karna samajh mitra ikattha");
  assert.equal(romanise("ज़िंदगी १२३", "hi-IN"), "zindgi 123");
});

test("free Roman letters keep every vowel in Kannada", () => {
  assert.equal(romanise("ಹಳೆಯ ಆಲದ ಮರ", "kn-IN"), "haleya aalada mara");
  assert.equal(romanise("ಸಂತೋಷ, ಪಾತ್ರ ೧!", "kn-IN"), "santosha, paatra 1!");
});

test("long lines are split under the transliteration limit", () => {
  const sentence = "यह एक लंबा वाक्य है जो बार बार दोहराया जाता है।";
  const text = Array.from({ length: 40 }, () => sentence).join(" ");
  const parts = splitForLimit(text, 900);
  assert.ok(parts.length > 1);
  assert.ok(parts.every((p) => p.length <= 900));
  assert.equal(parts.join(" "), text);
  assert.ok(splitForLimit("क".repeat(2000), 900).every((p) => p.length <= 900));
});

test("the lit word follows the voice through the line", () => {
  const tokens = tokenize("मीरा की आँखें चमक उठीं।");
  const words = tokens.flatMap((t, i) => (t.word ? [i] : []));
  assert.equal(activeToken(tokens, 0), -1);
  assert.equal(activeToken(tokens, 0.01), words[0]);
  assert.equal(activeToken(tokens, 0.999), words.at(-1));
  assert.equal(activeToken(tokens, 1.5), words.at(-1));
  let last = -1;
  for (let p = 0.02; p < 1; p += 0.02) {
    const now = activeToken(tokens, p);
    assert.ok(now >= last);
    last = now;
  }
  assert.equal(activeToken(tokenize("   "), 0.5), -1);
});

test("the Roman line lights the same word as the original when the words line up", () => {
  const native = tokenize("एक बूढ़ा बरगद खड़ा था।");
  const latin = tokenize("ek boodha bargad khada tha.");
  for (let p = 0.05; p < 1; p += 0.05) {
    const [n, l] = pairedTokens(native, latin, p);
    assert.equal(native.slice(0, n).filter((t) => t.word).length, latin.slice(0, l).filter((t) => t.word).length);
  }
  const [, uneven] = pairedTokens(native, tokenize("ek boodha bargad"), 0.99);
  assert.equal(uneven, 4);
  assert.deepEqual(pairedTokens(native, latin, 0), [-1, -1]);
});

test("live Roman lines are saved once on the story", () => {
  const story = buildSample("hi-IN", 0);
  const text = story.lines[0].text;
  const saved = withRoman(story, { [text]: "roman" });
  assert.equal(saved.romans?.[text], "roman");
  assert.equal(withRoman(saved, { [text]: "roman" }), saved);
  assert.equal(withRoman(saved, { other: "" }), saved);
});
