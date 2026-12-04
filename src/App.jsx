import React, { useState, useEffect, useCallback } from "react";
import {
  LogOut, BookOpen, Book, Sigma, Atom, Dna, FlaskConical, Globe2, Landmark, Users,
  FileText, Lock, Play, CheckCircle2, Smartphone, ShieldAlert, Plus, Trash2,
  GraduationCap, Loader2, MessageCircle, Unlock, Pencil, RefreshCw,
} from "lucide-react";
import { loadJSON, saveJSON, uploadFile } from "./storage";

// ---------- constants ----------
const SUBJECTS = [
  { id: "english", name: "English", icon: BookOpen },
  { id: "maths", name: "Mathematics", icon: Sigma },
  { id: "physics", name: "Physics", icon: Atom },
  { id: "biology", name: "Biology", icon: Dna },
  { id: "chemistry", name: "Chemistry", icon: FlaskConical },
  { id: "geography", name: "Geography", icon: Globe2 },
  { id: "history", name: "History", icon: Landmark },
  { id: "social", name: "Social Studies", icon: Users },
];
const FORMS = ["Form 1", "Form 2", "Form 3", "Form 4"];

// Material types. "key" is the database document each type is stored in.
const TYPES = {
  video: { label: "Videos", single: "Video", key: "videos", icon: Play },
  book: { label: "Books", single: "Book", key: "books", icon: Book },
  paper: { label: "Past papers", single: "Past paper", key: "pastpapers", icon: FileText },
};

// Owner login comes from environment variables (set them in Vercel / a .env file),
// NOT written in this file. See README.md.
const ADMIN_USERNAME = (import.meta.env.VITE_ADMIN_USERNAME || "").trim().toLowerCase();
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || "";

const DEFAULT_SETTINGS = { whatsapp: "", airtelNumber: "099 000 0000", tnmNumber: "088 000 0000" };
const DAY = 24 * 60 * 60 * 1000;

const uid = () => Math.random().toString(36).slice(2, 10);

