"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { RecallSession } from "@/components/RecallSession";
import { useStory } from "@/hooks/useStory";

export default function RecallRoute() {
  const { id } = useParams<{ id: string }>();
  const { story, update, error } = useStory(id);

  return (
    <main className="shell narrow">
      <nav className="crumbs">
        <Link href={`/story/${id}`}>← Back to the story</Link>
      </nav>
      {error && !story ? (
        <p className="error">{error}</p>
      ) : story === undefined ? (
        <p className="muted">Loading…</p>
      ) : story === null ? (
        <p className="muted">Story not found. Stories are saved in this browser only.</p>
      ) : (
        <RecallSession story={story} update={update} />
      )}
    </main>
  );
}
