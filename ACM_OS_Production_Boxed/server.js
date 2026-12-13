import express from "express";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { randomBytes, randomInt, createHash, createHmac, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { codeEmail } from "./mailtemplate.js";

const IS_VERCEL = Boolean(process.env.VERCEL);
const PROD = process.env.NODE_ENV === "production" || IS_VERCEL;
const FILE = process.env.DATA_FILE || (IS_VERCEL ? path.join(os.tmpdir(), "acm-os-store.json") : "data/store.json");

const REDIS_URL = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "").replace(/\/+$/, "");
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
const STORE_KEY = "acm_os:store";

const sha = (s) => createHash("sha256").update(s).digest("hex");
const em = (s) => String(s || "").trim().toLowerCase();
const SECRET = process.env.SESSION_SECRET || process.env.OTP_SECRET || sha(
  process.env.RESEND_API_KEY || process.env.GMAIL_APP_PASSWORD || process.env.SMTP_URL || "acm-os-dev-secret-change-in-prod"
);

const emptyStore = () => ({ centers: {}, users: {}, sessions: {} });

let memStore = null;
async function loadStore() {
  if (REDIS_URL && REDIS_TOKEN) {
    const r = await fetch(`${REDIS_URL}/get/${STORE_KEY}`, {
      headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    });
    if (!r.ok) throw new Error(`Redis o'qish xatosi (${r.status})`);
    const j = await r.json();
    if (!j.result) return emptyStore();
    return typeof j.result === "string" ? JSON.parse(j.result) : j.result;
  }
  if (!memStore) {
    memStore = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : emptyStore();
  }
  return memStore;
}

async function saveStore(S) {
  if (REDIS_URL && REDIS_TOKEN) {
    const r = await fetch(REDIS_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(["SET", STORE_KEY, JSON.stringify(S)]),
    });
    if (!r.ok) throw new Error(`Redis yozish xatosi (${r.status})`);
    return;
  }
  memStore = S;
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(S));
  fs.renameSync(FILE + ".tmp", FILE);
}

const signToken = (payload) => {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
};

const verifyToken = (token) => {
  if (!token || typeof token !== "string") return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const data = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", SECRET).update(data).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
};

const pending = new Map();
const tries = new Map(); // kirish: 10 urinish / 15 daqiqa

const blank = (name) => ({
  centerInfo: { name: "ACM | OS", tagline: "Academic Center Management Operating System", phone: "", address: "", currency: "UZS", receiptFooter: "To'lovingiz uchun rahmat!" },
  adminAccount: { name, email: "", verified: true },
  branches: [], courses: [], teachers: [], groups: [], students: [], leads: [], payments: [], expenses: [], journal: {},
});

const isHttps = (req) => req.secure || req.headers["x-forwarded-proto"] === "https" || IS_VERCEL;

function hasMailConfig() {
  return Boolean(
    process.env.RESEND_API_KEY ||
    (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) ||
    process.env.SMTP_URL
  );
}

async function mail(to, m) {
  if (process.env.RESEND_API_KEY) {
    const from = process.env.MAIL_FROM || "ACM | OS <onboarding@resend.dev>";
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject: m.subject, text: m.text, html: m.html }),
    });
    if (!r.ok) {
      const errData = await r.json().catch(() => ({}));
      const err = new Error(errData.message || `Resend xatosi (${r.status})`);
      err.isMailError = true;
      throw err;
    }
    return;
  }

  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const user = process.env.GMAIL_USER.trim();
    const pass = process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, "");
    const from = process.env.MAIL_FROM || `ACM | OS <${user}>`;
    const transporter = nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
    await transporter.sendMail({ from, to, ...m });
    return;
  }

  if (process.env.SMTP_URL) {
    const from = process.env.MAIL_FROM || "ACM | OS <no-reply@acmos.uz>";
    const transporter = nodemailer.createTransport(process.env.SMTP_URL);
    await transporter.sendMail({ from, to, ...m });
    return;
  }

  if (PROD) {
    const err = new Error("Email xizmati sozlanmagan: Vercel Environment Variables ga GMAIL_USER va GMAIL_APP_PASSWORD (yoki RESEND_API_KEY / SMTP_URL) kiriting.");
    err.statusCode = 503;
    throw err;
  }

  console.log(`\n[MAIL] ${to}\n${m.subject}\n${m.text}\n`);
}

async function sendCode(req, res, kind, email) {
  const code = String(randomInt(100000, 1000000));
  const h = sha(code);
  const exp = Date.now() + 9e5;
  await mail(email, codeEmail(kind, code, 15));
  pending.set(kind + ":" + email, { h, exp, left: 5 });
  const token = signToken({ kind, email, h, exp });
  res.cookie("acm_otp", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 900000,
    secure: isHttps(req),
  });
}

