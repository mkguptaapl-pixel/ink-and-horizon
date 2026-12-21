"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

type TaskStatus = "Queued" | "In progress" | "Blocked" | "Done";
type OfficeTask = { id: string; title: string; team: string; status: TaskStatus; createdAt: string };

const STORAGE_KEY = "orvania.agent-office.tasks.v1";
const CHANGE_EVENT = "orvania:agent-office-tasks-changed";
const teams = ["Publishing Operations", "Quality & Release", "Reader Experience", "Product & Platform"];
const statuses: TaskStatus[] = ["Queued", "In progress", "Blocked", "Done"];

function readSerializedTasks(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot() {
  return "[]";
}

function subscribeToTasks(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function parseTasks(serialized: string): OfficeTask[] {
  try {
    const value: unknown = JSON.parse(serialized);
    if (!Array.isArray(value)) return [];
    return value.filter((task): task is OfficeTask =>
      task && typeof task.id === "string" && typeof task.title === "string" &&
      teams.includes(task.team) && statuses.includes(task.status) &&
      typeof task.createdAt === "string"
    );
  } catch {
    return [];
  }
}

function saveTasks(tasks: OfficeTask[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Browser storage can be unavailable or full; the current view remains usable.
  }
}

export function AgentOfficeTaskBoard() {
  const serializedTasks = useSyncExternalStore(subscribeToTasks, readSerializedTasks, getServerSnapshot);
  const tasks = useMemo(() => parseTasks(serializedTasks), [serializedTasks]);
  const [title, setTitle] = useState("");
  const [team, setTeam] = useState(teams[0]);
  const [teamFilter, setTeamFilter] = useState("All teams");

  function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const task: OfficeTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: cleanTitle,
      team,
      status: "Queued",
      createdAt: new Date().toISOString(),
    };
    saveTasks([task, ...tasks]);
    setTitle("");
  }

  function updateStatus(id: string, status: TaskStatus) {
    saveTasks(tasks.map((task) => task.id === id ? { ...task, status } : task));
  }

  function removeTask(id: string) {
    saveTasks(tasks.filter((task) => task.id !== id));
  }

  const done = tasks.filter((task) => task.status === "Done").length;
  const active = tasks.filter((task) => task.status === "In progress").length;
  const filteredTasks = teamFilter === "All teams" ? tasks : tasks.filter((task) => task.team === teamFilter);

  return (
    <section className="office-section office-task-section" aria-labelledby="office-task-heading">
      <div className="office-section-heading">
        <div><p className="eyebrow">OWNER WORK QUEUE</p><h2 id="office-task-heading">Task assignment & tracking</h2></div>
        <span>{tasks.length} {tasks.length === 1 ? "TASK" : "TASKS"}</span>
      </div>
      <p className="office-task-disclaimer">A private work list stored in this browser only. It is not shared with agents, other devices or team members, and it does not trigger background work.</p>
      <div className="office-task-summary" aria-live="polite">
        <div><strong>{tasks.length}</strong><span>Total tasks</span></div>
        <div><strong>{active}</strong><span>In progress</span></div>
        <div><strong>{done}</strong><span>Completed</span></div>
      </div>
      <div className="office-team-workload" role="region" aria-label="Team workload">
        {teams.map((name) => {
          const count = tasks.filter((task) => task.team === name && task.status !== "Done").length;
          return <div key={name}><span>{name}</span><strong>{count} {count === 1 ? "task" : "tasks"}</strong></div>;
        })}
      </div>
      <form className="office-task-form" onSubmit={addTask}>
        <label>Task title<input aria-label="Task title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={140} placeholder="e.g. Verify reader portal on mobile" required /></label>
        <label>Assign team<select aria-label="Assign team" value={team} onChange={(event) => setTeam(event.target.value)}>{teams.map((name) => <option key={name}>{name}</option>)}</select></label>
        <button className="button button-dark" type="submit">Add task <span aria-hidden="true">+</span></button>
      </form>
      <div className="office-task-filter">
        <label>Show team<select aria-label="Filter tasks by team" value={teamFilter} onChange={(event) => setTeamFilter(event.target.value)}><option>All teams</option>{teams.map((name) => <option key={name}>{name}</option>)}</select></label>
        <span>{filteredTasks.length} visible of {tasks.length}</span>
      </div>
      <div className="office-task-list" aria-label="Assigned tasks">
        {filteredTasks.length === 0 ? <div className="office-task-empty"><strong>{tasks.length === 0 ? "No tasks assigned yet." : "No tasks for this team."}</strong><span>{tasks.length === 0 ? "Add a task above and assign it to a specialist team." : "Choose another team or show all teams."}</span></div> : filteredTasks.map((task) => (
          <article className="office-task-card" key={task.id} aria-label={`Task: ${task.title}`}>
            <div className="office-task-card-copy"><strong>{task.title}</strong><span>{task.team} · Added {new Date(task.createdAt).toLocaleDateString()}</span></div>
            <label className="office-task-status-label">Status<select aria-label="Task status" value={task.status} onChange={(event) => updateStatus(task.id, event.target.value as TaskStatus)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            <button className="office-task-remove" type="button" onClick={() => removeTask(task.id)} aria-label="Remove task">Remove</button>
          </article>
        ))}
      </div>
    </section>
  );
}
