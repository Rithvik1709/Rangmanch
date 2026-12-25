"use client";

import type { PageBlock } from "@/lib/types";

interface Props {
  photoUrl: string | null;
  blocks: PageBlock[];
  activeBlockId: string | null;
  lang: string;
  onBlockClick: (blockId: string) => void;
}

export function PageView({ photoUrl, blocks, activeBlockId, lang, onBlockClick }: Props) {
  if (!photoUrl) {
    return (
      <div className="paper" lang={lang}>
        {blocks.map((block) => (
          <button
            key={block.id}
            type="button"
            className={`paper-block${block.id === activeBlockId ? " is-active" : ""}`}
            onClick={() => onBlockClick(block.id)}
          >
            {block.text}
          </button>
        ))}
      </div>
    );
  }

  return (
    <figure className="photo">
      <img src={photoUrl} alt="Photographed book page" />
      {blocks.map((block) =>
        block.bbox ? (
          <button
            key={block.id}
            type="button"
            className={`photo-block${block.id === activeBlockId ? " is-active" : ""}`}
            style={{
              left: `${block.bbox[0] * 100}%`,
              top: `${block.bbox[1] * 100}%`,
              width: `${(block.bbox[2] - block.bbox[0]) * 100}%`,
              height: `${(block.bbox[3] - block.bbox[1]) * 100}%`,
            }}
            onClick={() => onBlockClick(block.id)}
            aria-label={`Play from: ${block.text.slice(0, 40)}`}
          />
        ) : null,
      )}
    </figure>
  );
}
