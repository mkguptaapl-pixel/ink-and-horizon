"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

type TaskStatus = "Queued" | "In progress" | "Blocked" | "Done";
type ApprovalStatus = "Not requested" | "Pending" | "Approved" | "Changes requested";
type OfficeTask = { id: string; title: string; team: string; status: TaskStatus; approval?: ApprovalStatus; createdAt: string };
type ActivityEntry = { id: string; taskTitle: string; action: string; at: string };

const STORAGE_KEY = "orvania.agent-office.tasks.v1";
const ACTIVITY_KEY = "orvania.agent-office.activity.v1";
const CHANGE_EVENT = "orvania:agent-office-tasks-changed";
const ACTIVITY_EVENT = "orvania:agent-office-activity-changed";
const teams = ["Publishing Operations", "Quality & Release", "Reader Experience", "Product & Platform"];
const statuses: TaskStatus[] = ["Queued", "In progress", "Blocked", "Done"];
const approvals: ApprovalStatus[] = ["Not requested", "Pending", "Approved", "Changes requested"];

function readStorage(key: string): string {
  try { return window.localStorage.getItem(key) ?? "[]"; } catch { return "[]"; }
}
function getServerSnapshot() { return "[]"; }
function subscribe(key: string, eventName: string, onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(eventName, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(eventName, onStoreChange);
  };
}
function parseTasks(serialized: string): OfficeTask[] {
  try {
    const value: unknown = JSON.parse(serialized);
    if (!Array.isArray(value)) return [];
    return value.filter((task): task is OfficeTask =>
      task && typeof task.id === "string" && typeof task.title === "string" &&
      teams.includes(task.team) && statuses.includes(task.status) &&
      typeof task.createdAt === "string" &&
      (task.approval === undefined || approvals.includes(task.approval))
    ).map((task) => ({ ...task, approval: task.approval ?? "Not requested" }));
  } catch { return []; }
}
function parseActivity(serialized: string): ActivityEntry[] {
  try {
    const value: unknown = JSON.parse(serialized);
    if (!Array.isArray(value)) return [];
    return value.filter((entry): entry is ActivityEntry =>
      entry && typeof entry.id === "string" && typeof entry.taskTitle === "string" &&
      typeof entry.action === "string" && typeof entry.at === "string"
    ).slice(0, 50);
  } catch { return []; }
}
function writeStorage(key: string, eventName: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(eventName));
  } catch {
    // Browser storage can be unavailable or full; the current view remains usable.
  }
}
function recordActivity(taskTitle: string, action: string) {
  const current = parseActivity(readStorage(ACTIVITY_KEY));
  const entry: ActivityEntry = {
    id: `event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    taskTitle,
    action,
    at: new Date().toISOString(),
  };
  writeStorage(ACTIVITY_KEY, ACTIVITY_EVENT, [entry, ...current].slice(0, 50));
}

export function AgentOfficeTaskBoard() {
  const serializedTasks = useSyncExternalStore(
    (onChange) => subscribe(STORAGE_KEY, CHANGE_EVENT, onChange), () => readStorage(STORAGE_KEY), getServerSnapshot
  );
  const serializedActivity = useSyncExternalStore(
    (onChange) => subscribe(ACTIVITY_KEY, ACTIVITY_EVENT, onChange), () => readStorage(ACTIVITY_KEY), getServerSnapshot
  );
  const tasks = useMemo(() => parseTasks(serializedTasks), [serializedTasks]);
  const activity = useMemo(() => parseActivity(serializedActivity), [serializedActivity]);
  const [title, setTitle] = useState("");
  const [team, setTeam] = useState(teams[0]);
  const [teamFilter, setTeamFilter] = useState("All teams");
  const [backupMessage, setBackupMessage] = useState("");

  function saveTasks(next: OfficeTask[]) { writeStorage(STORAGE_KEY, CHANGE_EVENT, next); }

  function exportBackup() {
    const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), tasks, activity }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orvania-agent-office-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    anchor.click();
    URL.revokeObjectURL(url);
    setBackupMessage("Local backup downloaded. Keep it somewhere safe.");
  }

  async function importBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setBackupMessage("Backup rejected: file must be 2 MB or smaller.");
      return;
    }
    try {
      const value: unknown = JSON.parse(await file.text());
      if (!value || typeof value !== "object" || !("version" in value) || value.version !== 1 ||
          !("tasks" in value) || !Array.isArray(value.tasks) ||
          !("activity" in value) || !Array.isArray(value.activity)) {
        throw new Error("Unsupported backup format");
      }
      const restoredTasks = parseTasks(JSON.stringify(value.tasks));
      const restoredActivity = parseActivity(JSON.stringify(value.activity));
      if (restoredTasks.length !== value.tasks.length || restoredActivity.length !== value.activity.length) {
        throw new Error("Backup contains invalid records");
      }
      writeStorage(STORAGE_KEY, CHANGE_EVENT, restoredTasks);
      writeStorage(ACTIVITY_KEY, ACTIVITY_EVENT, restoredActivity);
      setBackupMessage("Backup restored: " + restoredTasks.length + " tasks and " + restoredActivity.length + " activity records.");
    } catch {
      setBackupMessage("Backup could not be restored. Choose a valid ORVANIA Agent Office JSON backup.");
    }
  }

  function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const task: OfficeTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title: cleanTitle,
      team,
      status: "Queued",
      approval: "Not requested",
      createdAt: new Date().toISOString(),
    };
    saveTasks([task, ...tasks]);
    recordActivity(task.title, "Task created");
    setTitle("");
  }

  function updateStatus(id: string, status: TaskStatus) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.status === status) return;
    saveTasks(tasks.map((item) => item.id === id ? { ...item, status } : item));
    recordActivity(task.title, `Status changed to ${status}`);
  }

  function requestApproval(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.approval === "Pending") return;
    saveTasks(tasks.map((item) => item.id === id ? { ...item, approval: "Pending" } : item));
    recordActivity(task.title, "Approval requested");
  }

  function decideApproval(id: string, decision: "Approved" | "Changes requested") {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.approval !== "Pending") return;
    saveTasks(tasks.map((item) => item.id === id ? { ...item, approval: decision } : item));
    recordActivity(task.title, decision);
  }

  function removeTask(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    saveTasks(tasks.filter((item) => item.id !== id));
    recordActivity(task.title, "Task removed");
  }

  const done = tasks.filter((task) => task.status === "Done").length;
  const active = tasks.filter((task) => task.status === "In progress").length;
  const filteredTasks = teamFilter === "All teams" ? tasks : tasks.filter((task) => task.team === teamFilter);
  const pendingApprovals = tasks.filter((task) => task.approval === "Pending");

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
      <div className="office-backup-tools">
        <div>
          <button className="office-task-action" type="button" onClick={exportBackup}>Export local backup</button>
          <button className="office-task-action office-task-action-secondary" type="button" onClick={() => document.getElementById("office-backup-file")?.click()}>Restore backup</button>
          <input id="office-backup-file" type="file" accept="application/json,.json" onChange={importBackup} hidden />
        </div>
        <span role="status" aria-live="polite">{backupMessage || "Backups stay on this device unless you choose to move the file."}</span>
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
            <div className="office-task-card-copy">
              <strong>{task.title}</strong>
              <span>{task.team} · Added {new Date(task.createdAt).toLocaleDateString()}</span>
              <span className="office-task-approval-state">Approval: {task.approval ?? "Not requested"}</span>
            </div>
            <label className="office-task-status-label">Status<select aria-label="Task status" value={task.status} onChange={(event) => updateStatus(task.id, event.target.value as TaskStatus)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            <div className="office-task-actions">
              {task.approval !== "Pending" && task.approval !== "Approved" && <button className="office-task-action" type="button" onClick={() => requestApproval(task.id)}>Request approval</button>}
              <button className="office-task-remove" type="button" onClick={() => removeTask(task.id)} aria-label="Remove task">Remove</button>
            </div>
          </article>
        ))}
      </div>
      <section className="office-approval-panel" role="region" aria-label="Approval queue">
        <div className="office-section-heading"><div><p className="eyebrow">OWNER DECISION GATE</p><h3>Approval queue</h3></div><span>{pendingApprovals.length} PENDING</span></div>
        {pendingApprovals.length === 0 ? <p className="office-task-empty">No approvals waiting.</p> : pendingApprovals.map((task) => (
          <article className="office-approval-item" key={task.id}>
            <div><strong>{task.title}</strong><span>{task.team}</span></div>
            <div className="office-task-actions">
              <button className="office-task-action" type="button" onClick={() => decideApproval(task.id, "Approved")}>Approve</button>
              <button className="office-task-action office-task-action-secondary" type="button" onClick={() => decideApproval(task.id, "Changes requested")}>Request changes</button>
            </div>
          </article>
        ))}
      </section>
      <section className="office-activity-panel" role="region" aria-label="Activity history">
        <div className="office-section-heading"><div><p className="eyebrow">RECENT CHANGES</p><h3>Activity history</h3></div><span>LAST {activity.length}</span></div>
        {activity.length === 0 ? <p className="office-task-empty">No activity recorded yet.</p> : <ol className="office-activity-list">{activity.slice(0, 12).map((entry) => (
          <li key={entry.id}><span><strong>{entry.action}</strong> · {entry.taskTitle}</span><time dateTime={entry.at}>{new Date(entry.at).toLocaleString()}</time></li>
        ))}</ol>}
        <p className="office-task-disclaimer">Approval decisions and activity are recorded locally in this browser. They are not a shared or legally controlled audit trail.</p>
      </section>
    </section>
  );
}
