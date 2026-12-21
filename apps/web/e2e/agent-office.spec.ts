import { expect, test } from "@playwright/test";

test("Agent Office shows the management teams and honest operational states", async ({ page }) => {
  await page.goto("/office");
  await expect(page.getByRole("heading", { name: /Agent Office/i })).toBeVisible();
  await expect(page.getByText("Human approval required", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Publishing Operations" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quality & Release" })).toBeVisible();
  await expect(page.locator(".office-honesty")).toContainText("No agents are running live in this preview.");
});

test("Agent Office links to the actual author tools and release review", async ({ page }) => {
  await page.goto("/office");
  await expect(page.getByRole("link", { name: /Manuscript Doctor/i })).toHaveAttribute("href", "/author/manuscript-doctor");
  await expect(page.locator(`a[href="/author/readiness"]`).first()).toBeVisible();
  await expect(page.locator(`a[href="/author"]`).first()).toBeVisible();
});

test("Agent Office lets the owner create, assign and update a work item", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Review sample reader release checks");
  await page.getByLabel("Assign team").selectOption("Quality & Release");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("article", { name: /Review sample reader release checks/ });
  await expect(task).toBeVisible();
  await expect(task).toContainText("Quality & Release");
  await task.getByLabel("Task status").selectOption("In progress");
  await expect(task.getByLabel("Task status")).toHaveValue("In progress");
});

test("Agent Office work items persist in this browser and can be removed", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Prepare reader portal checklist");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.reload();
  await expect(page.getByRole("article", { name: /Prepare reader portal checklist/ })).toBeVisible();
  await page.getByRole("article", { name: /Prepare reader portal checklist/ }).getByRole("button", { name: "Remove task" }).click();
  await expect(page.getByRole("article", { name: /Prepare reader portal checklist/ })).toHaveCount(0);
});

test("Agent Office shows workload per team and filters the assigned queue", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Audit manuscript release");
  await page.getByLabel("Assign team").selectOption("Quality & Release");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel("Task title").fill("Prepare mood discovery review");
  await page.getByLabel("Assign team").selectOption("Reader Experience");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("region", { name: "Team workload" }).getByText("Quality & Release")).toBeVisible();
  await expect(page.getByRole("region", { name: "Team workload" }).getByText("1 task", { exact: true })).toHaveCount(2);
  await page.getByLabel("Filter tasks by team").selectOption("Quality & Release");
  await expect(page.getByRole("article", { name: /Audit manuscript release/ })).toBeVisible();
  await expect(page.getByRole("article", { name: /Prepare mood discovery review/ })).toHaveCount(0);
});

test("Agent Office routes work to approval queue and records decisions in activity history", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Approve final reader release checklist");
  await page.getByLabel("Assign team").selectOption("Quality & Release");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("article", { name: /Approve final reader release checklist/ });
  await task.getByRole("button", { name: "Request approval" }).click();
  const approvals = page.getByRole("region", { name: "Approval queue" });
  await expect(approvals.getByText("Approve final reader release checklist")).toBeVisible();
  await approvals.getByRole("button", { name: "Approve" }).click();
  await expect(approvals.getByText("No approvals waiting.", { exact: true })).toBeVisible();
  await expect(task.getByText("Approval: Approved", { exact: true })).toBeVisible();
  const history = page.getByRole("region", { name: "Activity history" });
  await expect(history.getByText(/Task created/)).toBeVisible();
  await expect(history.getByText(/Approval requested/)).toBeVisible();
  await expect(history.getByText(/Approved/)).toBeVisible();
});

