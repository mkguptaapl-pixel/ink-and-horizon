import Link from "next/link";
import { AgentOfficeTaskBoard } from "@/components/agent-office-task-board";

const teams = [
  { name: "Publishing Operations", lead: "Publishing Operations Lead", purpose: "Coordinates author projects, editorial readiness, production hand-offs and release records.", work: [{ label: "Author workspace", detail: "Project creation and author-owned work", href: "/author" }, { label: "Manuscript Doctor", detail: "Private, browser-local manuscript diagnostics", href: "/author/manuscript-doctor" }, { label: "Publishing readiness", detail: "Checklist and exportable readiness report", href: "/author/readiness" }] },
  { name: "Quality & Release", lead: "QA and Release Auditor", purpose: "Checks evidence, test results, publication claims and release approvals before anything goes live.", work: [{ label: "Publishing readiness", detail: "Review the publishing checklist", href: "/author/readiness" }, { label: "Book catalogue", detail: "Verify that only released editions are listed", href: "/bookstore" }, { label: "Reader experience", detail: "Inspect the sample reader route", href: "/reader/sample-preview" }] },
  { name: "Reader Experience", lead: "Reader Experience Lead", purpose: "Owns discovery, reader journeys and the future audio/video edition experience.", work: [{ label: "Mood discovery", detail: "Explore stories by the feeling readers seek", href: "/moodverse" }, { label: "Audio & video", detail: "Review available media-format information", href: "/media" }, { label: "Reader portal", detail: "Open the reader landing page", href: "/reader" }] },
  { name: "Product & Platform", lead: "Product and Platform Coordinator", purpose: "Coordinates product priorities, website quality, privacy boundaries and delivery evidence.", work: [{ label: "Author workspace", detail: "Review current author tools", href: "/author" }, { label: "Publishing services", detail: "Review the publishing journey", href: "/packages" }, { label: "Account", detail: "Open sign-in and account entry", href: "/auth" }] },
];

const gates = [
  { title: "Development", status: "Available", note: "Feature work is kept in review branches until validated." },
  { title: "QA and testing", status: "Evidence required", note: "Automated checks are useful, but each feature still needs real browser review." },
  { title: "Release candidate", status: "Not approved", note: "A passing build alone does not authorize production release." },
  { title: "Production release", status: "Owner approval required", note: "No production deployment, DNS, database or storage change is authorized by this dashboard." },
];

export default function AgentOfficePage() {
  return (
    <main id="main-content" className="office-page">
      <section className="office-hero">
        <p className="eyebrow"><span /> ORVANIA MANAGEMENT SYSTEM</p>
        <div className="office-hero-row">
          <div><h1>Agent <em>Office.</em></h1><p>One management view for the teams, work queues and release controls behind ORVANIA.</p></div>
          <div className="office-approval"><span className="office-status-dot" /> HUMAN CONTROL</div>
        </div>
        <p className="office-honesty" role="status">No agents are running live in this preview. This is the management dashboard and linked workbench, not a claim of autonomous execution.</p>
      </section>

      <section className="office-control-strip" aria-label="Management controls">
        <div><span>Decision authority</span><strong>Human approval required</strong></div>
        <div><span>Operating model</span><strong>Review → Verify → Approve</strong></div>
        <div><span>Release posture</span><strong>Production locked</strong></div>
      </section>

      <section className="office-section">
        <div className="office-section-heading"><div><p className="eyebrow">MANAGEMENT STRUCTURE</p><h2>Specialist teams</h2></div><span>04 FUNCTIONS</span></div>
        <div className="office-team-grid">
          {teams.map((team, index) => <article className="office-team-card" key={team.name}>
            <div className="office-team-top"><span>0{index + 1}</span><span className="office-team-state">Workbench linked</span></div>
            <h3>{team.name}</h3><p className="office-team-lead">{team.lead}</p><p className="office-team-purpose">{team.purpose}</p>
            <div className="office-work-list"><strong>WORKBENCH</strong>{team.work.map((item) => <Link key={item.label} href={item.href}><span><b>{item.label}</b><small>{item.detail}</small></span><span aria-hidden="true">↗</span></Link>)}</div>
          </article>)}
        </div>
      </section>

      <AgentOfficeTaskBoard />

      <section className="office-section office-queue-section">
        <div className="office-section-heading"><div><p className="eyebrow">DELIVERY GOVERNANCE</p><h2>Release control room</h2></div><span>NO AUTO-RELEASE</span></div>
        <div className="office-gate-list">
          {gates.map((gate, index) => <article className="office-gate" key={gate.title}><span className="office-gate-number">0{index + 1}</span><div><h3>{gate.title}</h3><p>{gate.note}</p></div><strong>{gate.status}</strong></article>)}
        </div>
      </section>
      <section className="office-footer-note"><div><p className="eyebrow">OPERATING PRINCIPLE</p><h2>Evidence before action.<br /><em>Approval before release.</em></h2></div><p>Agent roles describe responsibilities and route to existing tools. Live automation, background execution, private manuscript access and production controls remain off until separately implemented, tested and approved.</p></section>
    </main>
  );
}
