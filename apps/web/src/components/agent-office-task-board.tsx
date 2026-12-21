"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

type TaskStatus = "Queued" | "In progress" | "Blocked" | "Done";
type ApprovalStatus = "Not requested" | "Pending" | "Approved" | "Changes requested";
type ExecutionStage = "Not prepared" | "Brief prepared" | "Handed off" | "Evidence recorded" | "Verified" | "Blocked";
type OfficeTask = { id: string; title: string; team: string; status: TaskStatus; approval?: ApprovalStatus; executionStage?: ExecutionStage; evidence?: string; createdAt: string };
type ActivityEntry = { id: string; taskTitle: string; action: string; at: string };

const STORAGE_KEY = "orvania.agent-office.tasks.v1";
const ACTIVITY_KEY = "orvania.agent-office.activity.v1";
const CHANGE_EVENT = "orvania:agent-office-tasks-changed";
const ACTIVITY_EVENT = "orvania:agent-office-activity-changed";
const teams = ["Publishing Operations", "Quality & Release", "Reader Experience", "Product & Platform"];
const statuses: TaskStatus[] = ["Queued", "In progress", "Blocked", "Done"];
const approvals: ApprovalStatus[] = ["Not requested", "Pending", "Approved", "Changes requested"];
const executionStages: ExecutionStage[] = ["Not prepared", "Brief prepared", "Handed off", "Evidence recorded", "Verified", "Blocked"];