async function hashPw(username, pw) {
  const data = new TextEncoder().encode(`phunzira:${username}:${pw}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toEmbedUrl(url) {
  const yt = (url || "").match(/(?:youtu\.be\/|youtube\.com\/watch\?v=|youtube\.com\/embed\/)([\w-]+)/);
  return yt ? `https://www.youtube.com/embed/${yt[1]}` : url;
}

function waLink(number, text) {
  let d = (number || "").replace(/\D/g, "");
  if (d.startsWith("0")) d = "265" + d.slice(1); // Malawi country code
  return `https://wa.me/${d}?text=${encodeURIComponent(text)}`;
}
const fmtDate = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const subjectName = (id) => SUBJECTS.find((s) => s.id === id)?.name || id;

// ---------- design tokens ----------
const BG = "#F7F2E6";
const INK = "#20301F";
const GREEN = "#173B2C";
const GREEN_DARK = "#0F2A1F";
const GOLD = "#D9A13B";
const GOLD_DARK = "#B9832A";
const CARD = "#FFFFFF";
const MUTED = "#6B7568";
const BORDER = "#E4DCC8";
const RED = "#B4432E";
const headingFont = "Georgia, 'Times New Roman', serif";
const bodyFont = "'Segoe UI', system-ui, -apple-system, sans-serif";

export default function App() {
  const [booting, setBooting] = useState(true);
  const [users, setUsers] = useState({});
  const [content, setContent] = useState({ video: [], book: [], paper: [] });
  const [access, setAccess] = useState({}); // { username: { itemId: expiresAtMs } }
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authError, setAuthError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    const [u, v, b, p, ac, s] = await Promise.all([
      loadJSON("users", {}),
      loadJSON(TYPES.video.key, []),
      loadJSON(TYPES.book.key, []),
      loadJSON(TYPES.paper.key, []),
      loadJSON("access", {}),
      loadJSON("settings", DEFAULT_SETTINGS),
    ]);
    const cleanUsers = { ...u };
    if (ADMIN_USERNAME) delete cleanUsers[ADMIN_USERNAME]; // owner never lives in the students list
    setUsers(cleanUsers);
    const fix = (arr) => arr.map((i) => ({ ...i, price: Number(i.price) || 0 })); // old items had no price
    setContent({ video: fix(v), book: fix(b), paper: fix(p) });
    setAccess(ac);
    setSettings({ ...DEFAULT_SETTINGS, ...s });
    return cleanUsers;
  }, []);

  useEffect(() => {
    loadAll().then(() => setBooting(false));
  }, [loadAll]);

  // Keep data fresh so a student sees access the moment the owner grants or locks it.
  useEffect(() => {
    if (!currentUser) return;
    const t = setInterval(loadAll, 20000);
    return () => clearInterval(t);
  }, [currentUser, loadAll]);

  async function handleSignup(name, username, password, studentForm) {
    setAuthError("");
    username = username.trim().toLowerCase();
    name = name.trim();
    if (!name || !username || !password || !studentForm) return setAuthError("Please fill in every field.");
    if (!/^[a-z0-9_.]{3,20}$/.test(username)) return setAuthError("Username: 3–20 letters, numbers, _ or . only.");
    if (password.length < 6) return setAuthError("Password must be at least 6 characters.");
    setBusy(true);
    const fresh = await loadAll(); // re-read so we never overwrite someone else's signup
    if (username === ADMIN_USERNAME || fresh[username]) {
      setBusy(false);
      return setAuthError("That username is already taken.");
    }
    const record = { passwordHash: await hashPw(username, password), name, role: "student", form: studentForm };
    const next = { ...fresh, [username]: record };
    await saveJSON("users", next);
    setUsers(next);
    setBusy(false);
    setCurrentUser({ username, ...record });
  }

  async function handleLogin(username, password) {
    setAuthError("");
    username = username.trim().toLowerCase();
    setBusy(true);
    try {
      if (ADMIN_USERNAME && ADMIN_PASSWORD && username === ADMIN_USERNAME) {
        if (password === ADMIN_PASSWORD) {
          setCurrentUser({ username, name: "Owner", role: "admin", form: null });
          return;
        }
        return setAuthError("Username or password is incorrect.");
      }
      const fresh = await loadAll();
      const u = fresh[username];
      const hash = await hashPw(username, password);
      const ok = u && (u.passwordHash === hash || (u.password && u.password === password));
      if (!ok) return setAuthError("Username or password is incorrect.");
      if (u.password) {
        // upgrade an old plain-text password to a hash
        const { password: _old, ...rest } = u;
        const upgraded = { ...rest, passwordHash: hash };
        const next = { ...fresh, [username]: upgraded };
        await saveJSON("users", next);
        setUsers(next);
        setCurrentUser({ username, ...upgraded, role: "student" });
      } else {
        setCurrentUser({ username, ...u, role: "student" });
      }
    } finally {
      setBusy(false);
    }
  }

  const handleLogout = () => setCurrentUser(null);

  // ---------- owner actions ----------
  async function addItem(type, item) {
    const next = [...content[type], { id: uid(), ...item }];
    setContent((c) => ({ ...c, [type]: next }));
    await saveJSON(TYPES[type].key, next);
  }
  async function updateItem(type, id, patch) {
    const next = content[type].map((i) => (i.id === id ? { ...i, ...patch } : i));
    setContent((c) => ({ ...c, [type]: next }));
    await saveJSON(TYPES[type].key, next);
  }
  async function deleteItem(type, id) {
    const next = content[type].filter((i) => i.id !== id);
    setContent((c) => ({ ...c, [type]: next }));
    await saveJSON(TYPES[type].key, next);
    // also drop any access that pointed at it
    const nextAccess = {};
    Object.entries(access).forEach(([u, m]) => {
      const { [id]: _gone, ...rest } = m;
      nextAccess[u] = rest;
    });
    setAccess(nextAccess);
    await saveJSON("access", nextAccess);
  }
  async function grantAccess(username, itemId, days) {
    const expiresAt = Date.now() + days * DAY;
    const next = { ...access, [username]: { ...(access[username] || {}), [itemId]: expiresAt } };
    setAccess(next);
    await saveJSON("access", next);
  }
  async function lockAccess(username, itemId) {
    const { [itemId]: _gone, ...rest } = access[username] || {};
    const next = { ...access, [username]: rest };
    setAccess(next);
    await saveJSON("access", next);
  }
  async function saveSettings(next) {
    setSettings(next);
    await saveJSON("settings", next);
  }

  if (booting) {
    return (
      <div style={{ minHeight: "100vh", background: BG, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 className="animate-spin" color={GOLD} size={32} />
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen mode={authMode} setMode={setAuthMode} error={authError} busy={busy} onLogin={handleLogin} onSignup={handleSignup} />;
  }

  if (currentUser.role === "admin") {
    return (
      <AdminApp
        onLogout={handleLogout}
        content={content}
        users={users}
        access={access}
        settings={settings}
        refresh={loadAll}
        addItem={addItem}
        updateItem={updateItem}
        deleteItem={deleteItem}
        grantAccess={grantAccess}
        lockAccess={lockAccess}
        saveSettings={saveSettings}
      />
    );
  }

  return <StudentApp currentUser={currentUser} onLogout={handleLogout} content={content} access={access} settings={settings} />;
}

// ================= AUTH SCREEN (first screen everyone sees) =================
function AuthScreen({ mode, setMode, error, busy, onLogin, onSignup }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [studentForm, setStudentForm] = useState("");

  const submit = () => (mode === "login" ? onLogin(username, password) : onSignup(name, username, password, studentForm));

  return (
    <div style={{ minHeight: "100vh", background: GREEN, fontFamily: bodyFont, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "48px 24px 24px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <GraduationCap color={GOLD} size={30} />
          <span style={{ fontFamily: headingFont, fontSize: 30, color: "#fff", fontWeight: 700, letterSpacing: 0.5 }}>Phunzira</span>
        </div>
        <p style={{ color: "#C9D3C4", fontSize: 14, margin: 0 }}>Books, videos and past papers for Form 1 to Form 4.</p>
      </div>

      <div style={{ flex: 1, background: BG, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: "28px 20px 40px", boxShadow: "0 -8px 24px rgba(0,0,0,0.15)" }}>
        <div style={{ display: "flex", borderRadius: 12, background: "#EFE7D2", padding: 4, maxWidth: 340, margin: "0 auto 22px" }}>
          {[["login", "Sign in"], ["signup", "Sign up"]].map(([m, label]) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                flex: 1, padding: "10px 0", borderRadius: 9, border: "none", cursor: "pointer",
                fontFamily: bodyFont, fontWeight: 600, fontSize: 14,
                background: mode === m ? GREEN : "transparent", color: mode === m ? "#fff" : INK,
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div style={{ maxWidth: 340, margin: "0 auto" }}>
          {mode === "signup" && (
            <Field label="Full name">
              <input value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} placeholder="e.g. Chisomo Banda" />
            </Field>
          )}
          <Field label="Username">
            <input value={username} onChange={(e) => setUsername(e.target.value)} style={inputStyle} placeholder="username" autoCapitalize="none" />
          </Field>
          <Field label="Password">
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && mode === "login" && submit()}
              type="password" style={inputStyle} placeholder="••••••••"
            />
          </Field>
          {mode === "signup" && (
            <Field label="Your class">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {FORMS.map((f) => (
                  <button
                    key={f}
                    onClick={() => setStudentForm(f)}
                    style={{
                      padding: "10px 0", borderRadius: 10, cursor: "pointer", fontFamily: bodyFont, fontWeight: 600, fontSize: 13,
                      border: `1.5px solid ${studentForm === f ? GREEN : BORDER}`,
                      background: studentForm === f ? GREEN : "#fff", color: studentForm === f ? "#fff" : INK,
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </Field>
          )}

          {error && <p style={{ color: RED, fontSize: 13, marginTop: 4, marginBottom: 10 }}>{error}</p>}

          <button
            onClick={submit}
            disabled={busy}
            style={{
              width: "100%", marginTop: 8, padding: "13px 0", borderRadius: 12, border: "none", cursor: "pointer",
              background: GOLD, color: GREEN_DARK, fontWeight: 700, fontSize: 15, fontFamily: bodyFont, opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>

          <p style={{ textAlign: "center", fontSize: 13, color: MUTED, marginTop: 16 }}>
            {mode === "login" ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => setMode(mode === "login" ? "signup" : "login")}
              style={{ background: "none", border: "none", color: GREEN, fontWeight: 700, cursor: "pointer", fontSize: 13, padding: 0 }}
            >
              {mode === "login" ? "Sign up" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: "block", fontSize: 12.5, color: MUTED, fontWeight: 600, marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}
const inputStyle = {
  width: "100%", padding: "11px 13px", borderRadius: 10, border: `1.5px solid ${BORDER}`,
  fontSize: 14, fontFamily: bodyFont, outline: "none", boxSizing: "border-box", background: "#fff", color: INK,
};
const iconBtnStyle = { background: "transparent", border: "none", cursor: "pointer", padding: 6, display: "flex" };
const primaryBtn = {
  width: "100%", padding: "13px 0", borderRadius: 12, border: "none", cursor: "pointer",
  background: GREEN, color: "#fff", fontWeight: 700, fontSize: 14.5, fontFamily: bodyFont,
  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
};

function TopBar({ title, onLogout, right }) {
  return (
    <div style={{ background: GREEN, color: "#fff", padding: "16px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 20 }}>
      <span style={{ fontFamily: headingFont, fontSize: 19, fontWeight: 700 }}>{title}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {right}
        <button onClick={onLogout} style={iconBtnStyle} title="Log out"><LogOut size={19} color="#fff" /></button>
      </div>
    </div>
  );
}

function Pills({ options, value, onChange }) {
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 14, overflowX: "auto", paddingBottom: 2 }}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          style={{
            padding: "8px 16px", borderRadius: 20, whiteSpace: "nowrap", cursor: "pointer", fontSize: 13.5, fontWeight: 600,
            border: `1.5px solid ${value === o.value ? GREEN : BORDER}`,
            background: value === o.value ? GREEN : "#fff", color: value === o.value ? "#fff" : INK,
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function EmptyPrompt({ icon: Icon, text }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 20px", color: MUTED }}>
      <Icon size={30} style={{ marginBottom: 10, opacity: 0.6 }} />
      <p style={{ fontSize: 14, margin: 0 }}>{text}</p>
    </div>
  );
}

// ================= STUDENT APP =================
function StudentApp({ currentUser, onLogout, content, access, settings }) {
  const [type, setType] = useState("book");
  const [subject, setSubject] = useState("all");
  const [active, setActive] = useState(null);

  const myAccess = access[currentUser.username] || {};
  const accessUntil = (id) => (myAccess[id] && myAccess[id] > Date.now() ? myAccess[id] : null);
  const isUnlocked = (item) => Number(item.price) === 0 || !!accessUntil(item.id);

  // Students only ever see their own form's materials.
  const list = content[type].filter((i) => i.form === currentUser.form && (subject === "all" || i.subject === subject));
  const TypeIcon = TYPES[type].icon;

  return (
    <div style={{ minHeight: "100vh", background: BG, fontFamily: bodyFont }}>
      <TopBar title="Phunzira" onLogout={onLogout} />
      <div style={{ padding: "16px 16px 90px" }}>
        <div style={{ marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: MUTED }}>
            Welcome, <strong style={{ color: INK }}>{currentUser.name}</strong>
          </span>
          <span style={{ fontSize: 12, background: "#EFE7D2", padding: "4px 10px", borderRadius: 20, color: GREEN_DARK, fontWeight: 700 }}>
            {currentUser.form}
          </span>
        </div>

        <Pills value={type} onChange={setType} options={Object.entries(TYPES).map(([k, t]) => ({ value: k, label: t.label }))} />
        <Pills value={subject} onChange={setSubject} options={[{ value: "all", label: "All subjects" }, ...SUBJECTS.map((s) => ({ value: s.id, label: s.name }))]} />

        {list.length === 0 ? (
          <EmptyPrompt icon={TypeIcon} text={`No ${TYPES[type].label.toLowerCase()} here yet for ${currentUser.form}.`} />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {list.map((item) => {
              const unlocked = isUnlocked(item);
              const until = accessUntil(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => setActive(item)}
                  style={{ display: "flex", alignItems: "center", gap: 14, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 14, cursor: "pointer", textAlign: "left" }}
                >
                  <div style={{ width: 52, height: 52, borderRadius: 12, background: unlocked ? "#EAF3EA" : "#F3EBD8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    {unlocked ? <TypeIcon size={20} color={GREEN} /> : <Lock size={19} color={GOLD_DARK} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 14.5, color: INK, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</p>
                    <p style={{ margin: "3px 0 0", fontSize: 12.5, color: MUTED }}>
                      {subjectName(item.subject)} ·{" "}
                      {Number(item.price) === 0 ? "Free" : until ? `Open until ${fmtDate(until)}` : `MWK ${Number(item.price).toLocaleString()}`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {active && (
        <ItemModal
          item={active}
          type={type}
          unlocked={isUnlocked(active)}
          until={accessUntil(active.id)}
          settings={settings}
          user={currentUser}
          onClose={() => setActive(null)}
        />
      )}
    </div>
  );
}

function ItemModal({ item, type, unlocked, until, settings, user, onClose }) {
  const msg = `Hello, I have paid MWK ${Number(item.price).toLocaleString()} for "${item.title}" (${subjectName(item.subject)}, ${item.form}). My username is ${user.username} (${user.name}). Proof of payment attached.`;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(10,15,10,0.6)", zIndex: 40, display: "flex", alignItems: "flex-end" }}>
      <div style={{ background: BG, width: "100%", maxHeight: "88vh", overflowY: "auto", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18, boxSizing: "border-box" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 16, margin: 0, color: INK, paddingRight: 10 }}>{item.title}</p>
          <button onClick={onClose} style={{ ...iconBtnStyle, flexShrink: 0, fontSize: 20, color: INK }}>✕</button>
        </div>

        {unlocked ? (
          <>
            {until && (
              <p style={{ fontSize: 12.5, color: GREEN, marginTop: 0, display: "flex", alignItems: "center", gap: 6 }}>
                <CheckCircle2 size={15} /> Access open until {fmtDate(until)}
              </p>
            )}
            {type === "video" ? (
              <div style={{ borderRadius: 12, overflow: "hidden", background: "#000", aspectRatio: "16/9" }}>
                {/youtu/.test(item.url) ? (
                  <iframe src={toEmbedUrl(item.url)} title={item.title} style={{ width: "100%", height: "100%", border: "none" }} allowFullScreen />
                ) : (
                  <video src={item.url} controls style={{ width: "100%", height: "100%" }} />
                )}
              </div>
            ) : (
              <a href={item.url} target="_blank" rel="noreferrer" style={{ ...primaryBtn, textDecoration: "none", boxSizing: "border-box" }}>
                <FileText size={17} /> Open {TYPES[type].single.toLowerCase()}
              </a>
            )}
          </>
        ) : (
          <div>
            <div style={{ background: "#FBF2DC", border: `1px solid ${GOLD}`, borderRadius: 12, padding: 14, marginBottom: 14 }}>
              <p style={{ margin: 0, fontSize: 13.5, color: GREEN_DARK, fontWeight: 700 }}>
                This {TYPES[type].single.toLowerCase()} costs MWK {Number(item.price).toLocaleString()}
              </p>
            </div>
            <ol style={{ fontSize: 13.5, color: INK, lineHeight: 1.7, paddingLeft: 18, margin: "0 0 14px" }}>
              <li>Send the amount to one of the numbers below. Use your username <strong>{user.username}</strong> as the reference.</li>
              <li>Take a screenshot of the payment message.</li>
              <li>Tap the green button to send the screenshot on WhatsApp.</li>
              <li>You will be given access for the period agreed after your payment is confirmed. Come back to this page; it opens by itself.</li>
            </ol>
            <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
              <PayBox bg="#E4002B" name="Airtel Money" number={settings.airtelNumber} />
              <PayBox bg="#FFC20E" color="#1a1a1a" name="TNM Mpamba" number={settings.tnmNumber} />
            </div>
            {settings.whatsapp ? (
              <a
                href={waLink(settings.whatsapp, msg)} target="_blank" rel="noreferrer"
                style={{ ...primaryBtn, background: "#25D366", color: "#fff", textDecoration: "none", boxSizing: "border-box" }}
              >
                <MessageCircle size={18} /> Send proof on WhatsApp
              </a>
            ) : (
              <p style={{ fontSize: 13, color: RED }}>The owner has not added a WhatsApp number yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function PayBox({ bg, color = "#fff", name, number }) {
  return (
    <div style={{ flex: 1, background: bg, color, borderRadius: 12, padding: "10px 8px", textAlign: "center", fontSize: 12.5, fontWeight: 700, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, lineHeight: 1.3 }}>
      <Smartphone size={16} /> {name}
      <span style={{ fontWeight: 400, fontSize: 12 }}>{number}</span>
    </div>
  );
}

// ================= OWNER APP =================
function AdminApp({ onLogout, content, users, access, settings, refresh, addItem, updateItem, deleteItem, grantAccess, lockAccess, saveSettings }) {
  const [tab, setTab] = useState("upload");
  const tabs = [
    { id: "upload", label: "Upload" },
    { id: "access", label: "Student access" },
    { id: "manage", label: "Manage" },
    { id: "settings", label: "Settings" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: BG, fontFamily: bodyFont }}>
      <TopBar
        title="Phunzira · Owner"
        onLogout={onLogout}
        right={<button onClick={refresh} style={iconBtnStyle} title="Refresh"><RefreshCw size={18} color="#fff" /></button>}
      />
      <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "12px 14px 0" }}>
        {tabs.map((t) => (
          <button
            key={t.id} onClick={() => setTab(t.id)}
            style={{
              whiteSpace: "nowrap", padding: "8px 14px", borderRadius: 20, cursor: "pointer", fontSize: 12.5, fontWeight: 600,
              border: `1.5px solid ${tab === t.id ? GREEN : BORDER}`, background: tab === t.id ? GREEN : "#fff", color: tab === t.id ? "#fff" : INK,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div style={{ padding: 16 }}>
        {tab === "upload" && <UploadForm onAdd={addItem} />}
        {tab === "access" && <AccessPanel content={content} users={users} access={access} onGrant={grantAccess} onLock={lockAccess} />}
        {tab === "manage" && <ManagePanel content={content} onUpdate={updateItem} onDelete={deleteItem} />}
        {tab === "settings" && <SettingsForm settings={settings} onSave={saveSettings} />}
      </div>
    </div>
  );
}

function SectionCard({ children }) {
  return <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 16 }}>{children}</div>;
}
function Select({ value, onChange, options, placeholder }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={inputStyle}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
      ))}
    </select>
  );
}
const h = { fontFamily: headingFont, fontWeight: 700, fontSize: 16, marginTop: 0 };

function UploadForm({ onAdd }) {
  const [type, setType] = useState("book");
  const [title, setTitle] = useState("");
  const [subj, setSubj] = useState("");
  const [f, setF] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState(null);
  const [price, setPrice] = useState("0");
  const [msg, setMsg] = useState("");
  const [uploading, setUploading] = useState(false);

  async function submit() {
    if (!title.trim() || !subj || !f || (!file && !url.trim())) return setMsg("Please fill in every field and choose a file or paste a link.");
    setUploading(true);
    setMsg(file ? "Uploading file, please wait..." : "");
    try {
      const finalUrl = file ? await uploadFile(file) : url.trim();
      await onAdd(type, { title: title.trim(), subject: subj, form: f, url: finalUrl, price: Math.max(0, Number(price) || 0) });
      setTitle(""); setUrl(""); setFile(null); setPrice("0");
      setMsg(`${TYPES[type].single} added to ${f}.`);
    } catch (e) {
      console.error(e);
      setMsg("Upload failed: " + (e?.message || "unknown error") + ". Check the file size and your Supabase setup.");
      setUploading(false);
      return;
    }
    setUploading(false);
    setTimeout(() => setMsg(""), 2500);
  }

  return (
    <SectionCard>
      <p style={h}>Upload material</p>
      <Pills value={type} onChange={setType} options={Object.entries(TYPES).map(([k, t]) => ({ value: k, label: t.single }))} />
      <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} placeholder="e.g. Form 3 Physics Notes" /></Field>
      <Field label="Subject"><Select value={subj} onChange={setSubj} placeholder="Select subject" options={SUBJECTS.map((s) => ({ value: s.id, label: s.name }))} /></Field>
      <Field label="Class"><Select value={f} onChange={setF} placeholder="Select class (Form 1 – 4)" options={FORMS} /></Field>
      <Field label={type === "video" ? "Video file (stored in your database)" : "File (PDF etc., stored in your database)"}>
        <input
          type="file"
          accept={type === "video" ? "video/*" : ".pdf,.doc,.docx,.ppt,.pptx,image/*"}
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          style={inputStyle}
        />
      </Field>
      <Field label={type === "video" ? "...or a video link (YouTube or direct URL)" : "...or a link to a file (Google Drive, etc.)"}>
        <input value={url} onChange={(e) => setUrl(e.target.value)} style={inputStyle} placeholder="https://..." disabled={!!file} />
      </Field>
      <Field label="Price in MWK (0 = free for the whole class)"><input value={price} onChange={(e) => setPrice(e.target.value)} type="number" min="0" style={inputStyle} /></Field>
      {msg && <p style={{ fontSize: 12.5, color: GREEN, marginBottom: 10 }}>{msg}</p>}
      <button onClick={submit} disabled={uploading} style={{ ...primaryBtn, opacity: uploading ? 0.6 : 1 }}><Plus size={16} /> {uploading ? "Please wait..." : `Add ${TYPES[type].single.toLowerCase()}`}</button>
    </SectionCard>
  );
}

function ManagePanel({ content, onUpdate, onDelete }) {
  const [type, setType] = useState("book");
  const [form, setForm] = useState("all");
  const items = content[type].filter((i) => form === "all" || i.form === form);

  function editPrice(item) {
    const v = window.prompt(`New price in MWK for "${item.title}" (0 = free):`, item.price);
    if (v === null) return;
    const n = Number(v);
    if (Number.isNaN(n) || n < 0) return window.alert("Please enter a valid number.");
    onUpdate(type, item.id, { price: n });
  }
  function remove(item) {
    if (window.confirm(`Delete "${item.title}"? Students will lose access to it.`)) onDelete(type, item.id);
  }

  return (
    <SectionCard>
      <p style={h}>Your materials</p>
      <Pills value={type} onChange={setType} options={Object.entries(TYPES).map(([k, t]) => ({ value: k, label: `${t.label} (${content[k].length})` }))} />
      <Pills value={form} onChange={setForm} options={[{ value: "all", label: "All forms" }, ...FORMS.map((x) => ({ value: x, label: x }))]} />
      {items.length === 0 ? <p style={{ fontSize: 13, color: MUTED }}>None yet.</p> : (
        items.map((i) => (
          <div key={i.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${BORDER}`, gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{i.title}</p>
              <p style={{ margin: 0, fontSize: 11.5, color: MUTED }}>
                {subjectName(i.subject)} · {i.form} · {Number(i.price) === 0 ? "Free" : `MWK ${Number(i.price).toLocaleString()}`}
              </p>
            </div>
            <div style={{ display: "flex", flexShrink: 0 }}>
              <button onClick={() => editPrice(i)} style={iconBtnStyle} title="Change price"><Pencil size={16} color={GREEN} /></button>
              <button onClick={() => remove(i)} style={iconBtnStyle} title="Delete"><Trash2 size={16} color={RED} /></button>
            </div>
          </div>
        ))
      )}
    </SectionCard>
  );
}

function AccessPanel({ content, users, access, onGrant, onLock }) {
  const [student, setStudent] = useState("");
  const [itemId, setItemId] = useState("");
  const [days, setDays] = useState("30");
  const [search, setSearch] = useState("");
  const [msg, setMsg] = useState("");

  const students = Object.entries(users)
    .map(([username, u]) => ({ username, ...u }))
    .filter((u) => `${u.name} ${u.username}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  const chosen = users[student];
  const allItems = [...content.video.map((i) => ({ ...i, type: "video" })), ...content.book.map((i) => ({ ...i, type: "book" })), ...content.paper.map((i) => ({ ...i, type: "paper" }))];
  const payable = allItems.filter((i) => Number(i.price) > 0 && (!chosen || i.form === chosen.form));
  const itemById = (id) => allItems.find((i) => i.id === id);

  async function unlock() {
    const d = Number(days);
    if (!student || !itemId || !(d > 0)) return setMsg("Choose a student, a material and a number of days.");
    await onGrant(student, itemId, d);
    setMsg(`Unlocked for ${d} day${d === 1 ? "" : "s"}.`);
    setTimeout(() => setMsg(""), 2500);
  }

  const grants = [];
  Object.entries(access).forEach(([username, m]) =>
    Object.entries(m).forEach(([id, exp]) => grants.push({ username, id, exp }))
  );
  grants.sort((a, b) => b.exp - a.exp);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionCard>
        <p style={h}>Unlock a material for a student</p>
        <p style={{ fontSize: 12.5, color: MUTED, marginTop: -6 }}>Do this after you have seen their proof on WhatsApp.</p>
        <Field label="Find student"><input value={search} onChange={(e) => setSearch(e.target.value)} style={inputStyle} placeholder="Type a name or username" /></Field>
        <Field label={`Student (${students.length})`}>
          <Select value={student} onChange={(v) => { setStudent(v); setItemId(""); }} placeholder="Select student"
            options={students.map((s) => ({ value: s.username, label: `${s.name} · ${s.username} · ${s.form}` }))} />
        </Field>
        <Field label="Material (paid items for that student's form)">
          <Select value={itemId} onChange={setItemId} placeholder="Select material"
            options={payable.map((i) => ({ value: i.id, label: `${TYPES[i.type].single}: ${i.title} (MWK ${Number(i.price).toLocaleString()})` }))} />
        </Field>
        <Field label="Access period (days)">
          <input value={days} onChange={(e) => setDays(e.target.value)} type="number" min="1" style={inputStyle} />
          <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
            {[7, 30, 90, 180, 365].map((d) => (
              <button key={d} onClick={() => setDays(String(d))} style={{ padding: "5px 10px", borderRadius: 14, border: `1px solid ${BORDER}`, background: "#fff", fontSize: 12, cursor: "pointer", color: INK }}>{d}d</button>
            ))}
          </div>
        </Field>
        {msg && <p style={{ fontSize: 12.5, color: GREEN, marginBottom: 10 }}>{msg}</p>}
        <button onClick={unlock} style={primaryBtn}><Unlock size={16} /> Unlock</button>
      </SectionCard>

      <SectionCard>
        <p style={{ ...h, fontSize: 15 }}>Access given ({grants.length})</p>
        {grants.length === 0 ? <p style={{ fontSize: 13, color: MUTED }}>Nobody has paid access yet.</p> : grants.map((g) => {
          const it = itemById(g.id);
          const u = users[g.username];
          const active = g.exp > Date.now();
          return (
            <div key={g.username + g.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: `1px solid ${BORDER}`, gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{u?.name || g.username} <span style={{ color: MUTED, fontWeight: 400 }}>· {u?.form}</span></p>
                <p style={{ margin: 0, fontSize: 11.5, color: MUTED }}>{it?.title || "(deleted)"}</p>
                <p style={{ margin: 0, fontSize: 11.5, color: active ? GREEN : RED }}>{active ? `Open until ${fmtDate(g.exp)}` : `Expired ${fmtDate(g.exp)}`}</p>
              </div>
              <button onClick={() => onLock(g.username, g.id)} style={{ ...iconBtnStyle, alignItems: "center", gap: 4, color: RED, fontSize: 12, fontWeight: 700 }}>
                <Lock size={15} color={RED} /> {active ? "Lock now" : "Remove"}
              </button>
            </div>
          );
        })}
      </SectionCard>
    </div>
  );
}

function SettingsForm({ settings, onSave }) {
  const [wa, setWa] = useState(settings.whatsapp || "");
  const [airtel, setAirtel] = useState(settings.airtelNumber);
  const [tnm, setTnm] = useState(settings.tnmNumber);
  const [msg, setMsg] = useState("");
  return (
    <SectionCard>
      <p style={h}>Payment details</p>
      <p style={{ fontSize: 12.5, color: MUTED, marginTop: -6, marginBottom: 14 }}>Students see these when they want to pay.</p>
      <Field label="Your WhatsApp number (e.g. 0991234567 or 265991234567)"><input value={wa} onChange={(e) => setWa(e.target.value)} style={inputStyle} inputMode="tel" /></Field>
      <Field label="Airtel Money number"><input value={airtel} onChange={(e) => setAirtel(e.target.value)} style={inputStyle} /></Field>
      <Field label="TNM Mpamba number"><input value={tnm} onChange={(e) => setTnm(e.target.value)} style={inputStyle} /></Field>
      <button onClick={() => { onSave({ whatsapp: wa.trim(), airtelNumber: airtel, tnmNumber: tnm }); setMsg("Saved."); setTimeout(() => setMsg(""), 2000); }} style={primaryBtn}>Save</button>
      {msg && <p style={{ fontSize: 12.5, color: GREEN, marginTop: 8 }}>{msg}</p>}
      <div style={{ marginTop: 18, padding: 12, background: "#FBF2DC", borderRadius: 10, display: "flex", gap: 10 }}>
        <ShieldAlert size={18} color={GOLD_DARK} style={{ flexShrink: 0, marginTop: 1 }} />
        <p style={{ fontSize: 11.5, color: INK, margin: 0, lineHeight: 1.5 }}>
          Payments are confirmed by you manually. Read the "Security, honestly" section of README.md before
          you rely on this with many students.
        </p>
      </div>
    </SectionCard>
  );
}