test("Agent Office lets the owner request changes on a pending approval", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Review publishing metadata");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("article", { name: /Review publishing metadata/ });
  await task.getByRole("button", { name: "Request approval" }).click();
  const approvals = page.getByRole("region", { name: "Approval queue" });
  await approvals.getByRole("button", { name: "Request changes" }).click();
  await expect(task.getByText("Approval: Changes requested", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Activity history" }).getByText(/Changes requested/)).toBeVisible();
});


test("Agent Office exports a local backup of tasks and activity", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Backup the publishing queue");
  await page.getByRole("button", { name: "Add task" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export local backup" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/orvania-agent-office-backup.*\.json/);
});

test("Agent Office restores tasks from a validated local backup", async ({ page }) => {
  await page.goto("/office");
  await page.locator("#office-backup-file").setInputFiles({
    name: "orvania-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [{
        id: "restored-task-1",
        title: "Restored release verification",
        team: "Quality & Release",
        status: "Queued",
        approval: "Not requested",
        createdAt: "2026-12-21T08:00:00.000Z"
      }],
      activity: []
    }))
  });
  const restoredTask = page.getByRole("article", { name: /Restored release verification/ });
  await expect(restoredTask).toBeVisible();
  await expect(restoredTask.getByText("Execution: Not prepared", { exact: true })).toBeVisible();
  await expect(page.getByText(/Backup restored/)).toBeVisible();
});

test("Every Agent Office workbench destination resolves to a real page", async ({ page }) => {
  await page.goto("/office");
  const links = page.locator(".office-work-list a");
  const destinations = await links.evaluateAll((anchors) =>
    anchors.map((anchor) => (anchor as HTMLAnchorElement).getAttribute("href"))
  );
  expect(destinations).toHaveLength(12);
  for (const destination of destinations) {
    expect(destination, "workbench links must use an internal destination").toMatch(/^\//);
    const response = await page.request.get(new URL(destination!, page.url()).toString());
    expect(response.status(), `Expected ${destination} to resolve`).toBe(200);
  }
});

test("Agent Office creates a zero-cost local work brief for the assigned specialist", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Review Hindi ebook metadata");
  await page.getByLabel("Assign team").selectOption("Publishing Operations");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("article", { name: /Review Hindi ebook metadata/ });
  const downloadPromise = page.waitForEvent("download");
  await task.getByRole("button", { name: "Prepare work brief" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain("orvania-agent-brief-");
  expect(download.suggestedFilename().endsWith(".md")).toBeTruthy();
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const { readFile } = await import("node:fs/promises");
  const brief = await readFile(filePath!, "utf8");
  expect(brief).toContain("Review Hindi ebook metadata");
  expect(brief).toContain("Publishing Operations");
  expect(brief).toContain("Zero additional cost");
  expect(brief).toContain("No AI service or network upload is used by this local export");
});


test("Agent Office tracks hand-off evidence and only marks work verified after evidence is recorded", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Verify mobile release evidence");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("article", { name: /Verify mobile release evidence/ });
  await expect(task.getByText("Execution: Not prepared", { exact: true })).toBeVisible();
  await task.getByRole("button", { name: "Prepare work brief" }).click();
  await expect(task.getByText("Execution: Brief prepared", { exact: true })).toBeVisible();
  await task.getByRole("button", { name: "Mark handed off" }).click();
  await expect(task.getByText("Execution: Handed off", { exact: true })).toBeVisible();
  await task.getByLabel("Evidence or completion notes").fill("Playwright run 2334 passed; mobile route returned HTTP 200.");
  await task.getByRole("button", { name: "Save evidence" }).click();
  await expect(task.getByText("Execution: Evidence recorded", { exact: true })).toBeVisible();
  await task.getByRole("button", { name: "Verify evidence" }).click();
  await expect(task.getByText("Execution: Verified", { exact: true })).toBeVisible();
  await expect(task.getByLabel("Evidence or completion notes")).toHaveAttribute("readonly", "");
  const downloadPromise = page.waitForEvent("download");
  await task.getByRole("button", { name: "Prepare work brief" }).click();
  await downloadPromise;
  await expect(task.getByText("Execution: Verified", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("article", { name: /Verify mobile release evidence/ }).getByText("Execution: Verified", { exact: true })).toBeVisible();
});


test("Agent Office rejects an invalid backup without replacing existing tasks", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Keep existing verified queue");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.locator("#office-backup-file").setInputFiles({
    name: "invalid-office-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [{ id: "broken", title: "Invalid task", team: "Unknown team", status: "Queued", createdAt: "not-a-date" }],
      activity: []
    }))
  });
  await expect(page.getByRole("article", { name: /Keep existing verified queue/ })).toBeVisible();
  await expect(page.getByText(/Backup could not be restored/)).toBeVisible();
});

