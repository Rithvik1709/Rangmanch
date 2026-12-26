import assert from "node:assert/strict";
import { test } from "node:test";
import { askable, gate, recentLines } from "../src/lib/gate";
import { buildSample } from "../src/lib/samples";
import { NARRATOR } from "../src/lib/types";

const story = buildSample("hi-IN", 0);
const source = { lines: story.lines, facts: story.facts, characters: story.characters };
const endOfPageOne = story.lines.findLastIndex((l) => l.page === 0);

test("nothing heard means nobody can be asked", () => {
  const context = gate(source, -1);
  assert.equal(context.lines.length, 0);
  assert.equal(context.facts.length, 0);
  assert.deepEqual(askable(context), []);
});

test("only lines and facts already heard pass the gate", () => {
  const context = gate(source, endOfPageOne);
  assert.equal(context.lines.length, endOfPageOne + 1);
  assert.ok(context.facts.every((f) => f.line <= endOfPageOne));
  const text = JSON.stringify(context);
  assert.ok(!text.includes("box"), "page two facts must not leak");
  assert.ok(!text.includes("डिब्बा"), "page two lines must not leak");
});

test("characters become askable only after they speak", () => {
  const firstMeera = story.lines.findIndex((l) => l.speaker === "मीरा");
  assert.deepEqual(askable(gate(source, firstMeera - 1)), [NARRATOR]);
  assert.deepEqual(askable(gate(source, firstMeera)), [NARRATOR, "मीरा"]);
});

test("heard index is clamped to the story", () => {
  assert.equal(gate(source, 10_000).heard, story.lines.length - 1);
  assert.equal(gate(source, -50).heard, -1);
});

test("recent lines keep the latest text within the limit", () => {
  const lines = [
    { speaker: "A", text: "one" },
    { speaker: "B", text: "two" },
    { speaker: "C", text: "three" },
  ];
  assert.equal(recentLines(lines, 1000), "A: one\nB: two\nC: three");
  assert.equal(recentLines(lines, 10), "C: three");
});
