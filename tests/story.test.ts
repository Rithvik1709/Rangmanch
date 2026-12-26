import assert from "node:assert/strict";
import { test } from "node:test";
import { FIXTURES } from "../src/lib/fixtures";
import { buildSample } from "../src/lib/samples";
import {
  appendPage,
  emptyStory,
  isFinished,
  leadCharacter,
  markHeard,
  missedPoints,
  recallDue,
  recordAttempt,
  skipToTomorrow,
} from "../src/lib/story";
import { NARRATOR } from "../src/lib/types";

const NOW = new Date("2026-12-26T10:00:00").getTime();

test("sample story merges both pages into one store", () => {
  const story = buildSample("hi-IN", NOW);
  const fixture = FIXTURES["hi-IN"];
  assert.equal(story.pages.length, 2);
  assert.equal(story.lines.length, fixture.pages[0].lines.length + fixture.pages[1].lines.length);
  assert.deepEqual(
    story.characters.map((c) => c.name),
    ["मीरा", "दादाजी"],
  );
  assert.equal(story.points.length, 5);
  assert.deepEqual(
    story.points.map((p) => p.id),
    ["pt1", "pt2", "pt3", "pt4", "pt5"],
  );
});

test("facts unlock at the last line of their paragraph", () => {
  const story = buildSample("hi-IN", NOW);
  for (const fact of story.facts) {
    const line = story.lines[fact.line];
    assert.ok(line, "fact points at a real line");
    const next = story.lines[fact.line + 1];
    assert.ok(!next || next.blockId !== line.blockId, "fact is tied to the end of its block");
  }
});

test("every speaker has a distinct voice and children get kids' voices", () => {
  const story = buildSample("hi-IN", NOW);
  const voices = Object.values(story.cast);
  assert.equal(new Set(voices).size, voices.length);
  assert.match(story.cast["मीरा"], /_kids$/);
  assert.ok(story.cast[NARRATOR]);
});

test("adding a page keeps existing voices", () => {
  const sample = buildSample("kn-IN", NOW);
  const custom = { ...sample, cast: { ...sample.cast, "ಮೀರಾ": "sahana_kn_customer" } };
  const next = appendPage(
    custom,
    { id: "pg9", blocks: [], photo: null, addedAt: NOW },
    {
      characters: [{ name: "ರಾಜು", gender: "male", age: "adult", description: "" }],
      lines: [{ blockId: "pg9-b1", speaker: "ರಾಜು", text: "ನಮಸ್ಕಾರ", emotion: "neutral" }],
      facts: [],
      points: [],
    },
  );
  assert.equal(next.cast["ಮೀರಾ"], "sahana_kn_customer");
  assert.ok(next.cast["ರಾಜು"]);
  assert.notEqual(next.cast["ರಾಜು"], next.cast[NARRATOR]);
  assert.equal(next.finishedAt, null);
});

test("finishing unlocks recall the next day, and skip moves it forward", () => {
  let story = buildSample("hi-IN", NOW);
  for (let i = 0; i < story.lines.length; i++) story = markHeard(story, i, NOW);
  assert.ok(isFinished(story));
  assert.equal(story.finishedAt, NOW);
  assert.equal(recallDue(story, NOW + 60_000), false);
  assert.equal(recallDue(story, NOW + 24 * 60 * 60 * 1000), true);
  assert.equal(recallDue(skipToTomorrow(story), NOW + 60_000), true);
});

test("hearing out of order never moves progress backwards", () => {
  let story = buildSample("hi-IN", NOW);
  story = markHeard(story, 5, NOW);
  assert.equal(markHeard(story, 2, NOW).heard, 5);
});

test("recall attempts accumulate until every point is remembered", () => {
  let story = buildSample("hi-IN", NOW);
  story = recordAttempt(story, "first try", ["pt1", "pt3"], NOW);
  assert.deepEqual(
    missedPoints(story).map((p) => p.id),
    ["pt2", "pt4", "pt5"],
  );
  assert.equal(story.recall.completedAt, null);
  story = recordAttempt(story, "second try", ["pt2", "pt4", "pt5"], NOW + 1);
  assert.equal(missedPoints(story).length, 0);
  assert.equal(story.recall.completedAt, NOW + 1);
  assert.equal(story.recall.attempts.length, 2);
});

test("the character with the most lines leads the recall", () => {
  assert.equal(leadCharacter(buildSample("hi-IN", NOW)), "मीरा");
  assert.equal(leadCharacter(emptyStory("x", "x", "hi-IN", NOW)), null);
});
