"use client";

import { useState } from "react";
import Link from "next/link";

const moods = [
  { id: "calm", label: "Quiet & reflective", detail: "Gentle, thoughtful stories for a slower moment." },
  { id: "wonder", label: "Courage & wonder", detail: "Adventure, discovery and worlds that open new possibilities." },
  { id: "mystery", label: "Mystery & momentum", detail: "Clues, secrets and plots that keep you turning pages." },
  { id: "hope", label: "Hope & healing", detail: "Warm, uplifting journeys about resilience and new beginnings." },
  { id: "romance", label: "Love & connection", detail: "Relationships, longing and the many forms of belonging." },
  { id: "laugh", label: "Light & laughter", detail: "Playful, witty reads for a brighter break." },
];

export function MoodDiscovery() {
  const [selectedMood, setSelectedMood] = useState(moods[0]);

  return (
    <section className="mood-discovery" aria-labelledby="mood-discovery-heading">
      <div className="mood-discovery-intro">
        <p className="eyebrow">FIND YOUR NEXT FEELING</p>
        <h2 id="mood-discovery-heading">Choose a mood.<br /><em>Find your kind of story.</em></h2>
        <p>Start with how you feel, not just a genre. Choose a mood to shape your discovery journey.</p>
      </div>
      <div className="mood-choice-grid" role="group" aria-label="Choose a reading mood">
        {moods.map((mood) => (
          <button
            className="mood-choice"
            type="button"
            key={mood.id}
            aria-pressed={selectedMood.id === mood.id}
            onClick={() => setSelectedMood(mood)}
          >
            <span aria-hidden="true">{selectedMood.id === mood.id ? "◆" : "◇"}</span>
            {mood.label}
          </button>
        ))}
      </div>
      <div className="mood-selection" data-testid="mood-selection" aria-live="polite">
        <p className="eyebrow">YOUR SELECTED MOOD</p>
        <h3>{selectedMood.label}</h3>
        <p>{selectedMood.detail}</p>
        <p className="mood-catalogue-status">There are no verified ORVANIA editions available yet. Your mood selection is ready; matching titles will appear here after editions pass publication and release checks.</p>
        <Link className="button button-dark" href="/bookstore">View verified catalogue <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  );
}
