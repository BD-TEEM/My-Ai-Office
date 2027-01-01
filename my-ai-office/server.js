require("dotenv").config();
const express = require("express");
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");
const app = express();
const PORT = Number(process.env.PORT || 3000);
const DATA = path.join(__dirname, "data");
const TASKS_FILE = path.join(DATA, "tasks.json");
const agents = JSON.parse(fs.readFileSync(path.join(__dirname, "agents/agents.json"), "utf8"));

fs.mkdirSync(DATA, { recursive: true });
if (!fs.existsSync(TASKS_FILE)) fs.writeFileSync(TASKS_FILE, "[]");

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

function readTasks() {
  try { return JSON.parse(fs.readFileSync(TASKS_FILE, "utf8")); }
  catch { return []; }
}
function saveTasks(tasks) {
  fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "My AI Office", node: process.version, time: new Date().toISOString() });
});
app.get("/api/agents", (_req, res) => res.json(agents));
app.get("/api/tasks", (_req, res) => res.json(readTasks()));

app.post("/api/tasks", (req, res) => {
  const { title, agentId, brief, platform = "Both" } = req.body || {};
  if (!title || !agentId || !brief) return res.status(400).json({ error: "title, agentId and brief are required" });
  const agent = agents.find(a => a.id === agentId);
  if (!agent) return res.status(400).json({ error: "Unknown agent" });
  const tasks = readTasks();
  const task = {
    id: `task-${Date.now()}`,
    title: String(title).slice(0, 140),
    agentId,
    agentName: agent.name,
    brief: String(brief).slice(0, 5000),
    platform,
    status: "queued",
    createdAt: new Date().toISOString(),
    note: "কাজটি কিউতে রাখা হয়েছে। AI মডেল সংযুক্ত না থাকায় এখনো AI-উৎপাদিত ফল তৈরি হয়নি।"
  };
  tasks.unshift(task);
  saveTasks(tasks);
  res.status(201).json(task);
});

app.patch("/api/tasks/:id", (req, res) => {
  const allowed = ["queued", "in-progress", "review", "approved", "done", "cancelled"];
  const tasks = readTasks();
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found" });
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: "Invalid status" });
  task.status = req.body.status;
  task.updatedAt = new Date().toISOString();
  saveTasks(tasks);
  res.json(task);
});

app.get("/api/tools/ffmpeg", (_req, res) => {
  execFile("ffmpeg", ["-version"], (err, stdout) => {
    if (err) return res.json({ installed: false, message: "FFmpeg পাওয়া যায়নি" });
    res.json({ installed: true, version: (stdout || "").split("\n")[0] });
  });
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public/index.html")));
app.listen(PORT, "0.0.0.0", () => console.log(`My AI Office running on http://0.0.0.0:${PORT}`));