test("Agent Office backup round-trip preserves verified evidence and activity history", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Preserve verified publishing evidence");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("article", { name: /Preserve verified publishing evidence/ });
  await task.getByRole("button", { name: "Prepare work brief" }).click();
  await task.getByRole("button", { name: "Mark handed off" }).click();
  await task.getByLabel("Evidence or completion notes").fill("CI run 44 passed; release checklist reviewed.");
  await task.getByRole("button", { name: "Save evidence" }).click();
  await task.getByRole("button", { name: "Verify evidence" }).click();
  await expect(task.getByText("Execution: Verified", { exact: true })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export local backup" }).click();
  const download = await downloadPromise;
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  const { readFile } = await import("node:fs/promises");
  const backup = await readFile(filePath!, "utf8");
  const payload = JSON.parse(backup);
  expect(payload.version).toBe(1);
  expect(payload.tasks[0].executionStage).toBe("Verified");
  expect(payload.tasks[0].evidence).toBe("CI run 44 passed; release checklist reviewed.");
  expect(payload.activity.some((entry: { action: string }) => entry.action === "Owner verified submitted evidence")).toBeTruthy();

  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await page.locator("#office-backup-file").setInputFiles({
    name: "verified-office-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(backup),
  });
  const restored = page.getByRole("article", { name: /Preserve verified publishing evidence/ });
  await expect(restored.getByText("Execution: Verified", { exact: true })).toBeVisible();
  await expect(restored.getByLabel("Evidence or completion notes")).toHaveValue("CI run 44 passed; release checklist reviewed.");
  await expect(page.getByRole("region", { name: "Activity history" }).getByText(/Owner verified submitted evidence/)).toBeVisible();
});

test("Agent Office keeps the existing backup intact when browser storage fails during restore", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Keep current task after storage failure");
  await page.getByRole("button", { name: "Add task" }).click();

  await page.evaluate(() => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "orvania.agent-office.activity.v1") {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      }
      return originalSetItem.call(this, key, value);
    };
  });

  await page.locator("#office-backup-file").setInputFiles({
    name: "replacement-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [{
        id: "replacement-task",
        title: "Do not partially restore this task",
        team: "Quality & Release",
        status: "Queued",
        approval: "Not requested",
        createdAt: "2026-12-21T08:00:00.000Z"
      }],
      activity: []
    }))
  });

  await expect(page.getByRole("article", { name: /Keep current task after storage failure/ })).toBeVisible();
  await expect(page.getByRole("article", { name: /Do not partially restore this task/ })).toHaveCount(0);
  await expect(page.getByText(/could not be restored/i)).toBeVisible();
});


test("Agent Office rejects backup records with invalid timestamps", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Keep valid queue during timestamp validation");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.locator("#office-backup-file").setInputFiles({
    name: "invalid-timestamps.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [{
        id: "invalid-date-task",
        title: "Task with invalid creation date",
        team: "Quality & Release",
        status: "Queued",
        approval: "Not requested",
        createdAt: "not-a-date"
      }],
      activity: []
    }))
  });
  await expect(page.getByRole("article", { name: /Keep valid queue during timestamp validation/ })).toBeVisible();
  await expect(page.getByRole("article", { name: /Task with invalid creation date/ })).toHaveCount(0);
  await expect(page.getByText(/Backup could not be restored/)).toBeVisible();
});


test("Agent Office rejects backup activity with invalid timestamps", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Keep queue when activity timestamp is invalid");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.locator("#office-backup-file").setInputFiles({
    name: "invalid-activity-timestamp.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [],
      activity: [{
        id: "invalid-activity-date",
        taskTitle: "Invalid activity date",
        action: "Imported",
        at: "not-a-date"
      }]
    }))
  });
  await expect(page.getByRole("article", { name: /Keep queue when activity timestamp is invalid/ })).toBeVisible();
  await expect(page.getByText(/Backup could not be restored/)).toBeVisible();
});


