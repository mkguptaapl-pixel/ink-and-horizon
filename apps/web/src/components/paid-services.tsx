"use client";

import Link from "next/link";
import { useState } from "react";

type Audience = "authors" | "readers";

const authorServices = [
  { title: "Manuscript review", description: "A structured editorial assessment covering story clarity, pacing, consistency and readiness for the next publishing step.", pricing: "Quoted after scope review", detail: "You receive a written scope, delivery estimate and total price before any work begins." },
  { title: "Editing & proofreading", description: "Language, grammar and consistency support for English and Hindi manuscripts, subject to editor availability.", pricing: "Quoted by manuscript scope", detail: "Word count, language, edit depth and revision limits are agreed in writing." },
  { title: "Book cover & interior design", description: "Cover concepts, print-ready interior layout and ebook formatting for an agreed edition specification.", pricing: "Quoted by format and complexity", detail: "Deliverables, included revisions and final file formats are confirmed before payment." },
  { title: "Publishing preparation", description: "Metadata, format planning, proof-readiness and a guided publishing checklist.", pricing: "Quoted by selected services", detail: "Authors can choose individual services; a full publishing package is not compulsory." }
];

const readerServices = [
  { title: "Paid book editions", description: "Purchase an ebook or print edition when its publication status, price and availability have been verified.", pricing: "Edition price shown before purchase", detail: "No paid editions are available to purchase in this preview yet." },
  { title: "Audiobook & video-book editions", description: "Listen to or watch author-approved editions when a complete release is available.", pricing: "Price shown per released edition", detail: "No paid audio or video edition is currently offered for purchase in this preview." },
  { title: "Reader membership", description: "A possible future membership for curated reading benefits and member-only releases.", pricing: "Not available yet", detail: "No recurring membership or automatic renewal is active." }
];

export function PaidServices() {
  const [audience, setAudience] = useState<Audience>("authors");
  const isAuthor = audience === "authors";
  const services = isAuthor ? authorServices : readerServices;

  return (
    <section className="paid-services-section" aria-label="Paid service catalogue">
      <div className="paid-services-switch" aria-label="Choose service audience">
        <button type="button" aria-pressed={isAuthor} onClick={() => setAudience("authors")}>For authors</button>
        <button type="button" aria-pressed={!isAuthor} onClick={() => setAudience("readers")}>For readers</button>
      </div>
      <div className="paid-services-intro">
        <p className="eyebrow">{isAuthor ? "AUTHOR SERVICES" : "READER EXPERIENCES"}</p>
        <h2>{isAuthor ? "Professional support for every stage of your book." : "Discover editions worth spending time with."}</h2>
        <p>{isAuthor ? "Choose only the help you need. Every service is scoped and quoted before you commit." : "Readers pay only for a verified edition they choose. Free discovery and available samples remain accessible."}</p>
      </div>
      <div className="paid-services-grid" role="region" aria-label={isAuthor ? "Author services" : "Reader services"}>
        {services.map((service, index) => (
          <article className="paid-service-card" key={service.title}>
            <span className="paid-service-number">0{index + 1}</span>
            <h3>{service.title}</h3>
            <p>{service.description}</p>
            <div className="paid-service-price"><span>PRICING</span><strong>{service.pricing}</strong></div>
            <small>{service.detail}</small>
          </article>
        ))}
      </div>
      {isAuthor ? (
        <div className="paid-services-action">
          <div><strong>Start with a no-obligation publishing enquiry.</strong><p>Share your project details and review a written quote before approving any paid work.</p></div>
          <Link className="button button-dark" href="/packages">Start a publishing enquiry <span>↗</span></Link>
        </div>
      ) : (
        <div className="paid-services-action">
          <div><strong>Browse the verified catalogue.</strong><p>No paid editions are available to purchase in this preview yet. No payment is collected.</p></div>
          <Link className="button button-dark" href="/bookstore">Browse the bookstore <span>↗</span></Link>
        </div>
      )}
      <p className="paid-services-policy">Pricing and scope are disclosed before purchase. No hidden fees, automatic renewals or payment collection are enabled in this preview. Payment processing will be activated only after security, fulfilment and refund checks are complete.</p>
    </section>
  );
}
