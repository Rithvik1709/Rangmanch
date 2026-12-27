"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { StoryWorkspace } from "@/components/StoryWorkspace";
import { useStory } from "@/hooks/useStory";

export default function StoryRoute() {
  const { id } = useParams<{ id: string }>();
  const { story, update, error } = useStory(id);

  if (error && !story) {
    return (
      <main className="shell">
        <p className="error">{error}</p>
        <Link href="/">← Library</Link>
      </main>
    );
  }
  if (story === undefined) {
    return (
      <main className="shell">
        <p className="muted">Loading…</p>
      </main>
    );
  }
  if (story === null) {
    return (
      <main className="shell">
        <h1>Story not found</h1>
        <p className="muted">Stories are saved in this browser only.</p>
        <Link href="/">← Library</Link>
      </main>
    );
  }
  return <StoryWorkspace story={story} update={update} saveError={error} />;
}
