import fs from 'fs';
import path from 'path';
import express from 'express';

const app = express();
const PORT = process.env.PORT || 3000;
const STORAGE_DIR = path.join(process.cwd(), 'data');
const STORAGE_PATH = path.join(STORAGE_DIR, 'timers.json');

const nowIso = () => new Date().toISOString();

let timers = new Map();

function readTimers() {
  if (!fs.existsSync(STORAGE_PATH)) {
    if (!fs.existsSync(STORAGE_DIR)) fs.mkdirSync(STORAGE_DIR, { recursive: true });
    fs.writeFileSync(STORAGE_PATH, JSON.stringify({}, null, 2));
    return;
  }

  const raw = fs.readFileSync(STORAGE_PATH, 'utf8');
  const parsed = raw ? JSON.parse(raw) : {};
  timers = new Map(Object.entries(parsed));
}

function writeTimers() {
  const objectForm = Object.fromEntries(timers);
  fs.writeFileSync(STORAGE_PATH, JSON.stringify(objectForm, null, 2));
}

function randomId() {
  return cryptoRandom().slice(0, 12);
}

function cryptoRandom() {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function makeUrl(req, id) {
  return `${req.protocol}://${req.get('host')}/timer/${id}`;
}

function formatRemaining(ms) {
  if (ms <= 0) return { done: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { done: false, days, hours, minutes, seconds };
}

readTimers();

app.use(express.json());
app.use(express.static(path.join(process.cwd(), 'public')));

app.get('/health', (_, res) => {
  res.json({ ok: true, timestamp: nowIso() });
});

app.post('/api/timers', (req, res) => {
  const { title, targetTime, relativeSeconds } = req.body || {};

  let target;
  if (targetTime) {
    target = new Date(targetTime);
    if (Number.isNaN(target.getTime())) {
      return res.status(400).json({ error: 'Invalid targetTime' });
    }
  } else if (typeof relativeSeconds === 'number' && relativeSeconds > 0) {
    target = new Date(Date.now() + relativeSeconds * 1000);
  } else {
    return res
      .status(400)
      .json({ error: 'Provide targetTime ISO string or positive relativeSeconds' });
  }

  const id = randomId();
  const timer = {
    id,
    title: title?.trim() || 'My Timer',
    targetTime: target.toISOString(),
    createdAt: nowIso()
  };

  timers.set(id, timer);
  writeTimers();

  res.status(201).json({
    ...timer,
    shareUrl: makeUrl(req, id)
  });
});

app.get('/api/timers/:id', (req, res) => {
  const id = req.params.id;
  const timer = timers.get(id);

  if (!timer) {
    return res.status(404).json({ error: 'Timer not found' });
  }

  const target = new Date(timer.targetTime).getTime();
  const remainingMs = target - Date.now();
  const remaining = formatRemaining(remainingMs);

  res.json({
    id: timer.id,
    title: timer.title,
    targetTime: timer.targetTime,
    remaining,
    done: remainingMs <= 0
  });
});

app.get('/timer/:id', (req, res) => {
  res.sendFile(path.join(process.cwd(), 'public', 'timer.html'));
});

app.get('/', (_, res) => {
  res.sendFile(path.join(process.cwd(), 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Timer app listening on http://localhost:${PORT}`);
});
