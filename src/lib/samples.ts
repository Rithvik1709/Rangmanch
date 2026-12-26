import { FIXTURES, fixtureScript } from "./fixtures";
import { appendPage, emptyStory } from "./story";
import type { Language, Story } from "./types";

export function sampleId(language: Language): string {
  return `sample-${language}`;
}

export function sampleTitle(language: Language): string {
  return FIXTURES[language].title;
}

export function buildSample(language: Language, now = Date.now()): Story {
  let story = emptyStory(sampleId(language), sampleTitle(language), language, now);
  FIXTURES[language].pages.forEach((page, p) => {
    const pageId = `pg${p + 1}`;
    const blockIds = page.blocks.map((_, i) => `${pageId}-b${i + 1}`);
    const step = 0.84 / page.blocks.length;
    story = appendPage(
      story,
      {
        id: pageId,
        photo: null,
        addedAt: now,
        blocks: page.blocks.map((text, i) => ({
          id: blockIds[i],
          text,
          tag: "paragraph",
          order: i + 1,
          bbox: [0.08, 0.08 + i * step, 0.92, 0.08 + (i + 1) * step - 0.01],
        })),
      },
      fixtureScript(language, p, blockIds),
    );
  });
  return story;
}