const teamPlaybooks: Record<string, { mission: string; steps: string[]; deliverables: string[] }> = {
  "Publishing Operations": {
    mission: "Prepare accurate, author-controlled publishing work and release hand-offs.",
    steps: ["Confirm the requested format, language, edition and target audience.", "Check that all source material and rights information are supplied by the owner.", "Identify missing metadata, production inputs and dependencies.", "Prepare a concise action plan with owners and evidence required.", "Do not mark a title published or available without verified release evidence."],
    deliverables: ["Publishing action plan", "Missing-information list", "Release evidence checklist"],
  },
  "Quality & Release": {
    mission: "Verify quality, traceability, truthful publication status and release readiness.",
    steps: ["Define objective acceptance criteria before checking the work.", "Review the relevant page, file or supplied evidence without inventing missing facts.", "Record each check as pass, fail or not verified, with evidence.", "Classify failures by severity and propose a corrective action.", "Keep release blocked when a critical check is failed or not verified."],
    deliverables: ["Evidence-based QA checklist", "Defect and risk list", "Release recommendation with limitations"],
  },
  "Reader Experience": {
    mission: "Improve reader discovery, accessibility and reading or media journeys.",
    steps: ["Identify the reader audience and intended journey.", "Check navigation, content clarity, accessibility and mobile usability.", "Verify that every promoted book or media format is actually available.", "List friction points and prioritize improvements by reader impact.", "Do not invent reviews, samples, audio editions or video editions."],
    deliverables: ["Reader journey review", "Prioritized UX improvements", "Availability and accessibility checks"],
  },
  "Product & Platform": {
    mission: "Improve ORVANIA product quality while protecting privacy, reliability and zero-cost operation.",
    steps: ["Inspect the current implementation and identify the smallest safe change.", "Check whether the proposed approach adds a service, API, package or recurring cost.", "Reject paid dependencies and document a local or manual fallback.", "Define tests for desktop, mobile, errors and data persistence.", "Record risks and keep production changes behind explicit owner approval."],
    deliverables: ["Implementation brief", "Zero-cost dependency review", "Test and rollback checklist"],
  },
};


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
      task && typeof task.id === "string" && task.id.trim().length > 0 && task.id.length <= 100 &&
      typeof task.title === "string" && task.title.trim().length > 0 && task.title.length <= 140 &&
      teams.includes(task.team) && statuses.includes(task.status) &&
      typeof task.createdAt === "string" && Number.isFinite(Date.parse(task.createdAt)) &&
      (task.approval === undefined || approvals.includes(task.approval)) &&
      (task.executionStage === undefined || executionStages.includes(task.executionStage)) &&
      (task.evidence === undefined || (typeof task.evidence === "string" && task.evidence.length <= 4000))
    ).map((task) => ({ ...task, approval: task.approval ?? "Not requested", executionStage: task.executionStage ?? "Not prepared", evidence: task.evidence ?? "" }));
  } catch { return []; }
}
function parseActivity(serialized: string): ActivityEntry[] {
  try {
    const value: unknown = JSON.parse(serialized);
    if (!Array.isArray(value)) return [];
    return value.filter((entry): entry is ActivityEntry =>
      entry && typeof entry.id === "string" && entry.id.trim().length > 0 && entry.id.length <= 100 &&
      typeof entry.taskTitle === "string" && entry.taskTitle.trim().length > 0 && entry.taskTitle.length <= 140 &&
      typeof entry.action === "string" && entry.action.trim().length > 0 && entry.action.length <= 120 &&
      typeof entry.at === "string" && Number.isFinite(Date.parse(entry.at))
    ).slice(0, 50);
  } catch { return []; }
}
function writeStorage(key: string, eventName: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(eventName));
    return true;
  } catch {
    // Browser storage can be unavailable or full; callers must not claim the write succeeded.
    return false;
  }
}
function restoreBackupStorage(tasks: OfficeTask[], activity: ActivityEntry[]): boolean {
  const previousTasks = readStorage(STORAGE_KEY);
  const previousActivity = readStorage(ACTIVITY_KEY);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    window.localStorage.setItem(ACTIVITY_KEY, JSON.stringify(activity));
  } catch {
    // Roll back the first write if the second key cannot be restored.
    try { window.localStorage.setItem(STORAGE_KEY, previousTasks); } catch { /* Storage may be unavailable. */ }
    try { window.localStorage.setItem(ACTIVITY_KEY, previousActivity); } catch { /* Preserve the original failure. */ }
    return false;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  window.dispatchEvent(new Event(ACTIVITY_EVENT));
  return true;
}
function recordActivity(taskTitle: string, action: string): boolean {
  const current = parseActivity(readStorage(ACTIVITY_KEY));
  const entry: ActivityEntry = {
    id: `event-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    taskTitle,
    action,
    at: new Date().toISOString(),
  };
  return writeStorage(ACTIVITY_KEY, ACTIVITY_EVENT, [entry, ...current].slice(0, 50));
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
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [taskSearch, setTaskSearch] = useState("");
  const [backupMessage, setBackupMessage] = useState("");
  const [briefMessage, setBriefMessage] = useState("");
  const [taskMessage, setTaskMessage] = useState("");
  const [evidenceDrafts, setEvidenceDrafts] = useState<Record<string, string>>({});

  function saveTasks(next: OfficeTask[]): boolean { return writeStorage(STORAGE_KEY, CHANGE_EVENT, next); }
  function saveTaskChange(next: OfficeTask[], taskTitle: string, action: string): boolean {
    if (!saveTasks(next)) {
      setTaskMessage("Change could not be saved. Browser storage may be full or unavailable; no activity was recorded.");
      return false;
    }
    setTaskMessage(recordActivity(taskTitle, action)
      ? ""
      : "Task change was saved, but its activity entry could not be saved because browser storage is unavailable.");
    return true;
  }
  function prepareWorkBrief(task: OfficeTask) {
    const playbook = teamPlaybooks[task.team];
    if (!playbook) return;
    let stageSaved = true;
    if (!task.executionStage || task.executionStage === "Not prepared") {
      stageSaved = saveTasks(tasks.map((item) => item.id === task.id ? { ...item, executionStage: "Brief prepared" } : item));
      if (!stageSaved) {
        setTaskMessage("The brief can be downloaded, but its prepared status could not be saved in this browser.");
      }
    }
    const cleanTitle = task.title.replaceAll(String.fromCharCode(10), " ").replaceAll(String.fromCharCode(13), " ").trim();
    const lines = [
      "# ORVANIA Specialist Work Brief",
      "",
      "- Task: " + cleanTitle,
      "- Assigned team: " + task.team,
      "- Task status: " + task.status,
      "- Created: " + task.createdAt,
      "- Brief generated: " + new Date().toISOString(),
      "- Execution mode: Local, owner-controlled hand-off",
      "- Cost rule: Zero additional cost",
      "",
      "## Mission",
      playbook.mission,
      "",
      "## Required work",
      ...playbook.steps.map((step, index) => String(index + 1) + ". " + step),
      "",
      "## Expected deliverables",
      ...playbook.deliverables.map((item) => "- " + item),
      "",
      "## Non-negotiable safeguards",
      "- No paid AI API, subscription, credits, premium runtime or automatic upgrade.",
      "- No external service is required to prepare or read this brief.",
      "- Do not upload unpublished manuscripts, credentials or private author data to public services.",
      "- Do not claim work was executed, tested or deployed without verifiable evidence.",
      "- Ask the owner before spending money, publishing, changing production, or taking irreversible action.",
      "- If the work cannot be completed safely at zero additional cost, stop and report the limitation with a manual/local fallback.",
      "",
      "## Completion report",
      "- Files or records changed:",
      "- Checks performed and evidence:",
      "- Tests and exact results:",
      "- Risks or blockers:",
      "- Owner decision required:",
      "",
      "This Markdown brief was generated in the browser. No AI service or network upload is used by this local export.",
      "",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "orvania-agent-brief-" + task.id.replace(/[^a-zA-Z0-9_-]/g, "") + ".md";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBriefMessage("Local work brief prepared for " + task.team + ". No agent was started automatically.");
    const activitySaved = recordActivity(task.title, "Local specialist work brief prepared");
    if (!activitySaved) {
      setTaskMessage(stageSaved
        ? "The work brief was downloaded, but its activity entry could not be saved because browser storage is unavailable."
        : "The work brief was downloaded, but its prepared status and activity entry could not be saved because browser storage is unavailable.");
    }
  }

  function markHandedOff(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.executionStage !== "Brief prepared") return;
    saveTaskChange(tasks.map((item) => item.id === id ? { ...item, executionStage: "Handed off" } : item), task.title, "Owner recorded hand-off (no agent execution implied)");
  }

  function saveEvidence(id: string) {
    const task = tasks.find((item) => item.id === id);
    const evidence = (evidenceDrafts[id] ?? task?.evidence ?? "").trim();
    if (!task || task.executionStage !== "Handed off" || !evidence) return;
    if (!saveTaskChange(tasks.map((item) => item.id === id ? { ...item, evidence, executionStage: "Evidence recorded" } : item), task.title, "Owner recorded completion evidence")) return;
    setEvidenceDrafts((current) => ({ ...current, [id]: evidence }));
  }

  function verifyEvidence(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.executionStage !== "Evidence recorded" || !task.evidence?.trim()) return;
    saveTaskChange(tasks.map((item) => item.id === id ? { ...item, executionStage: "Verified" } : item), task.title, "Owner verified submitted evidence");
  }


  function exportBackup() {
    const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), tasks, activity }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orvania-agent-office-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    anchor.click();
    // Keep the object URL alive long enough for the browser to begin the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      const taskIds = restoredTasks.map((task) => task.id);
      const activityIds = restoredActivity.map((entry) => entry.id);
      if (new Set(taskIds).size !== taskIds.length || new Set(activityIds).size !== activityIds.length) {
        throw new Error("Backup contains duplicate record IDs");
      }
      if (!restoreBackupStorage(restoredTasks, restoredActivity)) {
        throw new Error("Browser storage could not save the complete backup");
      }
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
      executionStage: "Not prepared",
      evidence: "",
      createdAt: new Date().toISOString(),
    };
    if (!saveTasks([task, ...tasks])) {
      setTaskMessage("Task could not be saved. Browser storage may be full or unavailable; no activity was recorded.");
      return;
    }
    setTaskMessage(recordActivity(task.title, "Task created")
      ? ""
      : "Task was saved, but its activity entry could not be saved because browser storage is unavailable.");
    setTitle("");
  }

  function updateStatus(id: string, status: TaskStatus) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.status === status) return;
    saveTaskChange(tasks.map((item) => item.id === id ? { ...item, status } : item), task.title, `Status changed to ${status}`);
  }

  function requestApproval(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.approval === "Pending") return;
    saveTaskChange(tasks.map((item) => item.id === id ? { ...item, approval: "Pending" } : item), task.title, "Approval requested");
  }

  function decideApproval(id: string, decision: "Approved" | "Changes requested") {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.approval !== "Pending") return;
    saveTaskChange(tasks.map((item) => item.id === id ? { ...item, approval: decision } : item), task.title, decision);
  }

  function removeTask(id: string) {
    const task = tasks.find((item) => item.id === id);
    if (!task) return;
    saveTaskChange(tasks.filter((item) => item.id !== id), task.title, "Task removed");
  }

  const done = tasks.filter((task) => task.status === "Done").length;
  const active = tasks.filter((task) => task.status === "In progress").length;
  const statusCounts = statuses.map((status) => ({ status, count: tasks.filter((task) => task.status === status).length }));
  const hasActiveFilters = teamFilter !== "All teams" || statusFilter !== "All statuses" || taskSearch.trim().length > 0;
  const filteredTasks = tasks.filter((task) =>
    (teamFilter === "All teams" || task.team === teamFilter) &&
    (statusFilter === "All statuses" || task.status === statusFilter) &&
    task.title.toLocaleLowerCase().includes(taskSearch.trim().toLocaleLowerCase())
  );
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
      <div className="office-task-status-totals" role="region" aria-label="Task status totals" aria-live="polite">
        {statusCounts.map(({ status, count }) => <div key={status}><span>{status}</span><strong>{count}</strong></div>)}
      </div>
      <div className="office-backup-tools">
        <div>
          <button className="office-task-action" type="button" onClick={exportBackup}>Export local backup</button>
          <button className="office-task-action office-task-action-secondary" type="button" onClick={() => document.getElementById("office-backup-file")?.click()}>Restore backup</button>
          <input id="office-backup-file" type="file" accept="application/json,.json" onChange={importBackup} hidden />
        </div>
        <span role="status" aria-live="polite">{backupMessage || "Backups stay on this device unless you choose to move the file."}</span>
        <span role="status" aria-live="polite">{briefMessage}</span>
        <span role="status" aria-live="polite">{taskMessage}</span>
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
        <label>Show status<select aria-label="Filter tasks by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
        <label>Search tasks<input aria-label="Search tasks" type="search" value={taskSearch} onChange={(event) => setTaskSearch(event.target.value)} maxLength={140} placeholder="Search task titles" /></label>
        <span>{filteredTasks.length} visible of {tasks.length}</span>
        <button className="office-task-action office-task-action-secondary" type="button" onClick={() => { setTeamFilter("All teams"); setStatusFilter("All statuses"); setTaskSearch(""); }} disabled={!hasActiveFilters}>Clear task filters</button>
      </div>
      <div className="office-task-list" aria-label="Assigned tasks">
        {filteredTasks.length === 0 ? <div className="office-task-empty"><strong>{tasks.length === 0 ? "No tasks assigned yet." : "No tasks match your search and filters."}</strong><span>{tasks.length === 0 ? "Add a task above and assign it to a specialist team." : "Adjust the search or filters to see more tasks."}</span></div> : filteredTasks.map((task) => (
          <article className="office-task-card" key={task.id} aria-label={`Task: ${task.title}`}>
            <div className="office-task-card-copy">
              <strong>{task.title}</strong>
              <span>{task.team} · Added {new Date(task.createdAt).toLocaleDateString()}</span>
              <span className="office-task-approval-state">Approval: {task.approval ?? "Not requested"}</span>
              <span className="office-task-approval-state">Execution: {task.executionStage ?? "Not prepared"}</span>
              {(task.executionStage === "Handed off" || task.executionStage === "Evidence recorded" || task.executionStage === "Verified") && <div className="office-task-evidence">
                <label>Evidence or completion notes<textarea aria-label="Evidence or completion notes" readOnly={task.executionStage !== "Handed off"} value={evidenceDrafts[task.id] ?? task.evidence ?? ""} onChange={(event) => setEvidenceDrafts((current) => ({ ...current, [task.id]: event.target.value }))} rows={3} maxLength={4000} placeholder="Record the exact test result, file, link or observed outcome." /></label>
                {task.executionStage === "Handed off" && <button className="office-task-action" type="button" onClick={() => saveEvidence(task.id)} disabled={!(evidenceDrafts[task.id] ?? task.evidence ?? "").trim()}>Save evidence</button>}
                {task.executionStage === "Evidence recorded" && <button className="office-task-action" type="button" onClick={() => verifyEvidence(task.id)}>Verify evidence</button>}
                {task.executionStage === "Verified" && <span>Evidence marked verified by the owner in this browser.</span>}
              </div>}
            </div>
            <label className="office-task-status-label">Status<select aria-label="Task status" value={task.status} onChange={(event) => updateStatus(task.id, event.target.value as TaskStatus)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
            <div className="office-task-actions">
              {task.approval !== "Pending" && task.approval !== "Approved" && <button className="office-task-action" type="button" onClick={() => requestApproval(task.id)}>Request approval</button>}
              <button className="office-task-action office-task-action-secondary" type="button" onClick={() => prepareWorkBrief(task)}>Prepare work brief</button>
              {task.executionStage === "Brief prepared" && <button className="office-task-action" type="button" onClick={() => markHandedOff(task.id)}>Mark handed off</button>}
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
