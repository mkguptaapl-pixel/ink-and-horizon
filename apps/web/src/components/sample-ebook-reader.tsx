"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const READER_STORAGE_KEY = "orvania:sample-reader:v1";

const chapters = [
  {
    title: "The Letter Without a Name",
    paragraphs: [
      "The rain had stopped before the town remembered how to be quiet. In the old reading room, dust settled over the shelves like a second kind of snow.",
      "Mira found the envelope behind a loose panel. There was no stamp, no address, and no name on the front. Only a date, written in blue ink, from a year that had not yet arrived.",
      "She turned it over. The paper was warm.",
    ],
  },
  {
    title: "The Map Room",
    paragraphs: [
      "The map room was locked, as it had been for twenty years. Mira knew the caretaker kept the key beneath the brass clock, but the clock had stopped at a quarter past four.",
      "Inside, a city had been drawn across the largest table. Streets ended where the river should have begun. At its centre was a small square marked with the same date as the envelope.",
      "Someone had been here recently. A chair was still moving.",
    ],
  },
  {
    title: "A Door in the Rain",
    paragraphs: [
      "By morning, the square on the map had changed. A narrow line now crossed it, leading beyond the edge of the paper.",
      "Mira followed the line to the back courtyard. There, beneath the dripping awning, stood a door that had never belonged to the building.",
      "The envelope in her pocket unfolded by itself.",
    ],
  },
];

export default function SampleEbookReader() {
  const [chapterIndex, setChapterIndex] = useState(0);
  const [fontSize, setFontSize] = useState(18);
  const [bookmarkedChapters, setBookmarkedChapters] = useState<number[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const hydrationRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let restoredChapter = 0;
    let restoredFontSize = 18;
    let restoredBookmarks: number[] = [];
    try {
      const saved = window.localStorage.getItem(READER_STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          const data = parsed as { chapterIndex?: unknown; fontSize?: unknown; bookmarkedChapters?: unknown };
          if (typeof data.chapterIndex === "number" && Number.isInteger(data.chapterIndex)) {
            restoredChapter = Math.max(0, Math.min(chapters.length - 1, data.chapterIndex));
          }
          if (typeof data.fontSize === "number" && Number.isInteger(data.fontSize)) {
            restoredFontSize = Math.max(14, Math.min(28, data.fontSize));
          }
          if (Array.isArray(data.bookmarkedChapters)) {
            restoredBookmarks = data.bookmarkedChapters.filter(
              (value): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < chapters.length
            );
          }
        }
      }
    } catch {
      // Ignore unavailable or malformed browser storage; the reader remains usable.
    }
    const frame = window.requestAnimationFrame(() => {
      setChapterIndex(restoredChapter);
      setFontSize(restoredFontSize);
      setBookmarkedChapters(restoredBookmarks);
      setStorageReady(true);
      hydrationRef.current?.setAttribute("data-hydrated", "true");
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem(READER_STORAGE_KEY, JSON.stringify({ chapterIndex, fontSize, bookmarkedChapters }));
    } catch {
      // Storage may be disabled or full; reading remains available for this session.
    }
  }, [chapterIndex, fontSize, bookmarkedChapters, storageReady]);

  const chapter = chapters[chapterIndex];
  const bookmarked = bookmarkedChapters.includes(chapterIndex);

  function changeChapter(next: number) {
    setChapterIndex(Math.max(0, Math.min(chapters.length - 1, next)));
  }

  function toggleBookmark() {
    setBookmarkedChapters((current) => bookmarked
      ? current.filter((index) => index !== chapterIndex)
      : [...current, chapterIndex].sort((a, b) => a - b));
  }

  return (
    <main ref={hydrationRef} className="ebook-reader" data-hydrated="false">
      <header className="ebook-toolbar">
        <Link href="/reader" className="reader-back-link">← Your library</Link>
        <span className="reader-preview-label">SAMPLE EDITION · PREVIEW ONLY</span>
      </header>
      <section className="ebook-heading">
        <p className="eyebrow"><span /> ORVANIA READER · SAMPLE</p>
        <h1>The Quiet <em>Archive</em></h1>
        <p>A short original sample created to preview the reading experience.</p>
        <div className="ebook-progress" aria-label={`Reading progress: ${Math.round(((chapterIndex + 1) / chapters.length) * 100)} percent`}>
          <span style={{ width: `${((chapterIndex + 1) / chapters.length) * 100}%` }} />
        </div>
        <p className="ebook-progress-label">Chapter {chapterIndex + 1} of {chapters.length}</p>
      </section>

      <section className="ebook-layout">
        <aside className="ebook-contents" aria-label="Table of contents">
          <p className="eyebrow">CONTENTS</p>
          {chapters.map((item, index) => (
            <button key={item.title} className={index === chapterIndex ? "chapter-link active" : "chapter-link"} aria-current={index === chapterIndex ? "step" : undefined} onClick={() => changeChapter(index)}>
              <span>0{index + 1}</span>{item.title}
            </button>
          ))}
        </aside>

        <article className="ebook-page">
          <div className="ebook-controls" aria-label="Reading controls">
            <button type="button" aria-label="Decrease text size" onClick={() => setFontSize((size) => Math.max(14, size - 2))}>A−</button>
            <span>{fontSize}px</span>
            <button type="button" aria-label="Increase text size" onClick={() => setFontSize((size) => Math.min(28, size + 2))}>A+</button>
            <span className="control-spacer" />
            <button type="button" className="bookmark-control" aria-label={bookmarked ? "Remove bookmark" : "Bookmark this chapter"} aria-pressed={bookmarked} onClick={toggleBookmark}>
              {bookmarked ? "★ Bookmarked" : "☆ Bookmark"}
            </button>
          </div>
          <div className="ebook-body" data-testid="reader-content" style={{ fontSize: `${fontSize}px` }}>
            <p className="chapter-kicker">CHAPTER {chapterIndex + 1}</p>
            <h2>{chapter.title}</h2>
            {chapter.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <nav className="ebook-chapter-nav" aria-label="Chapter navigation">
            <button type="button" onClick={() => changeChapter(chapterIndex - 1)} disabled={chapterIndex === 0}>← Previous</button>
            <button type="button" onClick={() => changeChapter(chapterIndex + 1)} disabled={chapterIndex === chapters.length - 1}>Next chapter →</button>
          </nav>
        </article>
      </section>
      <p className="ebook-disclaimer">Preview only. This sample is not a purchased or licensed edition. Chapter progress and bookmarks are saved only in this browser on this device; they are not synced to an account. Clearing browser data may erase them. Sign-in, content licences and protected offline access are not connected.</p>
    </main>
  );
}
