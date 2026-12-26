"use client";

import Link from "next/link";
import { isFinished, recallDue } from "@/lib/story";
import type { Story } from "@/lib/types";
import { Lamp } from "./Stage";

interface Props {
  story: Story;
  onSkip: () => void;
}

export function Diyas({ total, lit }: { total: number; lit: Set<number> | number }) {
  return (
    <div className="diyas" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <Lamp key={i} lit={typeof lit === "number" ? i < lit : lit.has(i)} />
      ))}
    </div>
  );
}

export function RecallCard({ story, onSkip }: Props) {
  if (!story.lines.length) return null;
  const finished = isFinished(story);
  const done = story.recall.completedAt !== null;
  const due = recallDue(story);
  const total = story.points.length;
  const remembered = story.recall.remembered.length;

  return (
    <div className="card recall-card">
      <h2>Tomorrow&apos;s retelling</h2>
      {total > 0 && <Diyas total={total} lit={remembered} />}
      {done ? (
        <p>
          All {total} lamps are lit. You retold the whole story from memory. <Link href="/">Pick the next show</Link>
        </p>
      ) : !finished ? (
        <p className="muted">
          Watch to the end. Tomorrow a character will ask you to retell the story aloud, and each moment you remember lights a lamp.
        </p>
      ) : !total ? (
        <p className="muted">This story has no key moments to check yet.</p>
      ) : due ? (
        <div className="recall-due">
          <p>
            A character is waiting to hear the story from you.{remembered ? ` ${remembered} of ${total} lamps lit so far.` : ""}
          </p>
          <Link className="button primary" href={`/story/${story.id}/recall`}>
            Retell the story
          </Link>
        </div>
      ) : (
        <div className="recall-due">
          <p className="muted">The curtain has fallen. Come back tomorrow to retell it from memory.</p>
          <button type="button" onClick={onSkip}>
            Skip to tomorrow (demo)
          </button>
        </div>
      )}
    </div>
  );
}
