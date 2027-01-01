const $ = (selector) => document.querySelector(selector);

let agents = [];
let allTasks = [];
let toastTimer;

const agentIcons = ["⌁", "◫", "✎", "♫", "▧", "▶", "✓", "↗"];
const agentColors = ["violet", "blue", "pink", "teal", "orange", "indigo", "green", "gold"];
const statusLabels = {
  queued: "Queued",
  "in-progress": "In progress",
  review: "Review",
  approved: "Approved",
  done: "Done",
  cancelled: "Cancelled"
};

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : {};

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function showToast(message, type = "success") {
  const toast = $("#toast");
  toast.textContent = message;
  toast.className = `toast visible ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3200);
}

function renderAgents() {
  $("#agentCount").textContent = agents.length;
  $("#agentGrid").innerHTML = agents.map((agent, index) => `
    <article class="agent-card">
      <div class="agent-card-top">
        <div class="agent-avatar ${agentColors[index % agentColors.length]}">${agentIcons[index % agentIcons.length]}</div>
        <span class="agent-number">AGENT 0${index + 1}</span>
      </div>
      <h3>${escapeHtml(agent.name)}</h3>
      <span class="agent-role">${escapeHtml(agent.role)}</span>
      <p>${escapeHtml(agent.description)}</p>
      <div class="agent-card-bottom"><span><i></i> Specialist</span><span class="agent-arrow">↗</span></div>
    </article>
  `).join("");

  $("#agentSelect").innerHTML = agents.map((agent) =>
    `<option value="${escapeHtml(agent.id)}">${escapeHtml(agent.name)} — ${escapeHtml(agent.role)}</option>`
  ).join("");
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "তারিখ পাওয়া যায়নি";
  return date.toLocaleString("bn-BD", {
    day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit"
  });
}

function renderTasks() {
  const query = ($("#taskSearch")?.value || "").trim().toLocaleLowerCase();
  const filtered = allTasks.filter((task) =>
    [task.title, task.agentName, task.platform, task.brief]
      .some((value) => String(value || "").toLocaleLowerCase().includes(query))
  );

  $("#taskCount").textContent = allTasks.length;
  $("#activeCount").textContent = allTasks.filter((task) =>
    ["in-progress", "review"].includes(task.status)
  ).length;
  $("#taskSummary").textContent = query
    ? `${filtered.length}টি ফলাফল`
    : `${allTasks.length}টি Task`;

  if (!filtered.length) {
    $("#taskList").innerHTML = `<div class="empty-state"><span>⌕</span><b>${query ? "কোনো Task পাওয়া যায়নি" : "এখনো কোনো কাজ দেওয়া হয়নি"}</b><p>${query ? "অন্য কোনো শব্দ দিয়ে খুঁজে দেখো।" : "উপরের ফর্ম থেকে প্রথম কাজটি জমা দাও।"}</p></div>`;
    return;
  }

  $("#taskList").innerHTML = filtered.map((task) => `
    <article class="task-row">
      <div class="task-main">
        <div class="task-title-line"><b>${escapeHtml(task.title)}</b><span class="status-badge status-${escapeHtml(task.status)}">${escapeHtml(statusLabels[task.status] || task.status)}</span></div>
        <div class="task-meta"><span>◈ ${escapeHtml(task.agentName)}</span><span>▣ ${escapeHtml(task.platform)}</span><span>◷ ${escapeHtml(formatDate(task.createdAt))}</span></div>
        <p class="task-note">${escapeHtml(task.note || task.brief || "")}</p>
      </div>
      <label class="status-control"><span>Update status</span><select aria-label="Update task status" data-task-id="${escapeHtml(task.id)}">${Object.entries(statusLabels).map(([value, label]) =>
        `<option value="${value}" ${task.status === value ? "selected" : ""}>${label}</option>`
      ).join("")}</select></label>
    </article>
  `).join("");
}

async function loadAgents() {
  agents = await api("/api/agents");
  renderAgents();
}

async function loadTasks() {
  allTasks = await api("/api/tasks");
  renderTasks();
}

async function loadSystemStatus() {
  try {
    const result = await api("/api/tools/ffmpeg");
    $("#ffmpegState").textContent = result.installed ? "Ready" : "Missing";
    $("#ffmpegNote").textContent = result.installed ? result.version : "ইনস্টল প্রয়োজন";
  } catch {
    $("#ffmpegState").textContent = "Error";
    $("#ffmpegNote").textContent = "Server পরীক্ষা করো";
  }
}

$("#taskForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const formData = Object.fromEntries(new FormData(form).entries());

  button.disabled = true;
  button.innerHTML = '<span class="button-spinner"></span> সংরক্ষণ হচ্ছে…';
  $("#formMessage").textContent = "তোমার কাজটি সংরক্ষণ করা হচ্ছে…";

  try {
    await api("/api/tasks", {
      method: "POST",
      body: JSON.stringify(formData)
    });
    form.reset();
    $("#formMessage").textContent = "কাজটি সফলভাবে Task Board-এ সংরক্ষিত হয়েছে।";
    await loadTasks();
    showToast("নতুন Task সফলভাবে জমা হয়েছে।");
  } catch (error) {
    $("#formMessage").textContent = error.message;
    showToast(error.message, "error");
  } finally {
    button.disabled = false;
    button.innerHTML = "<span>＋</span> Agent-কে কাজ দাও";
  }
});

$("#taskList").addEventListener("change", async (event) => {
  const select = event.target.closest("select[data-task-id]");
  if (!select) return;

  const taskId = select.dataset.taskId;
  select.disabled = true;
  try {
    await api(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      body: JSON.stringify({ status: select.value })
    });
    await loadTasks();
    showToast("Task-এর status আপডেট হয়েছে।");
  } catch (error) {
    showToast(error.message, "error");
    await loadTasks();
  }
});

$("#refreshBtn").addEventListener("click", async () => {
  const button = $("#refreshBtn");
  button.disabled = true;
  button.textContent = "↻ Loading…";
  try {
    await loadTasks();
    showToast("Task Board আপডেট হয়েছে।");
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    button.disabled = false;
    button.textContent = "↻ Refresh";
  }
});

$("#taskSearch").addEventListener("input", renderTasks);

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((item) => item.classList.remove("active"));
    link.classList.add("active");
    $("#sidebar").classList.remove("open");
  });
});

$("#menuBtn").addEventListener("click", () => {
  $("#sidebar").classList.toggle("open");
});

(async function init() {
  try {
    await Promise.all([loadAgents(), loadTasks(), loadSystemStatus()]);
  } catch (error) {
    console.error(error);
    showToast("অ্যাপের ডেটা লোড হয়নি। Server চালু আছে কি না দেখো।", "error");
    $("#agentGrid").innerHTML = `<div class="loading-card error-card">Agent ডেটা লোড করা যায়নি। Server চালু করে Refresh করো।</div>`;
  }
})();
