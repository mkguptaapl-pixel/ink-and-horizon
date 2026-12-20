"use client";

import { useState } from "react";

const serviceOptions = [
  { value: "editing", label: "Editorial review & editing" },
  { value: "cover-design", label: "Cover design" },
  { value: "interior-formatting", label: "Interior formatting" },
  { value: "ebook-production", label: "eBook production" },
  { value: "print-production", label: "Print production guidance" },
  { value: "audiobook", label: "Audiobook planning" },
  { value: "video-book", label: "Video-book planning" },
  { value: "distribution", label: "Publishing & distribution guidance" },
];

const formatOptions = [
  { value: "print", label: "Print book" },
  { value: "ebook", label: "eBook" },
  { value: "ebook-audiobook", label: "eBook + audiobook" },
  { value: "multi-format", label: "Print + eBook + audio/video" },
  { value: "not-sure", label: "I need guidance" },
];

export function PublishingBriefBuilder() {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [format, setFormat] = useState("not-sure");
  const [services, setServices] = useState<string[]>([]);
  const [timeline, setTimeline] = useState("flexible");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState("");

  function toggleService(value: string) {
    setServices(current => current.includes(value)
      ? current.filter(item => item !== value)
      : [...current, value]);
    setStatus("");
  }

  function downloadBrief() {
    if (!title.trim()) {
      setStatus("Add your book title before creating the brief.");
      return;
    }
    if (!author.trim()) {
      setStatus("Add your author name before creating the brief.");
      return;
    }
    if (!services.length) {
      setStatus("Choose at least one service so the brief explains what you need.");
      return;
    }

    const brief = {
      format: "orvania-publishing-enquiry-brief",
      schemaVersion: "1.0",
      createdAt: new Date().toISOString(),
      submissionStatus: "not-submitted",
      project: {
        title: title.trim(),
        author: author.trim(),
        requestedFormat: format,
        services,
        preferredTimeline: timeline,
        notes: notes.trim(),
      },
      notice: "This file is a locally generated enquiry brief. It has not been sent to ORVANIA. Contact ORVANIA through its confirmed official channel to submit it.",
    };
    const safeTitle = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "book";
    const url = URL.createObjectURL(new Blob([JSON.stringify(brief, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orvania-publishing-brief-" + safeTitle + ".json";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Brief downloaded to your device. It has not been submitted or sent to ORVANIA.");
  }

  return (
    <section className="publishing-brief" aria-labelledby="publishing-brief-heading">
      <div className="publishing-brief-intro">
        <p className="eyebrow">PLAN YOUR PROJECT</p>
        <h2 id="publishing-brief-heading">Prepare your publishing <em>brief.</em></h2>
        <p>Share the essentials of your book project and create a structured brief to keep or send through ORVANIA&apos;s confirmed contact channel.</p>
        <p className="publishing-brief-notice">This preview creates a file on your device only. It does not submit an enquiry, send email or upload your manuscript.</p>
      </div>
      <form className="publishing-brief-form" noValidate onSubmit={event => { event.preventDefault(); downloadBrief(); }}>
        <label htmlFor="publishing-book-title">Book title <span aria-hidden="true">*</span></label>
        <input id="publishing-book-title" value={title} required maxLength={180} autoComplete="off" onChange={event => { setTitle(event.target.value); setStatus(""); }} placeholder="Working title" />
        <label htmlFor="publishing-author-name">Author name <span aria-hidden="true">*</span></label>
        <input id="publishing-author-name" value={author} required maxLength={140} autoComplete="name" onChange={event => { setAuthor(event.target.value); setStatus(""); }} placeholder="Your author name" />
        <label htmlFor="publishing-book-format">Book format</label>
        <select id="publishing-book-format" value={format} onChange={event => { setFormat(event.target.value); setStatus(""); }}>
          {formatOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <fieldset>
          <legend>Services needed <span aria-hidden="true">*</span></legend>
          <div className="publishing-service-grid">
            {serviceOptions.map(option => (
              <label className="publishing-service-option" key={option.value}>
                <input type="checkbox" checked={services.includes(option.value)} onChange={() => toggleService(option.value)} />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor="publishing-timeline">Preferred timeline</label>
        <select id="publishing-timeline" value={timeline} onChange={event => { setTimeline(event.target.value); setStatus(""); }}>
          <option value="flexible">Flexible / need guidance</option>
          <option value="within-1-month">Within 1 month</option>
          <option value="1-to-3-months">1–3 months</option>
          <option value="3-to-6-months">3–6 months</option>
          <option value="more-than-6-months">More than 6 months</option>
        </select>
        <label htmlFor="publishing-project-notes">Project notes <span className="optional-label">(optional)</span></label>
        <textarea id="publishing-project-notes" value={notes} maxLength={3000} rows={5} aria-describedby="publishing-notes-count" onChange={event => { setNotes(event.target.value); setStatus(""); }} placeholder="Genre, manuscript status, word count, language or questions…" />
        <p id="publishing-notes-count" className="publishing-brief-footnote">{notes.length}/3000 characters</p>
        <button className="button button-dark publishing-brief-submit" type="submit">Download publishing brief ↗</button>
        <p className="publishing-brief-status" role="status" aria-live="polite" data-testid="brief-validation">{status}</p>
        <p className="publishing-brief-footnote">No fees, publication promises or service commitments are created by this brief.</p>
      </form>
    </section>
  );
}