test("Agent Office rejects backups containing duplicate task or activity IDs", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Preserve queue with unique IDs");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.locator("#office-backup-file").setInputFiles({
    name: "duplicate-record-ids.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [
        { id: "duplicate-task", title: "First duplicate", team: "Quality & Release", status: "Queued", createdAt: "2026-12-21T08:00:00.000Z" },
        { id: "duplicate-task", title: "Second duplicate", team: "Reader Experience", status: "Queued", createdAt: "2026-12-21T08:01:00.000Z" }
      ],
      activity: [
        { id: "duplicate-event", taskTitle: "First event", action: "Created", at: "2026-12-21T08:00:00.000Z" },
        { id: "duplicate-event", taskTitle: "Second event", action: "Updated", at: "2026-12-21T08:01:00.000Z" }
      ]
    }))
  });
  await expect(page.getByRole("article", { name: /Preserve queue with unique IDs/ })).toBeVisible();
  await expect(page.getByRole("article", { name: /First duplicate|Second duplicate/ })).toHaveCount(0);
  await expect(page.getByText(/Backup could not be restored/)).toBeVisible();
});


test("Agent Office reports task-save failures without recording false activity", async ({ page }) => {
  await page.goto("/office");
  await page.evaluate(() => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "orvania.agent-office.tasks.v1") {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      }
      return originalSetItem.call(this, key, value);
    };
  });
  await page.getByLabel("Task title").fill("Task that cannot be saved");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("article", { name: /Task that cannot be saved/ })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Activity history" }).getByText(/Task created/)).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: /could not be saved/i })).toBeVisible();
});


test("Agent Office does not report status, approval or removal changes when task storage fails", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Keep task state when storage fails");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("article", { name: /Keep task state when storage fails/ });
  await page.evaluate(() => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "orvania.agent-office.tasks.v1") {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      }
      return originalSetItem.call(this, key, value);
    };
  });
  await task.getByLabel("Task status").selectOption("In progress");
  await expect(task.getByLabel("Task status")).toHaveValue("Queued");
  await task.getByRole("button", { name: "Request approval" }).click();
  await expect(task.getByText("Approval: Not requested", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Approval queue" }).getByText("No approvals waiting.", { exact: true })).toBeVisible();
  await task.getByRole("button", { name: "Remove task" }).click();
  await expect(task).toBeVisible();
  const history = page.getByRole("region", { name: "Activity history" });
  await expect(history.getByText(/Status changed to In progress/)).toHaveCount(0);
  await expect(history.getByText(/Approval requested/)).toHaveCount(0);
  await expect(history.getByText(/Task removed/)).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: /could not be saved/i })).toBeVisible();
});


test("Agent Office warns when a prepared work brief cannot be recorded in activity history", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Prepare brief while activity storage is unavailable");
  await page.getByRole("button", { name: "Add task" }).click();
  const task = page.getByRole("article", { name: /Prepare brief while activity storage is unavailable/ });
  await page.evaluate(() => {
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === "orvania.agent-office.activity.v1") {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      }
      return originalSetItem.call(this, key, value);
    };
  });
  const downloadPromise = page.waitForEvent("download");
  await task.getByRole("button", { name: "Prepare work brief" }).click();
  await downloadPromise;
  await expect(task.getByText("Execution: Brief prepared", { exact: true })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /activity entry could not be saved/i })).toBeVisible();
  await expect(page.getByRole("region", { name: "Activity history" }).getByText(/Local specialist work brief prepared/)).toHaveCount(0);
});


test("Agent Office rejects imported tasks with blank IDs or titles and oversized titles", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Keep queue when task fields are invalid");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.locator("#office-backup-file").setInputFiles({
    name: "invalid-task-fields.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [
        { id: "", title: "Missing ID", team: "Quality & Release", status: "Queued", createdAt: "2026-12-21T08:00:00.000Z" },
        { id: "blank-title", title: "   ", team: "Reader Experience", status: "Queued", createdAt: "2026-12-21T08:01:00.000Z" },
        { id: "long-title", title: "x".repeat(141), team: "Publishing Operations", status: "Queued", createdAt: "2026-12-21T08:02:00.000Z" }
      ],
      activity: []
    }))
  });
  await expect(page.getByRole("article", { name: /Keep queue when task fields are invalid/ })).toBeVisible();
  await expect(page.getByRole("article", { name: /Missing ID|blank-title|long-title/ })).toHaveCount(0);
  await expect(page.getByText(/Backup could not be restored/)).toBeVisible();
});


