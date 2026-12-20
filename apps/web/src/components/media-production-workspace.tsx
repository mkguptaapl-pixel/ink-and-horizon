"use client";

import { useMemo, useState } from "react";

const tasks = [
  "Confirm final manuscript and chapter order",
  "Approve pronunciation, names and terminology guide",
  "Prepare narrator or voice direction",
  "Review a sample chapter or scene",
  "Complete editorial and rights approval",
  "Quality-check final audio/video files",
  "Approve captions, transcript and metadata",
  "Verify final edition before release",
];

export function MediaProductionWorkspace() {
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState("audiobook");
  const [language, setLanguage] = useState("English");
  const [notes, setNotes] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  const selectedTasks = useMemo(() => format === "audiobook"
    ? tasks.filter((_, i) => i !== 6)
    : tasks.filter((_, i) => i !== 2), [format]);

  function exportPlan() {
    const plan = {
      schemaVersion: 1,
      projectTitle: title.trim(),
      format,
      language,
      notes: notes.trim(),
      checklist: selectedTasks.map((task) => ({ task, complete: checked.includes(task) })),
      status: "planning-only",
      generatedAt: new Date().toISOString(),
      disclosure: "This is a local planning export. No media has been uploaded, processed, stored in ORVANIA cloud, or published.",
    };
    const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orvania-media-production-plan.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setSaved(true);
  }

  return (
    <main id="main-content" className="media-production-workspace">
      <section className="media-production-heading">
        <p className="eyebrow">AUTHOR STUDIO · MEDIA DESK</p>
        <h1>Bring your story<br /><em>to life in sound and motion.</em></h1>
        <p>Prepare a clear production brief for an audiobook or video-book edition. This workspace creates a local checklist; it does not upload or process media.</p>
      </section>

      <section className="media-production-panel" aria-labelledby="media-plan-heading">
        <div className="media-production-panel-heading">
          <div><p className="eyebrow">PROJECT SETUP</p><h2 id="media-plan-heading">Your media edition plan</h2></div>
          <span className="planning-only-label">PLANNING ONLY</span>
        </div>
        <label htmlFor="media-project-title">Book / project title</label>
        <input id="media-project-title" value={title} onChange={(event) => { setTitle(event.target.value); setSaved(false); }} maxLength={180} placeholder="Enter the book title" />
        <div className="media-plan-fields">
          <div><label htmlFor="media-project-format">Edition format</label><select id="media-project-format" value={format} onChange={(event) => { setFormat(event.target.value); setChecked([]); setSaved(false); }}><option value="audiobook">Audiobook</option><option value="video-book">Video book</option></select></div>
          <div><label htmlFor="media-project-language">Primary language</label><select id="media-project-language" value={language} onChange={(event) => { setLanguage(event.target.value); setSaved(false); }}><option>English</option><option>Hindi</option><option>Hinglish</option><option>Marathi</option><option>Gujarati</option><option>Bengali</option><option>Tamil</option><option>Telugu</option><option>Other</option></select></div>
        </div>
        <label htmlFor="media-project-notes">Creative direction / production notes</label>
        <textarea id="media-project-notes" value={notes} onChange={(event) => { setNotes(event.target.value); setSaved(false); }} rows={4} maxLength={4000} placeholder="Narration style, voice direction, visual treatment, target duration, accessibility requirements…" />
        <div className="media-checklist-heading"><div><p className="eyebrow">PRODUCTION READINESS</p><h3>Pre-production checklist</h3></div><span>{checked.length} / {selectedTasks.length} complete</span></div>
        <div className="media-checklist" aria-label="Production checklist">
          {selectedTasks.map((task) => <label className="media-checklist-item" key={task}><input type="checkbox" checked={checked.includes(task)} onChange={(event) => { setChecked((current) => event.target.checked ? [...current, task] : current.filter((item) => item !== task)); setSaved(false); }} /><span>{task}</span></label>)}
        </div>
        <button className="button button-dark" type="button" disabled={!title.trim()} onClick={exportPlan}>Export production plan ↗</button>
        {saved && <p role="status" className="media-plan-success">Local plan export prepared. No upload or publication occurred.</p>}
      </section>
      <p className="media-production-disclosure">Cloud media storage, audio recording, AI voice generation, video rendering, transcoding, streaming, DRM and publishing approvals are not connected in this preview. Keep original media files in your own secure storage.</p>
    </main>
  );
}
