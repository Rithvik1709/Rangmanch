"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Puppet } from "@/components/Puppet";
import { Diyas } from "@/components/RecallCard";
import { deleteStory, getStory, listStories, saveStory } from "@/lib/db";
import { FIXTURES } from "@/lib/fixtures";
import { colorMap } from "@/lib/palette";
import { buildSample, sampleId, sampleTitle } from "@/lib/samples";
import { emptyStory, isFinished, newStoryId, recallDue } from "@/lib/story";
import { importStory } from "@/lib/storyFile";
import { LANGUAGES, NATIVE_NAMES, htmlLang, isLanguage, type Character, type Language, type Story } from "@/lib/types";

interface Preloaded {
  id: string;
  title: string;
  language: Language;
  file: string;
  note?: string;
}

function status(story: Story): string {
  if (story.recall.completedAt) return "Remembered";
  if (recallDue(story)) return "Ready to retell";
  if (isFinished(story)) return "Curtain fallen";
  if (story.heard >= 0) return `${Math.round(((story.heard + 1) / story.lines.length) * 100)}% watched`;
  return story.pages.length ? "Not yet performed" : "Stage empty";
}

function Troupe({ characters, lang }: { characters: Character[]; lang: string }) {
  const colorFor = colorMap(characters);
  if (!characters.length) return <div className="mini-troupe is-empty" />;
  return (
    <div className="mini-troupe" lang={lang}>
      {characters.slice(0, 4).map((c, i, all) => (
        <Puppet key={c.name} color={colorFor(c.name)} gender={c.gender} age={c.age} flip={all.length > 1 && i >= all.length / 2} />
      ))}
    </div>
  );
}

