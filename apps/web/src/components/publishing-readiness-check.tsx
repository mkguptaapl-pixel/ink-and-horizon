"use client";

import { useMemo, useState } from "react";

const sections = [
  {
    id: "manuscript",
    title: "Manuscript",
    description: "The content is complete, consistent and ready for editorial review.",
    items: [
      "The manuscript has a clear beginning, middle and ending.",
      "All chapters are complete and arranged in the intended order.",
      "Names, dates, places and key facts are consistent throughout.",
      "The final manuscript has been proofread for obvious errors.",
    ],
  },
  {
    id: "metadata",
    title: "Book information",
    description: "Readers and retailers can understand exactly what the book is.",
    items: [
      "The final title and subtitle are confirmed.",
      "The author name and contributor credits are confirmed.",
      "The description, genre, language and keywords are prepared.",
      "The target audience and age suitability are defined.",
    ],
  },
  {
    id: "editorial",
    title: "Editorial quality",
    description: "The book has had the right level of review for its audience.",
    items: [
      "A developmental or structural review has been considered.",
      "Line editing or copy editing has been completed where needed.",
      "A final proofread has been completed after editing.",
      "Any factual, technical or specialist claims have been checked.",
    ],
  },
  {
    id: "production",
    title: "Design and production",
    description: "The cover and interior files match the intended editions.",
    items: [
      "The cover design is final and suitable for the chosen formats.",
      "The interior layout has been checked on screen and in proof pages.",
      "Images, fonts and other assets are cleared for the intended use.",
      "The final files have been checked against the printer or platform specifications.",
    ],
  },
  {
    id: "rights",
    title: "Rights and release",
    description: "Permissions, edition details and release decisions are documented.",
    items: [
      "The author or publisher has authority to publish this work.",
      "Permissions for quoted text, images and third-party material are documented.",
      "ISBN, imprint and copyright-page details are confirmed where required.",
      "Pricing, territories, release date and distribution choices are approved.",
    ],
  },
] as const;

type SectionId = (typeof sections)[number]["id"];

export function PublishingReadinessCheck() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [bookTitle, setBookTitle] = useState("");
  const [authorName, setAuthorName] = useState("");

  const totalItems = sections.reduce((sum, section) => sum + section.items.length, 0);
  const completed = Object.values(checked).filter(Boolean).length;
  const score = Math.round((completed / totalItems) * 100);
  const categoryScores = useMemo(
    () => sections.map((section) => ({
      ...section,
      completed: section.items.filter((_, index) => checked[`${section.id}-${index}`]).length,
    })),
    [checked],
  );

  const rating = score >= 90
    ? "Ready for final checks"
    : score >= 70
      ? "Nearly ready"
      : score >= 40
        ? "Work in progress"
        : "Early preparation";

  function toggleItem(sectionId: SectionId, index: number) {
    const key = `${sectionId}-${index}`;
    setChecked((current) => ({ ...current, [key]: !current[key] }));
  }

  function exportReport() {
    const report = {
      tool: "ORVANIA Publishing Readiness Check",
      generatedAt: new Date().toISOString(),
      bookTitle: bookTitle.trim(),
      authorName: authorName.trim(),
      score,
      completedItems: completed,
      totalItems,
      rating,
      sections: categoryScores.map((section) => ({
        section: section.title,
        completed: section.completed,
        total: section.items.length,
        checks: section.items.map((label, index) => ({
          label,
          complete: Boolean(checked[`${section.id}-${index}`]),
        })),
      })),
      disclaimer: "This self-assessment is a planning aid, not a professional editorial, legal, accessibility or platform compliance certification.",
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orvania-publishing-readiness-report.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function reset() {
    setChecked({});
    setBookTitle("");
    setAuthorName("");
  }

  return (
    <main id="main-content" className="author-workspace readiness-page">
      <section className="author-workspace-heading">
        <p className="eyebrow"><span /> ORVANIA AUTHOR TOOLS</p>
        <h1>Publishing <em>readiness.</em></h1>
        <p>A practical checklist to see what is complete before you send a book for production or release.</p>
        <p className="local-storage-notice" role="note">This tool runs locally in your browser. Your answers are not uploaded, saved to an account or submitted to ORVANIA.</p>
      </section>

      <section className="readiness-overview" aria-label="Readiness score">
        <div className="readiness-score">
          <span className="eyebrow">YOUR READINESS SCORE</span>
          <strong data-testid="readiness-score">{score}<small>/100</small></strong>
          <span className="readiness-rating" data-testid="readiness-rating">{rating}</span>
          <div className="readiness-progress" role="progressbar" aria-label="Publishing readiness" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}>
            <span style={{ width: `${score}%` }} />
          </div>
          <p>{completed} of {totalItems} checks marked complete</p>
        </div>
        <div className="readiness-details">
          <label htmlFor="readiness-title">Book title <span>(optional)</span></label>
          <input id="readiness-title" value={bookTitle} maxLength={180} onChange={(event) => setBookTitle(event.target.value)} placeholder="Enter your working title" />
          <label htmlFor="readiness-author">Author name <span>(optional)</span></label>
          <input id="readiness-author" value={authorName} maxLength={120} onChange={(event) => setAuthorName(event.target.value)} placeholder="Enter author or pen name" />
          <p>The score is an indicator of checklist completion only. It does not certify quality or guarantee acceptance by a publisher, printer or retailer.</p>
          <div className="readiness-actions">
            <button className="button button-dark" type="button" onClick={exportReport}>Export report (JSON)</button>
            <button className="readiness-reset" type="button" onClick={reset}>Reset checklist</button>
          </div>
        </div>
      </section>

      <section className="readiness-sections" aria-label="Publishing readiness checklist">
        {categoryScores.map((section, sectionIndex) => (
          <article className="readiness-section" key={section.id}>
            <div className="readiness-section-heading">
              <span className="card-number">0{sectionIndex + 1}</span>
              <div>
                <h2>{section.title}</h2>
                <p>{section.description}</p>
              </div>
              <strong>{section.completed}/{section.items.length}</strong>
            </div>
            <div className="readiness-checks">
              {section.items.map((item, index) => {
                const key = `${section.id}-${index}`;
                return (
                  <label className="readiness-check" key={key}>
                    <input type="checkbox" checked={Boolean(checked[key])} onChange={() => toggleItem(section.id, index)} />
                    <span>{item}</span>
                  </label>
                );
              })}
            </div>
          </article>
        ))}
      </section>
      <p className="readiness-disclaimer">Important: rights, permissions, ISBN requirements, accessibility and distribution rules vary by work, territory and platform. Obtain qualified review where needed. This checklist is not legal advice or a substitute for professional services.</p>
    </main>
  );
}
