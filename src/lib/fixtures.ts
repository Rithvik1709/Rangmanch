import { RETELLINGS, type Retelling } from "./retellings";
import { NARRATOR, type Character, type Emotion, type Language, type PageScript } from "./types";

interface FixturePage {
  blocks: string[];
  lines: { block: number; speaker: string; text: string; emotion: Emotion }[];
  facts: { block: number; speaker: string; fact: string }[];
  points: { block: number; point: string; keywords: string[] }[];
}

interface FixtureStory {
  title: string;
  characters: Character[];
  pages: FixturePage[];
}

const N = NARRATOR;

const ORIGINALS: Record<"hi-IN" | "kn-IN", FixtureStory> = {
  "hi-IN": {
    title: "बूढ़ा बरगद",
    characters: [
      { name: "मीरा", gender: "female", age: "child", description: "A curious little girl." },
      { name: "दादाजी", gender: "male", age: "elder", description: "Meera's gentle grandfather." },
    ],
    pages: [
      {
        blocks: [
          "बूढ़ा बरगद",
          "गाँव के किनारे एक बूढ़ा बरगद खड़ा था। हर शाम बच्चे उसकी छाँव में खेलने आते थे।",
          "एक दिन छोटी मीरा ने पूछा, “दादाजी, यह पेड़ कितना पुराना है?”",
          "दादाजी मुस्कुराए और बोले, “बेटा, यह पेड़ तुम्हारे परदादा के बचपन में भी यहीं था।”",
          "मीरा की आँखें चमक उठीं। “तो क्या यह हमारी सारी कहानियाँ जानता है?” उसने धीरे से पूछा।",
          "हवा चली, पत्ते सरसराए, और दादाजी हँस पड़े।",
        ],
        lines: [
          { block: 0, speaker: N, text: "बूढ़ा बरगद", emotion: "neutral" },
          { block: 1, speaker: N, text: "गाँव के किनारे एक बूढ़ा बरगद खड़ा था। हर शाम बच्चे उसकी छाँव में खेलने आते थे।", emotion: "neutral" },
          { block: 2, speaker: N, text: "एक दिन छोटी मीरा ने पूछा,", emotion: "neutral" },
          { block: 2, speaker: "मीरा", text: "“दादाजी, यह पेड़ कितना पुराना है?”", emotion: "surprised" },
          { block: 3, speaker: N, text: "दादाजी मुस्कुराए और बोले,", emotion: "neutral" },
          { block: 3, speaker: "दादाजी", text: "“बेटा, यह पेड़ तुम्हारे परदादा के बचपन में भी यहीं था।”", emotion: "tender" },
          { block: 4, speaker: N, text: "मीरा की आँखें चमक उठीं।", emotion: "happy" },
          { block: 4, speaker: "मीरा", text: "“तो क्या यह हमारी सारी कहानियाँ जानता है?”", emotion: "excited" },
          { block: 4, speaker: N, text: "उसने धीरे से पूछा।", emotion: "neutral" },
          { block: 5, speaker: N, text: "हवा चली, पत्ते सरसराए, और दादाजी हँस पड़े।", emotion: "happy" },
        ],
        facts: [
          { block: 2, speaker: "मीरा", fact: "Meera asked her grandfather how old the banyan tree is." },
          { block: 3, speaker: "दादाजी", fact: "The tree was already standing when Meera's great-grandfather was a child." },
          { block: 4, speaker: "मीरा", fact: "Meera wondered whether the tree knows all of the family's stories." },
        ],
        points: [
          { block: 1, point: "An old banyan tree stands at the edge of the village, where children play every evening.", keywords: ["बरगद", "गाँव", "बच्च"] },
          { block: 3, point: "Grandfather says the tree was there even in great-grandfather's childhood.", keywords: ["परदादा", "बचपन", "पुराना"] },
        ],
      },
      {
        blocks: [
          "उस रात ज़ोर की आँधी आई। सारा गाँव डर के मारे बरगद के नीचे इकट्ठा हो गया।",
          "मीरा ने पेड़ के खोखले तने में एक पुराना लकड़ी का डिब्बा देखा। “दादाजी, देखिए! यहाँ कुछ छिपा है!”",
          "डिब्बे में परदादा की लिखी एक चिट्ठी थी। दादाजी ने काँपती आवाज़ में पढ़ा, “जो इस पेड़ की छाँव में बैठे, वह कभी अकेला नहीं होगा।”",
          "सुबह तक आँधी थम गई। मीरा ने चिट्ठी को सँभालकर वापस डिब्बे में रख दिया।",
        ],
        lines: [
          { block: 0, speaker: N, text: "उस रात ज़ोर की आँधी आई। सारा गाँव डर के मारे बरगद के नीचे इकट्ठा हो गया।", emotion: "fearful" },
          { block: 1, speaker: N, text: "मीरा ने पेड़ के खोखले तने में एक पुराना लकड़ी का डिब्बा देखा।", emotion: "surprised" },
          { block: 1, speaker: "मीरा", text: "“दादाजी, देखिए! यहाँ कुछ छिपा है!”", emotion: "excited" },
          { block: 2, speaker: N, text: "डिब्बे में परदादा की लिखी एक चिट्ठी थी। दादाजी ने काँपती आवाज़ में पढ़ा,", emotion: "tender" },
          { block: 2, speaker: "दादाजी", text: "“जो इस पेड़ की छाँव में बैठे, वह कभी अकेला नहीं होगा।”", emotion: "tender" },
          { block: 3, speaker: N, text: "सुबह तक आँधी थम गई। मीरा ने चिट्ठी को सँभालकर वापस डिब्बे में रख दिया।", emotion: "happy" },
        ],
        facts: [
          { block: 0, speaker: "मीरा", fact: "A storm came that night and the whole village gathered under the banyan tree." },
          { block: 0, speaker: "दादाजी", fact: "A storm came that night and the whole village gathered under the banyan tree." },
          { block: 1, speaker: "मीरा", fact: "Meera found an old wooden box hidden in the tree's hollow trunk." },
          { block: 2, speaker: "दादाजी", fact: "The box held great-grandfather's letter: whoever sits in the tree's shade will never be alone." },
          { block: 3, speaker: "मीरा", fact: "Meera put the letter back in the box carefully." },
        ],
        points: [
          { block: 0, point: "A storm comes at night and the whole village shelters under the tree.", keywords: ["आँधी", "गाँव", "इकट्ठा"] },
          { block: 1, point: "Meera finds an old wooden box hidden in the hollow trunk.", keywords: ["डिब्बा", "खोखले", "छिपा"] },
          { block: 2, point: "Inside is great-grandfather's letter: whoever sits in the tree's shade will never be alone.", keywords: ["चिट्ठी", "अकेला", "परदादा"] },
        ],
      },
    ],
  },
  "kn-IN": {
    title: "ಹಳೆಯ ಆಲದ ಮರ",
    characters: [
      { name: "ಮೀರಾ", gender: "female", age: "child", description: "A curious little girl." },
      { name: "ತಾತ", gender: "male", age: "elder", description: "Meera's gentle grandfather." },
    ],
    pages: [
      {
        blocks: [
          "ಹಳೆಯ ಆಲದ ಮರ",
          "ಊರಿನ ಅಂಚಿನಲ್ಲಿ ಒಂದು ಹಳೆಯ ಆಲದ ಮರ ಇತ್ತು. ಪ್ರತಿದಿನ ಸಂಜೆ ಮಕ್ಕಳು ಅದರ ನೆರಳಿನಲ್ಲಿ ಆಡುತ್ತಿದ್ದರು.",
          "ಒಂದು ದಿನ ಪುಟ್ಟ ಮೀರಾ ಕೇಳಿದಳು, “ತಾತ, ಈ ಮರ ಎಷ್ಟು ಹಳೆಯದು?”",
          "ತಾತ ನಗುತ್ತಾ ಹೇಳಿದರು, “ಮಗು, ನಿನ್ನ ಮುತ್ತಜ್ಜನ ಬಾಲ್ಯದಲ್ಲೂ ಈ ಮರ ಇಲ್ಲೇ ಇತ್ತು.”",
          "ಮೀರಾಳ ಕಣ್ಣುಗಳು ಹೊಳೆದವು. “ಹಾಗಾದರೆ ಇದಕ್ಕೆ ನಮ್ಮ ಎಲ್ಲಾ ಕಥೆಗಳು ಗೊತ್ತಾ?” ಎಂದು ಮೆಲ್ಲಗೆ ಕೇಳಿದಳು.",
          "ಗಾಳಿ ಬೀಸಿತು, ಎಲೆಗಳು ಸರಸರ ಎಂದವು, ತಾತ ಜೋರಾಗಿ ನಕ್ಕರು.",
        ],
        lines: [
          { block: 0, speaker: N, text: "ಹಳೆಯ ಆಲದ ಮರ", emotion: "neutral" },
          { block: 1, speaker: N, text: "ಊರಿನ ಅಂಚಿನಲ್ಲಿ ಒಂದು ಹಳೆಯ ಆಲದ ಮರ ಇತ್ತು. ಪ್ರತಿದಿನ ಸಂಜೆ ಮಕ್ಕಳು ಅದರ ನೆರಳಿನಲ್ಲಿ ಆಡುತ್ತಿದ್ದರು.", emotion: "neutral" },
          { block: 2, speaker: N, text: "ಒಂದು ದಿನ ಪುಟ್ಟ ಮೀರಾ ಕೇಳಿದಳು,", emotion: "neutral" },
          { block: 2, speaker: "ಮೀರಾ", text: "“ತಾತ, ಈ ಮರ ಎಷ್ಟು ಹಳೆಯದು?”", emotion: "surprised" },
          { block: 3, speaker: N, text: "ತಾತ ನಗುತ್ತಾ ಹೇಳಿದರು,", emotion: "neutral" },
          { block: 3, speaker: "ತಾತ", text: "“ಮಗು, ನಿನ್ನ ಮುತ್ತಜ್ಜನ ಬಾಲ್ಯದಲ್ಲೂ ಈ ಮರ ಇಲ್ಲೇ ಇತ್ತು.”", emotion: "tender" },
          { block: 4, speaker: N, text: "ಮೀರಾಳ ಕಣ್ಣುಗಳು ಹೊಳೆದವು.", emotion: "happy" },
          { block: 4, speaker: "ಮೀರಾ", text: "“ಹಾಗಾದರೆ ಇದಕ್ಕೆ ನಮ್ಮ ಎಲ್ಲಾ ಕಥೆಗಳು ಗೊತ್ತಾ?”", emotion: "excited" },
          { block: 4, speaker: N, text: "ಎಂದು ಮೆಲ್ಲಗೆ ಕೇಳಿದಳು.", emotion: "neutral" },
          { block: 5, speaker: N, text: "ಗಾಳಿ ಬೀಸಿತು, ಎಲೆಗಳು ಸರಸರ ಎಂದವು, ತಾತ ಜೋರಾಗಿ ನಕ್ಕರು.", emotion: "happy" },
        ],
        facts: [
          { block: 2, speaker: "ಮೀರಾ", fact: "Meera asked her grandfather how old the banyan tree is." },
          { block: 3, speaker: "ತಾತ", fact: "The tree was already standing when Meera's great-grandfather was a child." },
          { block: 4, speaker: "ಮೀರಾ", fact: "Meera wondered whether the tree knows all of the family's stories." },
        ],
        points: [
          { block: 1, point: "An old banyan tree stands at the edge of the village, where children play every evening.", keywords: ["ಆಲದ", "ಊರ", "ಮಕ್ಕಳ"] },
          { block: 3, point: "Grandfather says the tree was there even in great-grandfather's childhood.", keywords: ["ಮುತ್ತಜ್ಜ", "ಬಾಲ್ಯ", "ಹಳೆಯ"] },
        ],
      },
      {
        blocks: [
          "ಆ ರಾತ್ರಿ ಜೋರಾಗಿ ಬಿರುಗಾಳಿ ಬೀಸಿತು. ಇಡೀ ಊರು ಹೆದರಿ ಆಲದ ಮರದ ಕೆಳಗೆ ಸೇರಿತು.",
          "ಮೀರಾ ಮರದ ಪೊಟರೆಯಲ್ಲಿ ಒಂದು ಹಳೆಯ ಮರದ ಪೆಟ್ಟಿಗೆಯನ್ನು ಕಂಡಳು. “ತಾತ, ನೋಡಿ! ಇಲ್ಲಿ ಏನೋ ಅಡಗಿದೆ!”",
          "ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಮುತ್ತಜ್ಜ ಬರೆದ ಒಂದು ಪತ್ರ ಇತ್ತು. ತಾತ ನಡುಗುವ ಧ್ವನಿಯಲ್ಲಿ ಓದಿದರು, “ಈ ಮರದ ನೆರಳಿನಲ್ಲಿ ಕುಳಿತವರು ಎಂದಿಗೂ ಒಂಟಿಯಾಗಿರುವುದಿಲ್ಲ.”",
          "ಬೆಳಗಾಗುವಷ್ಟರಲ್ಲಿ ಬಿರುಗಾಳಿ ನಿಂತಿತು. ಮೀರಾ ಪತ್ರವನ್ನು ಜೋಪಾನವಾಗಿ ಮತ್ತೆ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಇಟ್ಟಳು.",
        ],
        lines: [
          { block: 0, speaker: N, text: "ಆ ರಾತ್ರಿ ಜೋರಾಗಿ ಬಿರುಗಾಳಿ ಬೀಸಿತು. ಇಡೀ ಊರು ಹೆದರಿ ಆಲದ ಮರದ ಕೆಳಗೆ ಸೇರಿತು.", emotion: "fearful" },
          { block: 1, speaker: N, text: "ಮೀರಾ ಮರದ ಪೊಟರೆಯಲ್ಲಿ ಒಂದು ಹಳೆಯ ಮರದ ಪೆಟ್ಟಿಗೆಯನ್ನು ಕಂಡಳು.", emotion: "surprised" },
          { block: 1, speaker: "ಮೀರಾ", text: "“ತಾತ, ನೋಡಿ! ಇಲ್ಲಿ ಏನೋ ಅಡಗಿದೆ!”", emotion: "excited" },
          { block: 2, speaker: N, text: "ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಮುತ್ತಜ್ಜ ಬರೆದ ಒಂದು ಪತ್ರ ಇತ್ತು. ತಾತ ನಡುಗುವ ಧ್ವನಿಯಲ್ಲಿ ಓದಿದರು,", emotion: "tender" },
          { block: 2, speaker: "ತಾತ", text: "“ಈ ಮರದ ನೆರಳಿನಲ್ಲಿ ಕುಳಿತವರು ಎಂದಿಗೂ ಒಂಟಿಯಾಗಿರುವುದಿಲ್ಲ.”", emotion: "tender" },
          { block: 3, speaker: N, text: "ಬೆಳಗಾಗುವಷ್ಟರಲ್ಲಿ ಬಿರುಗಾಳಿ ನಿಂತಿತು. ಮೀರಾ ಪತ್ರವನ್ನು ಜೋಪಾನವಾಗಿ ಮತ್ತೆ ಪೆಟ್ಟಿಗೆಯಲ್ಲಿ ಇಟ್ಟಳು.", emotion: "happy" },
        ],
        facts: [
          { block: 0, speaker: "ಮೀರಾ", fact: "A storm came that night and the whole village gathered under the banyan tree." },
          { block: 0, speaker: "ತಾತ", fact: "A storm came that night and the whole village gathered under the banyan tree." },
          { block: 1, speaker: "ಮೀರಾ", fact: "Meera found an old wooden box hidden in the tree's hollow trunk." },
          { block: 2, speaker: "ತಾತ", fact: "The box held great-grandfather's letter: whoever sits in the tree's shade will never be alone." },
          { block: 3, speaker: "ಮೀರಾ", fact: "Meera put the letter back in the box carefully." },
        ],
        points: [
          { block: 0, point: "A storm comes at night and the whole village shelters under the tree.", keywords: ["ಬಿರುಗಾಳಿ", "ಊರ", "ಸೇರಿ"] },
          { block: 1, point: "Meera finds an old wooden box hidden in the hollow trunk.", keywords: ["ಪೆಟ್ಟಿಗೆ", "ಪೊಟರೆ", "ಅಡಗ"] },
          { block: 2, point: "Inside is great-grandfather's letter: whoever sits in the tree's shade will never be alone.", keywords: ["ಪತ್ರ", "ಒಂಟಿ", "ಮುತ್ತಜ್ಜ"] },
        ],
      },
    ],
  },
};