function checkCode(req, res, kind, email, code) {
  const cleanCode = String(code || "").trim();
  if (!cleanCode) return false;
  const h = sha(cleanCode);
  const key = kind + ":" + email;
  const p = pending.get(key);
  if (p) {
    if (p.exp < Date.now() || p.left-- <= 0) {
      pending.delete(key);
      return false;
    }
    if (p.h === h) {
      pending.delete(key);
      res.clearCookie("acm_otp", { path: "/" });
      return true;
    }
    return false;
  }

  // Stateless fallback for Vercel serverless instances
  const tokenData = verifyToken(cookie(req).acm_otp);
  if (!tokenData || tokenData.kind !== kind || tokenData.email !== email || tokenData.h !== h) {
    return false;
  }
  res.clearCookie("acm_otp", { path: "/" });
  return true;
}

const limited = (k) => {
  const t = (tries.get(k) || []).filter((x) => x > Date.now() - 9e5);
  t.push(Date.now());
  tries.set(k, t);
  return t.length > 10;
};

const cookie = (req) => {
  const out = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) {
        try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
      }
    }
  }
  return out;
};

async function session(req, res, S, email) {
  const sid = randomBytes(32).toString("hex");
  S.sessions[sha(sid)] = { email, exp: Date.now() + 7 * 864e5 };
  await saveStore(S);
  res.cookie("sid", sid, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 604800000,
    secure: isHttps(req),
  });
}

const who = (req, S) => {
  const s = S.sessions[sha(cookie(req).sid || "")];
  if (!s || s.exp < Date.now()) return null;
  const u = S.users[s.email];
  return u ? { ...u, email: s.email } : null;
};

const pub = (u) => ({ role: u.role, name: u.name, email: u.email, id: u.role === "admin" ? "admin" : u.teacherId });
const wipe = (S, email) => { for (const k in S.sessions) if (S.sessions[k].email === email) delete S.sessions[k]; };

const view = (S, u) => {
  const d = JSON.parse(JSON.stringify(S.centers[u.centerId].db));
  d.teachers.forEach((t) => delete t.password);
  const adminKey = Object.keys(S.users).find((e) => S.users[e].centerId === u.centerId && S.users[e].role === "admin");
  d.adminAccount = { name: adminKey ? S.users[adminKey].name : "Admin", email: "", verified: true };
  if (u.role === "admin") return d;
  const mine = d.groups.filter((g) => g.teacherId === u.teacherId), ids = mine.map((g) => g.id);
  return {
    centerInfo: d.centerInfo, branches: d.branches, courses: d.courses, groups: mine,
    teachers: d.teachers.filter((t) => t.id === u.teacherId),
    students: d.students.filter((s) => ids.includes(s.groupId)).map(({ id, name, groupId, branchId }) => ({ id, name, groupId, branchId })),
    journal: Object.fromEntries(Object.entries(d.journal).filter(([k]) => ids.some((i) => k.startsWith(i + "_")))),
    leads: [], payments: [], expenses: [], adminAccount: d.adminAccount,
  };
};

const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "5mb" }));
app.disable("x-powered-by");

const hint = (e) => e.statusCode ? e.message
  : e.isMailError ? `Email yuborishda xato: ${e.message}`
  : e.code === "EAUTH" ? "Email serveriga kirish rad etildi: Gmail Ilova paroli (16 belgi) yoki SMTP login/parolini tekshiring."
  : ["ECONNECTION", "ETIMEDOUT", "ESOCKET", "EDNS", "ECONNREFUSED"].includes(e.code) ? "Email serveriga ulanib bo'lmadi: SMTP server va portni tekshiring."
  : e.code === "EENVELOPE" ? "Email manzil noto'g'ri."
  : e.command ? "Email yuborib bo'lmadi. Server loglarini tekshiring." : null;

const wrap = (f) => (req, res) => Promise.resolve(f(req, res)).catch((e) => {
  console.error(e);
  const h = hint(e);
  res.status(e.statusCode || (h ? 502 : 500)).json({ error: h || "Server xatosi" });
});

const bad = (res, m, c = 400) => res.status(c).json({ error: m });

app.post("/api/register", wrap(async (req, res) => {
  const { name, password } = req.body, email = em(req.body.email);
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return bad(res, "Ism va emailni to'g'ri kiriting.");
  if (String(password || "").length < 8) return bad(res, "Parol kamida 8 belgidan iborat bo'lsin.");
  const S = await loadStore();
  if (S.users[email]?.verified) return bad(res, "Bu email allaqachon ro'yxatdan o'tgan.", 409);
  const cid = randomBytes(8).toString("hex");
  S.centers[cid] = { db: blank(String(name).trim()) };
  S.users[email] = { centerId: cid, role: "admin", name: String(name).trim(), hash: await bcrypt.hash(password, 12), verified: false };
  await saveStore(S);
  await sendCode(req, res, "verify", email);
  res.json({ ok: true });
}));

app.post("/api/resend", wrap(async (req, res) => {
  const e = em(req.body.email);
  const S = await loadStore();
  if (S.users[e] && !S.users[e].verified) await sendCode(req, res, "verify", e);
  res.json({ ok: true });
}));

