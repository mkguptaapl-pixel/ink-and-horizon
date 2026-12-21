"use client";

import { useMemo, useState } from "react";

const ignoredWords = new Set([
  "a", "about", "after", "all", "also", "am", "an", "and", "are", "as", "at", "be", "because", "been", "before", "being", "but", "by", "can", "could", "did", "do", "does", "for", "from", "had", "has", "have", "he", "her", "hers", "him", "his", "how", "i", "if", "in", "into", "is", "it", "its", "just", "me", "more", "most", "my", "no", "not", "of", "on", "or", "our", "out", "she", "so", "some", "such", "than", "that", "the", "their", "them", "then", "there", "these", "they", "this", "those", "to", "too", "up", "us", "was", "we", "were", "what", "when", "where", "which", "who", "will", "with", "would", "you", "your",
]);

function analyzeManuscript(source: string) {
  const text = source.trim();
  const words = text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) ?? [];
  const paragraphs = text ? text.split(/\n\s*\n/u).map((item) => item.trim()).filter(Boolean) : [];
  const sentences = text ? text.split(/(?<=[.!?।])\s+/u).map((item) => item.trim()).filter(Boolean) : [];
  const sentenceLengths = sentences.map((sentence) => sentence.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu)?.length ?? 0);
  const longSentences = sentenceLengths.filter((count) => count > 30).length;
  const longParagraphs = paragraphs.filter((paragraph) => (paragraph.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu)?.length ?? 0) > 150).length;
  const chapterHeadings = text.split(/\n/u).filter((line) => /^\s*(?:chapter|अध्याय)\s+(?:\d+|[ivxlcdm]+|[a-z]+)\b.*$/iu.test(line)).length;
  const frequencies = new Map<string, number>();
  for (const word of words) {
    const normalized = word.toLocaleLowerCase();
    if (normalized.length > 2 && !ignoredWords.has(normalized)) frequencies.set(normalized, (frequencies.get(normalized) ?? 0) + 1);
  }
  const repeatedWords = [...frequencies.entries()]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  return {
    wordCount: words.length,
    paragraphCount: paragraphs.length,
    sentenceCount: sentences.length,
    averageSentenceLength: sentences.length ? Math.round(words.length / sentences.length) : 0,
    chapterHeadings,
    longSentences,
    longParagraphs,
    repeatedWords,
  };
}

export function LocalManuscriptDoctor() {
  const [manuscript, setManuscript] = useState("");
  const analysis = useMemo(() => analyzeManuscript(manuscript), [manuscript]);
  const hasText = manuscript.trim().length > 0;

  function exportSummary() {
    const { repeatedWords, ...aggregateAnalysis } = analysis;
    const report = {
      tool: "ORVANIA Local Manuscript Doctor",
      generatedAt: new Date().toISOString(),
      analysis: {
        ...aggregateAnalysis,
        repeatedWordCount: repeatedWords.length,
      },
      privacy: "Only aggregate diagnostic counts are exported. Manuscript text is not included.",
      limitations: [
        "This browser-only tool does not upload, store or transmit manuscript text.",
        "Repeated-word and length indicators are prompts for human review, not proof of errors.",
        "This is not grammar correction, plagiarism detection, editorial assessment or publication approval.",
      ],
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orvania-manuscript-analysis.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main id="main-content" className="author-workspace manuscript-doctor-page">
      <section className="author-workspace-heading">
        <p className="eyebrow"><span /> ORVANIA AUTHOR TOOLS</p>
        <h1>A clearer view of your <em>manuscript.</em></h1>
        <p>Run a few simple structural checks before your next revision. Paste text and review word counts, chapter headings, long passages and repeated vocabulary.</p>
        <p className="local-storage-notice" role="note">Private by design: analysis runs in this browser tab. Text is not uploaded, saved to an account or included in the downloadable summary. Clearing the page clears the text.</p>
      </section>

      <section className="manuscript-doctor-layout">
        <div className="manuscript-input-panel">
          <div className="cost-panel-heading"><p className="eyebrow">01 / YOUR TEXT</p><h2>Paste manuscript text</h2></div>
          <label className="sr-only" htmlFor="manuscript-input">Paste manuscript text</label>
          <textarea id="manuscript-input" value={manuscript} onChange={(event) => setManuscript(event.target.value)} placeholder={"Paste a chapter or a section of your manuscript here…"} spellCheck />
          <div className="manuscript-input-footer"><span>{analysis.wordCount.toLocaleString("en-IN")} words detected</span><button type="button" onClick={() => setManuscript("")} disabled={!hasText}>Clear text</button></div>
        </div>

        <aside className="manuscript-results-panel" aria-label="Manuscript analysis">
          <p className="eyebrow">02 / STRUCTURE SNAPSHOT</p>
          <h2>Your manuscript at a glance.</h2>
          {!hasText ? (
            <div className="manuscript-empty"><span>01</span><h3>Ready when you are</h3><p>Paste some text to see the analysis. Nothing leaves this page.</p></div>
          ) : (
            <>
              <div className="manuscript-stat-grid">
                <div><span>Word count</span><strong data-testid="manuscript-word-count">{analysis.wordCount.toLocaleString("en-IN")}</strong></div>
                <div><span>Paragraphs</span><strong>{analysis.paragraphCount.toLocaleString("en-IN")}</strong></div>
                <div><span>Sentences</span><strong>{analysis.sentenceCount.toLocaleString("en-IN")}</strong></div>
                <div><span>Avg. words / sentence</span><strong>{analysis.averageSentenceLength}</strong></div>
                <div><span>Chapter headings</span><strong data-testid="chapter-heading-count">{analysis.chapterHeadings}</strong></div>
              </div>
              <section className="manuscript-finding">
                <h3>Repeated vocabulary</h3>
                {analysis.repeatedWords.length ? (
                  <ul>{analysis.repeatedWords.map(({ word, count }) => <li key={word}><span>{word} · {count} occurrences</span></li>)}</ul>
                ) : <p>No repeated content words detected in this sample.</p>}
              </section>
              <section className="manuscript-finding">
                <h3>Length signals</h3>
                <ul>
                  <li><span>Long sentences</span><strong>{analysis.longSentences}</strong></li>
                  <li><span>Long paragraphs</span><strong>{analysis.longParagraphs}</strong></li>
                </ul>
                <p>Long means more than 30 words in a sentence or 150 words in a paragraph. These are review prompts, not strict writing rules.</p>
              </section>
              <button className="button button-dark manuscript-export-button" type="button" onClick={exportSummary}>Export analysis summary</button>
            </>
          )}
        </aside>
      </section>
      <p className="readiness-disclaimer">This is a lightweight structural aid. It does not understand plot, voice, tone, context, grammar quality, factual accuracy or originality. Always review suggestions yourself; long sentences and repeated words may be intentional.</p>
    </main>
  );
}
