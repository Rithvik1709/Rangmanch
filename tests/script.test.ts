import assert from "node:assert/strict";
import { test } from "node:test";
import { normalise, splitLong } from "../src/lib/scriptShape";
import { castVoices, voicesFor } from "../src/lib/voices";

const blocks = [
  { id: "b1", text: "पहला अनुच्छेद।" },
  { id: "b2", text: "दूसरा अनुच्छेद।" },
  { id: "b3", text: "तीसरा अनुच्छेद।" },
];

test("normalise keeps valid lines, fills skipped blocks and sorts by reading order", () => {
  const script = normalise(
    {
      characters: [{ name: "राधा", gender: "female", age: "child", description: "A girl." }],
      lines: [
        { blockId: "b2", speaker: "राधा", text: "दूसरा अनुच्छेद।", emotion: "happy" },
        { blockId: "b1", speaker: "narrator", text: "पहला अनुच्छेद।", emotion: "bogus" },
        { blockId: "nope", speaker: "राधा", text: "ignored", emotion: "sad" },
        { blockId: "b2", speaker: "मोहन", text: "extra", emotion: "angry" },
      ],
      facts: [
        { speaker: "राधा", fact: "Radha spoke.", blockId: "b2" },
        { speaker: "Ghost", fact: "Should be dropped.", blockId: "b1" },
      ],
      storyPoints: [{ point: "Something happens.", keywords: ["अनुच्छेद", 4], blockId: "zzz" }],
    },
    blocks,
  );
  assert.deepEqual(
    script.lines.map((l) => [l.blockId, l.speaker, l.emotion]),
    [
      ["b1", "Narrator", "neutral"],
      ["b2", "राधा", "happy"],
      ["b2", "मोहन", "angry"],
      ["b3", "Narrator", "neutral"],
    ],
  );
  assert.deepEqual(
    script.characters.map((c) => c.name),
    ["राधा", "मोहन"],
  );
  assert.deepEqual(script.facts, [{ speaker: "राधा", fact: "Radha spoke.", blockId: "b2" }]);
  assert.deepEqual(script.points, [{ point: "Something happens.", keywords: ["अनुच्छेद"], blockId: "b3" }]);
});

test("normalise survives garbage", () => {
  const script = normalise("not an object", blocks);
  assert.equal(script.lines.length, 3);
  assert.ok(script.lines.every((l) => l.speaker === "Narrator"));
});

test("long lines are split under the speech limit", () => {
  const sentence = "यह एक लंबा वाक्य है। ".repeat(200);
  const parts = splitLong(sentence.trim());
  assert.ok(parts.length > 1);
  assert.ok(parts.every((p) => p.length <= 2000));
});

test("cast never reuses a voice while others are free", () => {
  const characters = ["a", "b", "c", "d"].map((name) => ({ name, gender: "male" as const, age: "adult" as const, description: "" }));
  const cast = castVoices("hi-IN", characters);
  assert.equal(new Set(Object.values(cast)).size, 5);
  assert.ok(Object.values(cast).every((v) => voicesFor("hi-IN").includes(v)));
});

test("a second man never gets a woman's voice when the men's voices run out", () => {
  const men = [1, 2, 3].map((n) => ({ name: `m${n}`, gender: "male" as const, age: "adult" as const, description: "" }));
  const ml = castVoices("ml-IN", men.slice(0, 2));
  assert.ok(["sreejith_ml_customer", "shubh_hi_customer"].includes(ml.m1));
  assert.ok(["sreejith_ml_customer", "shubh_hi_customer"].includes(ml.m2));
  assert.notEqual(ml.m1, ml.m2);
  const bn = castVoices("bn-IN", men);
  const female = ["roopa_bn_conversational", "suhani_hi_social"];
  assert.ok(men.every((m) => !female.includes(bn[m.name])));
});