test("Agent Office rejects imported activity with blank or oversized text fields", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Keep queue when activity fields are invalid");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.locator("#office-backup-file").setInputFiles({
    name: "invalid-activity-fields.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [],
      activity: [
        { id: "blank-title", taskTitle: "   ", action: "Imported", at: "2026-12-21T08:00:00.000Z" },
        { id: "blank-action", taskTitle: "Valid title", action: "  ", at: "2026-12-21T08:01:00.000Z" },
        { id: "long-title", taskTitle: "x".repeat(141), action: "Imported", at: "2026-12-21T08:02:00.000Z" },
        { id: "long-action", taskTitle: "Valid title", action: "x".repeat(121), at: "2026-12-21T08:03:00.000Z" }
      ]
    }))
  });
  await expect(page.getByRole("article", { name: /Keep queue when activity fields are invalid/ })).toBeVisible();
  await expect(page.getByText(/Backup could not be restored/)).toBeVisible();
});


test("Agent Office filters the task queue by status and searches task titles", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Prepare Hindi ebook metadata");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel("Task title").fill("Review mobile reader journey");
  await page.getByRole("button", { name: "Add task" }).click();

  const metadataTask = page.getByRole("article", { name: /Prepare Hindi ebook metadata/ });
  await metadataTask.getByLabel("Task status").selectOption("In progress");

  await page.getByLabel("Filter tasks by status").selectOption("In progress");
  await expect(metadataTask).toBeVisible();
  await expect(page.getByRole("article", { name: /Review mobile reader journey/ })).toHaveCount(0);

  await page.getByLabel("Search tasks").fill("Hindi ebook");
  await expect(metadataTask).toBeVisible();
  await page.getByLabel("Search tasks").fill("not a matching title");
  await expect(metadataTask).toHaveCount(0);
  await expect(page.getByText("No tasks match your search and filters.")).toBeVisible();
});


test("Agent Office rejects imported task IDs and evidence beyond safe field limits", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Keep queue when imported task limits are exceeded");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.locator("#office-backup-file").setInputFiles({
    name: "oversized-task-fields.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 1,
      tasks: [
        { id: "i".repeat(101), title: "Oversized task ID", team: "Quality & Release", status: "Queued", createdAt: "2026-12-21T08:00:00.000Z" },
        { id: "oversized-evidence", title: "Oversized evidence", team: "Reader Experience", status: "Queued", evidence: "e".repeat(4001), createdAt: "2026-12-21T08:01:00.000Z" }
      ],
      activity: []
    }))
  });
  await expect(page.getByRole("article", { name: /Keep queue when imported task limits are exceeded/ })).toBeVisible();
  await expect(page.getByText(/Backup could not be restored/)).toBeVisible();
});


test("Agent Office shows per-status task totals and can clear all active filters", async ({ page }) => {
  await page.goto("/office");
  await page.getByLabel("Task title").fill("Queued publishing task");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel("Task title").fill("Active quality task");
  await page.getByLabel("Assign team").selectOption("Quality & Release");
  await page.getByRole("button", { name: "Add task" }).click();
  const activeTask = page.getByRole("article", { name: /Active quality task/ });
  await activeTask.getByLabel("Task status").selectOption("In progress");
  await expect(page.getByRole("region", { name: "Task status totals" })).toContainText("Queued");
  await expect(page.getByRole("region", { name: "Task status totals" })).toContainText("1");
  await page.getByLabel("Filter tasks by team").selectOption("Quality & Release");
  await page.getByLabel("Filter tasks by status").selectOption("In progress");
  await page.getByLabel("Search tasks").fill("Active quality");
  await expect(activeTask).toBeVisible();
  await page.getByRole("button", { name: "Clear task filters" }).click();
  await expect(page.getByLabel("Filter tasks by team")).toHaveValue("All teams");
  await expect(page.getByLabel("Filter tasks by status")).toHaveValue("All statuses");
  await expect(page.getByLabel("Search tasks")).toHaveValue("");
  await expect(page.getByRole("article", { name: /Queued publishing task/ })).toBeVisible();
  await expect(activeTask).toBeVisible();
});
