import assert from "node:assert/strict";
import { test } from "node:test";
import { callVariables, clock, listenerTranscript } from "../src/lib/callAgent";
import { buildSample } from "../src/lib/samples";

test("the call agent gets the finished story and its key moments", () => {
  const story = buildSample("kn-IN", 0);
  const character = story.characters[0].name;
  const vars = callVariables(story, character);
  assert.equal(vars.character, character);
  assert.equal(vars.story_language, "Kannada");
  assert.ok(vars.story.includes(story.lines[0].text));
  assert.ok(vars.story.length <= 6000);
  assert.equal(vars.moments.split("\n").length, story.points.length);
  assert.equal(callVariables(story, "Narrator").character, "Sutradhar");
  assert.equal(
    listenerTranscript([
      { role: "bot", content: "ಹೇಳು" },
      { role: "user", content: " ಮರ " },
      { role: "user", content: "ಆಲದ" },
    ]),
    "ಮರ ಆಲದ",
  );
  assert.equal(clock(125.7), "2:05");
});