export default function Library() {
  const router = useRouter();
  const [stories, setStories] = useState<Story[] | null>(null);
  const [preloaded, setPreloaded] = useState<Preloaded[]>([]);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<Language>("hi-IN");
  const [sampleLanguage, setSampleLanguage] = useState<Language>("hi-IN");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listStories()
      .then(setStories)
      .catch((e) => {
        setStories([]);
        setError(e instanceof Error ? e.message : "Saved stories are unavailable in this browser.");
      });
    fetch("/stories/index.json")
      .then((r) => (r.ok ? r.json() : []))
      .then((list: unknown) =>
        setPreloaded(
          Array.isArray(list)
            ? list.filter((p): p is Preloaded => !!p && typeof p.id === "string" && typeof p.file === "string" && isLanguage(p.language))
            : [],
        ),
      )
      .catch(() => undefined);
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    const story = emptyStory(newStoryId(), title.trim() || "Untitled story", language);
    await saveStory(story);
    router.push(`/story/${story.id}`);
  }

  async function openSample(lang: Language) {
    setBusy(true);
    try {
      const id = sampleId(lang);
      if (!(await getStory(id))) await saveStory(buildSample(lang));
      router.push(`/story/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open the sample.");
      setBusy(false);
    }
  }

  async function openPreloaded(entry: Preloaded) {
    setBusy(true);
    try {
      if (!(await getStory(entry.id))) {
        const res = await fetch(`/stories/${entry.file}`);
        if (!res.ok) throw new Error("That story file is missing.");
        await saveStory(await importStory(await res.json(), entry.id));
      }
      router.push(`/story/${entry.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open that story.");
      setBusy(false);
    }
  }

  async function onImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const story = await importStory(JSON.parse(await file.text()), newStoryId());
      await saveStory(story);
      router.push(`/story/${story.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not import that file.");
    }
  }

  async function remove(story: Story) {
    if (!window.confirm(`Delete “${story.title}”? This can't be undone.`)) return;
    await deleteStory(story.id);
    setStories((all) => all?.filter((s) => s.id !== story.id) ?? null);
  }

  const languages = Object.keys(LANGUAGES) as Language[];

  return (
    <main className="shell">
      <header className="marquee">
        <p className="eyebrow">A shadow-puppet theatre for your books</p>
        <h1>
          <span lang="hi">रंगमंच</span>
          <small>Rangmanch</small>
        </h1>
        <p className="marquee-line">
          Photograph a page of a story you grew up hearing but can&apos;t read. A troupe of puppets performs it, and you can stop the show to
          ask any character a question.
        </p>
      </header>

      <section className="library-grid">
        <div className="card">
          <h2>Tonight&apos;s shows</h2>
          <ul className="tickets">
            {preloaded.map((entry) => (
              <li key={entry.id}>
                <button type="button" className="ticket" onClick={() => void openPreloaded(entry)} disabled={busy}>
                  <span className="ticket-body">
                    <strong lang={htmlLang(entry.language)}>{entry.title}</strong>
                    <small>{entry.note ?? LANGUAGES[entry.language]}</small>
                  </span>
                  <span className="ticket-stub">Watch</span>
                </button>
              </li>
            ))}
            <li>
              <button type="button" className="ticket" onClick={() => void openSample(sampleLanguage)} disabled={busy}>
                <Troupe characters={FIXTURES[sampleLanguage].characters} lang={htmlLang(sampleLanguage)} />
                <span className="ticket-body">
                  <strong lang={htmlLang(sampleLanguage)}>{sampleTitle(sampleLanguage)}</strong>
                  <small>{LANGUAGES[sampleLanguage]} · sample · 2 pages</small>
                </span>
                <span className="ticket-stub">Watch</span>
              </button>
            </li>
          </ul>
          <div className="lang-chips" role="group" aria-label="Sample language">
            {languages.map((lang) => (
              <button
                key={lang}
                type="button"
                className="lang-chip"
                lang={htmlLang(lang)}
                aria-pressed={lang === sampleLanguage}
                title={LANGUAGES[lang]}
                onClick={() => setSampleLanguage(lang)}
              >
                {NATIVE_NAMES[lang]}
              </button>
            ))}
          </div>
          <label className="import">
            <input type="file" accept="application/json,.json" onChange={(e) => void onImport(e)} />
            Import a story file
          </label>
        </div>

        <form className="card new-story" onSubmit={(e) => void create(e)}>
          <h2>Stage a new story</h2>
          <label className="field">
            <span>Title</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Idgah" lang={htmlLang(language)} />
          </label>
          <label className="field">
            <span>Language</span>
            <select value={language} onChange={(e) => isLanguage(e.target.value) && setLanguage(e.target.value)}>
              {languages.map((code) => (
                <option key={code} value={code}>
                  {LANGUAGES[code]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="primary">
            Snap the first page
          </button>
        </form>
      </section>

      {error && (
        <p className="error on-dark" role="alert">
          {error}
        </p>
      )}

      <section>
        <h2 className="section-title">Your repertoire</h2>
        {stories === null ? (
          <p className="muted on-dark">Loading…</p>
        ) : stories.length === 0 ? (
          <p className="muted on-dark">No shows yet. Watch a sample or stage a new story.</p>
        ) : (
          <ul className="story-list">
            {stories.map((story) => (
              <li key={story.id} className={`card playbill${recallDue(story) ? " is-due" : ""}`}>
                <Link href={`/story/${story.id}`} className="playbill-link">
                  <Troupe characters={story.characters} lang={htmlLang(story.language)} />
                  <strong lang={htmlLang(story.language)}>{story.title}</strong>
                  <small>
                    {LANGUAGES[story.language]} · {story.pages.length} {story.pages.length === 1 ? "page" : "pages"} ·{" "}
                    {story.characters.length} {story.characters.length === 1 ? "character" : "characters"}
                  </small>
                  <span className="story-status">{status(story)}</span>
                  {story.points.length > 0 && <Diyas total={story.points.length} lit={story.recall.remembered.length} />}
                </Link>
                <div className="playbill-actions">
                  {recallDue(story) && (
                    <Link className="button primary small" href={`/story/${story.id}/recall`}>
                      Retell
                    </Link>
                  )}
                  <button type="button" className="link danger" onClick={() => void remove(story)} aria-label={`Delete ${story.title}`}>
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