app.post("/api/verify", wrap(async (req, res) => {
  const e = em(req.body.email);
  const S = await loadStore();
  const u = S.users[e];
  if (!u || !checkCode(req, res, "verify", e, req.body.code)) return bad(res, "Kod noto'g'ri yoki muddati o'tgan.");
  u.verified = true;
  await session(req, res, S, e);
  res.json({ user: pub({ ...u, email: e }) });
}));

app.post("/api/login", wrap(async (req, res) => {
  const e = em(req.body.email);
  if (limited(e) || limited(req.ip)) return bad(res, "Juda ko'p urinish. 15 daqiqadan keyin qayta urining.", 429);
  const S = await loadStore();
  const u = S.users[e];
  if (!u || !(await bcrypt.compare(String(req.body.password || ""), u.hash))) return bad(res, "Email yoki parol noto'g'ri.", 401);
  if (!u.verified) { await sendCode(req, res, "verify", e); return res.json({ needsVerify: true }); }
  await session(req, res, S, e);
  res.json({ user: pub({ ...u, email: e }) });
}));

app.post("/api/forgot", wrap(async (req, res) => {
  const e = em(req.body.email);
  const S = await loadStore();
  if (S.users[e]?.verified && !limited("f" + e)) await sendCode(req, res, "reset", e);
  res.json({ ok: true });
}));

app.post("/api/reset", wrap(async (req, res) => {
  const e = em(req.body.email);
  if (String(req.body.password || "").length < 8) return bad(res, "Parol kamida 8 belgidan iborat bo'lsin.");
  const S = await loadStore();
  const u = S.users[e];
  if (!u || !checkCode(req, res, "reset", e, req.body.code)) return bad(res, "Kod noto'g'ri yoki muddati o'tgan.");
  u.hash = await bcrypt.hash(req.body.password, 12);
  u.verified = true;
  wipe(S, e);
  await saveStore(S);
  res.json({ ok: true });
}));

app.post("/api/logout", wrap(async (req, res) => {
  const S = await loadStore();
  delete S.sessions[sha(cookie(req).sid || "")];
  await saveStore(S);
  res.clearCookie("sid", { path: "/" });
  res.json({ ok: true });
}));

app.get("/api/me", wrap(async (req, res) => {
  const S = await loadStore();
  const u = who(req, S);
  u ? res.json({ user: pub(u), db: view(S, u) }) : bad(res, "Kirish kerak", 401);
}));

app.put("/api/db", wrap(async (req, res) => {
  const S = await loadStore();
  const u = who(req, S);
  if (!u) return bad(res, "Kirish kerak", 401);
  const c = S.centers[u.centerId], inc = req.body;
  if (u.role === "teacher") {
    const ids = c.db.groups.filter((g) => g.teacherId === u.teacherId).map((g) => g.id);
    for (const [k, v] of Object.entries(inc.journal || {})) if (ids.some((i) => k.startsWith(i + "_"))) c.db.journal[k] = v;
    await saveStore(S);
    return res.json({ ok: true });
  }
  const keep = c.db.teachers;
  inc.teachers = inc.teachers || [];
  for (const t of inc.teachers) {
    const te = em(t.email);
    if (!te) continue;
    const old = S.users[te];
    if (old && old.role === "admin") { delete t.password; continue; }
    if (t.password) {
      S.users[te] = { centerId: u.centerId, role: "teacher", teacherId: t.id, name: t.name, hash: await bcrypt.hash(String(t.password), 12), verified: true };
      wipe(S, te);
    } else if (old) {
      old.name = t.name;
    }
    delete t.password;
  }
  for (const t of keep) {
    if (!inc.teachers.some((x) => x.id === t.id)) {
      const te = em(t.email);
      if (S.users[te]?.role === "teacher") { wipe(S, te); delete S.users[te]; }
    }
  }
  inc.adminAccount = c.db.adminAccount;
  c.db = inc;
  await saveStore(S);
  res.json({ ok: true });
}));

app.use(express.static(path.join(process.cwd(), "public")));

if (!IS_VERCEL) {
  app.listen(process.env.PORT || 3000, () => {
    console.log("ACM | OS: http://localhost:" + (process.env.PORT || 3000));
    if (!hasMailConfig()) return console.log("Email sozlanmagan: kodlar emailga emas, shu terminalga chiqadi.");
    if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
      console.log("Email: Gmail SMTP tayyor (" + process.env.GMAIL_USER + ").");
    } else if (process.env.RESEND_API_KEY) {
      console.log("Email: Resend API tayyor.");
    } else if (process.env.SMTP_URL) {
      nodemailer.createTransport(process.env.SMTP_URL).verify()
        .then(() => console.log("SMTP: ulanish muvaffaqiyatli, kodlar emailga yuboriladi."))
        .catch((e) => console.error("SMTP XATO: " + (hint(e) || e.message)));
    }
  });
}

export default app;
