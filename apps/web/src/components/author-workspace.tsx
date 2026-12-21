"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createProjectAction } from "@/app/author/actions";
import { signOutAction } from "@/app/auth/actions";

type BookProject = {
  id: string;
  title: string;
  language: string;
  genre: string | null;
  status: string;
  updated_at: string;
};

const initialState: import("@/app/author/actions").CreateProjectState = {};

export function AuthorWorkspace({
  authorName,
  email,
  projects,
}: {
  authorName: string;
  email: string;
  projects: BookProject[];
}) {
  const [state, action, pending] = useActionState(createProjectAction, initialState);

  return (
    <main id="main-content" className="author-workspace">
      <header className="author-workspace-heading">
        <div className="author-heading-row">
          <div>
            <p className="eyebrow"><span /> AUTHOR STUDIO</p>
            <h1>Your author<br /><em>workspace.</em></h1>
          </div>
          <form action={signOutAction}>
            <button className="author-signout-button" type="submit">Sign out</button>
          </form>
        </div>
        <p>Welcome, {authorName}. Give every book its own place and follow its progress from manuscript to publication.</p>
        {email && <p className="author-account-email">{email}</p>}
        <p className="local-storage-notice" role="note">Projects are stored in your ORVANIA account. Manuscript file uploads and cloud-linked design editing are not enabled yet.</p>
      </header>

      <section className="author-project-create" aria-labelledby="create-project-heading">
        <div>
          <p className="eyebrow">A NEW CHAPTER</p>
          <h2 id="create-project-heading">Create a book project</h2>
          <p>Start with a working title. You can refine the book details as your project develops.</p>
        </div>
        <form action={action}>
          <label htmlFor="new-project-title">Book title</label>
          <input id="new-project-title" name="title" maxLength={180} placeholder="Enter your book title" required />
          <label htmlFor="new-project-language">Book language</label>
          <select id="new-project-language" name="language" defaultValue="English">
            <option>English</option><option>Hindi</option><option>Hinglish</option><option>Marathi</option><option>Gujarati</option><option>Bengali</option><option>Tamil</option><option>Telugu</option><option>Malayalam</option><option>Kannada</option><option>Punjabi</option><option>Other</option>
          </select>
          <label htmlFor="new-project-genre">Genre <span className="optional-label">(optional)</span></label>
          <input id="new-project-genre" name="genre" maxLength={80} placeholder="e.g. Literary fiction, fantasy, memoir" />
          <button className="button button-dark author-create-button" type="submit" disabled={pending}>
            {pending ? "Saving project…" : "Create book project"} <span aria-hidden="true">↗</span>
          </button>
          {state.error && <p className="author-form-error" role="alert">{state.error}</p>}
          {state.success && <p className="author-form-success" role="status">{state.success}</p>}
        </form>
      </section>

      <section className="author-project-list" aria-labelledby="your-projects-heading">
        <div className="author-project-list-heading">
          <div><p className="eyebrow">YOUR WORK</p><h2 id="your-projects-heading">Your book projects</h2></div>
          <span>{projects.length} {projects.length === 1 ? "PROJECT" : "PROJECTS"}</span>
        </div>
        {projects.length === 0 ? (
          <div className="author-empty-state"><h3>No projects yet</h3><p>Your next book can begin with a working title. Create your first project above.</p></div>
        ) : (
          <div className="author-project-grid">
            {projects.map((project) => (
              <article className="author-project-card" key={project.id}>
                <div className="author-project-card-top"><span className="author-project-status">{project.status.replaceAll("_", " ")}</span><span>Updated {new Date(project.updated_at).toLocaleDateString()}</span></div>
                <h3>{project.title}</h3>
                <p>{project.language}{project.genre ? " · " + project.genre : ""}</p>
                <div className="author-project-actions">
                  <Link href="/author/readiness">Readiness check ↗</Link>
                  <Link href="/author/costs">Cost simulator ↗</Link>
                  <Link href="/author/manuscript-doctor">Manuscript Doctor ↗</Link>
                  <Link href={`/author/projects/${project.id}/versions`}>Version history ↗</Link>
                  <Link href="/author/design">Cover studio ↗</Link>
                  <Link href="/author/interior">Interior studio ↗</Link>
                  <Link href="/author/media">Media production ↗</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