function retell(base: FixtureStory, version: Retelling): FixtureStory {
  const names = new Map(base.characters.map((c, i) => [c.name, version.names[i]]));
  const rename = (speaker: string) => names.get(speaker) ?? speaker;
  return {
    title: version.title,
    characters: base.characters.map((c) => ({ ...c, name: rename(c.name) })),
    pages: base.pages.map((page, p) => {
      const { lines: texts, keywords } = version.pages[p];
      const lines = page.lines.map((line, i) => ({ ...line, speaker: rename(line.speaker), text: texts[i] }));
      return {
        blocks: page.blocks.map((_, b) =>
          lines
            .filter((l) => l.block === b)
            .map((l) => l.text)
            .join(" "),
        ),
        lines,
        facts: page.facts.map((f) => ({ ...f, speaker: rename(f.speaker) })),
        points: page.points.map((point, i) => ({ ...point, keywords: keywords[i] })),
      };
    }),
  };
}

export const FIXTURES: Record<Language, FixtureStory> = {
  ...ORIGINALS,
  ...(Object.fromEntries(
    Object.entries(RETELLINGS).map(([language, version]) => [language, retell(ORIGINALS["hi-IN"], version)]),
  ) as Record<keyof typeof RETELLINGS, FixtureStory>),
};

export function fixturePageCount(language: Language): number {
  return FIXTURES[language].pages.length;
}

export function fixtureBlocks(language: Language, pageIndex: number): string[] {
  const pages = FIXTURES[language].pages;
  return pages[((pageIndex % pages.length) + pages.length) % pages.length].blocks;
}

export function findFixturePage(language: Language, texts: string[]): number {
  return FIXTURES[language].pages.findIndex(
    (p) => p.blocks.length === texts.length && p.blocks.every((b, i) => b === texts[i]),
  );
}

export function fixtureScript(language: Language, pageIndex: number, blockIds: string[]): PageScript {
  const story = FIXTURES[language];
  const page = story.pages[pageIndex];
  const speakers = new Set(page.lines.map((l) => l.speaker));
  return {
    characters: story.characters.filter((c) => speakers.has(c.name)),
    lines: page.lines.map((l) => ({ blockId: blockIds[l.block], speaker: l.speaker, text: l.text, emotion: l.emotion })),
    facts: page.facts.map((f) => ({ blockId: blockIds[f.block], speaker: f.speaker, fact: f.fact })),
    points: page.points.map((p) => ({ blockId: blockIds[p.block], point: p.point, keywords: p.keywords })),
  };
}

export function sampleText(language: Language, pageIndex = 0): string {
  return fixtureBlocks(language, pageIndex).join("\n\n");
}
