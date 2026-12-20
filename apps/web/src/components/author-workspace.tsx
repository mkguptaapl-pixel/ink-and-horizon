"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

type BookProject = {
  id: string;
  title: string;
  author: string;
  status: "Draft";
  createdAt: string;
};

const STORAGE_KEY = "orvania:author-projects:v1";

export function AuthorWorkspace() {
  const [projects, setProjects] = useState<BookProject[]>([]);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setProjects(parsed.filter((item): item is BookProject =>
            item && typeof item.id === "string" &&
            typeof item.title === "string" &&
            typeof item.author === "string" &&
            item.status === "Draft" &&
            typeof item.createdAt === "string"
          ));
        }
      }
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError("Saved browser projects could not be read. You can still create a new project.");
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      setError("This browser could not save the project list. Check available local storage.");
    }
  }, [projects, ready]);

  function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();
    if (!cleanTitle || !cleanAuthor) {
      setError("Enter both a book title and author name.");
      return;
    }
    const project: BookProject = {
      id: window.crypto.randomUUID(),
      title: cleanTitle,
      author: cleanAuthor,
      status: "Draft",
      createdAt: new Date().toISOString(),
    };
    setProjects((current) => [project, ...current]);
    setTitle("");
    setAuthor("");
    setError("");
  }

  function deleteProject(id: string) {
    setProjects((current) => current.filter((project) => project.id !== id));
  }

  return (
    <main id="main-content" className="author-workspace">
      <header className="author-workspace-heading">
        <p className="eyebrow"><span /> AUTHOR STUDIO</p>
        <h1>Your author<br /><em>workspace.</em></h1>
        <p>Give every book its own place. Start with a project, then move into cover and interior design.</p>
        <p className="local-storage-notice" role="note">This is a local preview. Projects are saved only in this browser, not to a secure ORVANIA account or cloud storage.</p>
      </header>

      <section className="author-project-create" aria-labelledby="create-project-heading">
        <div>
          <p className="eyebrow">A NEW CHAPTER</p>
          <h2 id="create-project-heading">Create a book project</h2>
          <p>Start with the title you have—or use a working title and change it later.</p>
        </div>
        <form onSubmit={createProject}>
          <label htmlFor="new-project-title">New project title</label>
          <input id="new-project-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="Enter your book title" required />
          <label htmlFor="new-project-author">Author name</label>
          <input id="new-project-author" value={author} onChange={(event) => setAuthor(event.target.value)} maxLength={100} placeholder="Name as it should appear on the book" required />
          <button className="button button-dark author-create-button" type="submit">Create book project <span aria-hidden="true">↗</span></button>
          {error && <p className="author-form-error" role="alert">{error}</p>}
        </form>
      </section>

      <section className="author-project-list" aria-labelledby="your-projects-heading">
        <div className="author-project-list-heading">
          <div><p className="eyebrow">YOUR WORK</p><h2 id="your-projects-heading">Your book projects</h2></div>
          <span>{projects.length} {projects.length === 1 ? "PROJECT" : "PROJECTS"}</span>
        </div>
        {!ready ? <p>Loading local projects…</p> : projects.length === 0 ? (
          <div className="author-empty-state"><h3>No projects yet</h3><p>Your next book can begin with a working title. Create your first project above.</p></div>
        ) : (
          <div className="author-project-grid">
            {projects.map((project) => (
              <article className="author-project-card" key={project.id}>
                <div className="author-project-card-top"><span className="author-project-status">{project.status}</span><span>{new Date(project.createdAt).toLocaleDateString()}</span></div>
                <h3>{project.title}</h3>
                <p>By {project.author}</p>
                <div className="author-project-actions">
                  <Link href="/author/design">Cover studio ↗</Link>
                  <Link href="/author/interior">Interior studio ↗</Link>
                </div>
                <button className="author-delete-button" type="button" onClick={() => deleteProject(project.id)} aria-label={`Delete local project: ${project.title}`}>Delete local project</button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
