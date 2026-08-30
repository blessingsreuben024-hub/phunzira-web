import React, { useState, useEffect } from "react";
import {
  Menu, X, LogOut, BookOpen, Sigma, Atom, Dna, FlaskConical, Globe2,
  Landmark, Users, FileText, Lock, Play, CheckCircle2, Clock,
  Smartphone, ShieldAlert, Plus, Trash2, ChevronLeft, GraduationCap,
  KeyRound, Loader2, ScrollText,
} from "lucide-react";

// ---------- persistent storage ----------
// Uses the app's built-in per-user key/value store so data survives reloads.
// (Never use localStorage/sessionStorage here — they aren't supported.)
async function loadJSON(key, fallback) {
  try {
    const res = await window.storage.get(key, false);
    if (!res) return fallback;
    return JSON.parse(res.value);
  } catch (e) {
    return fallback;
  }
}
async function saveJSON(key, value) {
  try {
    const res = await window.storage.set(key, JSON.stringify(value), false);
    if (!res) console.error(`Storage set failed for key "${key}"`);
  } catch (e) {
    console.error(`Storage error saving "${key}":`, e);
  }
}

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

const uid = () => Math.random().toString(36).slice(2, 10);
const genCode = () => Math.floor(100000 + Math.random() * 900000).toString();

function toEmbedUrl(url) {
  if (!url) return "";
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=|youtube\.com\/embed\/)([\w-]+)/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  return url;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [users, setUsers] = useState({});
  const [videos, setVideos] = useState([]);
  const [papers, setPapers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [unlocks, setUnlocks] = useState({});
  const [settings, setSettings] = useState({ airtelNumber: "099 000 0000", tnmNumber: "088 000 0000" });
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [authMode, setAuthMode] = useState("login");
  const [authError, setAuthError] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const [section, setSection] = useState("videos");
  const [subject, setSubject] = useState(null);
  const [form, setForm] = useState(null);
  const [activeVideo, setActiveVideo] = useState(null);
  const [adminTab, setAdminTab] = useState("upload");

  useEffect(() => {
    (async () => {
      const [u, v, p, r, ul, s] = await Promise.all([
        loadJSON("users", {}),
        loadJSON("videos", []),
        loadJSON("pastpapers", []),
        loadJSON("requests", []),
        loadJSON("unlocks", {}),
        loadJSON("settings", { airtelNumber: "099 000 0000", tnmNumber: "088 000 0000" }),
      ]);
      setUsers(u);
      setVideos(v);
      setPapers(p);
      setRequests(r);
      setUnlocks(ul);
      setSettings(s);
      // No hardcoded admin account. If nobody with the admin role exists yet,
      // the very first person to open the app sets up the teacher account themselves.
      setNeedsAdminSetup(!Object.values(u).some((acct) => acct.role === "admin"));
      setBooting(false);
    })();
  }, []);

  async function handleCreateAdmin(name, username, password) {
    setAuthError("");
    username = username.trim().toLowerCase();
    if (!name || !username || !password) {
      setAuthError("Please fill in every field.");
      return;
    }
    if (users[username]) {
      setAuthError("That username is already taken.");
      return;
    }
    const nextUsers = { ...users, [username]: { password, name, role: "admin", form: null } };
    setUsers(nextUsers);
    await saveJSON("users", nextUsers);
    setNeedsAdminSetup(false);
    setCurrentUser({ username, ...nextUsers[username] });
    setSection("admin");
  }

  function handleSignup(name, username, password, studentForm) {
    setAuthError("");
    username = username.trim().toLowerCase();
    if (!name || !username || !password || !studentForm) {
      setAuthError("Please fill in every field.");
      return;
    }
    if (users[username]) {
      setAuthError("That username is already taken.");
      return;
    }
    const nextUsers = { ...users, [username]: { password, name, role: "student", form: studentForm } };
    setUsers(nextUsers);
    saveJSON("users", nextUsers);
    setCurrentUser({ username, ...nextUsers[username] });
    setForm(studentForm);
  }

  function handleLogin(username, password) {
    setAuthError("");
    username = username.trim().toLowerCase();
    const u = users[username];
    if (!u || u.password !== password) {
      setAuthError("Username or password is incorrect.");
      return;
    }
    setCurrentUser({ username, ...u });
    if (u.role === "student") setForm(u.form);
    if (u.role === "admin") setSection("admin");
  }

  function handleLogout() {
    setCurrentUser(null);
    setSubject(null);
    setForm(null);
    setSection("videos");
    setActiveVideo(null);
    setMenuOpen(false);
  }

  async function addVideo(v) {
    const next = [...videos, { id: uid(), ...v }];
    setVideos(next);
    await saveJSON("videos", next);
  }
  async function deleteVideo(id) {
    const next = videos.filter((v) => v.id !== id);
    setVideos(next);
    await saveJSON("videos", next);
  }
  async function addPaper(p) {
    const next = [...papers, { id: uid(), ...p }];
    setPapers(next);
    await saveJSON("pastpapers", next);
  }
  async function deletePaper(id) {
    const next = papers.filter((p) => p.id !== id);
    setPapers(next);
    await saveJSON("pastpapers", next);
  }
  async function saveSettings(next) {
    setSettings(next);
    await saveJSON("settings", next);
  }
  async function approveRequest(reqId) {
    const code = genCode();
    const next = requests.map((r) => (r.id === reqId ? { ...r, status: "approved", code } : r));
    setRequests(next);
    await saveJSON("requests", next);
  }
  async function rejectRequest(reqId) {
    const next = requests.map((r) => (r.id === reqId ? { ...r, status: "rejected" } : r));
    setRequests(next);
    await saveJSON("requests", next);
  }

  async function fileRequest(videoId) {
    const next = [
      ...requests,
      { id: uid(), username: currentUser.username, videoId, status: "pending", code: null, timestamp: Date.now() },
    ];
    setRequests(next);
    await saveJSON("requests", next);
  }
  async function redeemCode(videoId, enteredCode) {
    const req = requests.find(
      (r) => r.username === currentUser.username && r.videoId === videoId && r.status === "approved" && r.code === enteredCode.trim()
    );
    if (!req) return { ok: false };
    const nextUnlocks = { ...unlocks, [currentUser.username]: [...new Set([...(unlocks[currentUser.username] || []), videoId])] };
    setUnlocks(nextUnlocks);
    await saveJSON("unlocks", nextUnlocks);
    const nextReqs = requests.map((r) => (r.id === req.id ? { ...r, status: "redeemed" } : r));
    setRequests(nextReqs);
    await saveJSON("requests", nextReqs);
    return { ok: true };
  }

  const isUnlocked = (videoId) => (unlocks[currentUser?.username] || []).includes(videoId);

  if (booting) {
    return (
      <div style={{ minHeight: "100vh", background: BG, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 className="animate-spin" color={GOLD} size={32} />
      </div>
    );
  }

  if (needsAdminSetup) {
    return <AdminSetupScreen error={authError} onCreate={handleCreateAdmin} />;
  }

  if (!currentUser) {
    return <AuthScreen mode={authMode} setMode={setAuthMode} error={authError} onLogin={handleLogin} onSignup={handleSignup} />;
  }

  if (currentUser.role === "admin") {
    return (
      <AdminApp
        currentUser={currentUser}
        onLogout={handleLogout}
        videos={videos}
        papers={papers}
        requests={requests}
        users={users}
        settings={settings}
        adminTab={adminTab}
        setAdminTab={setAdminTab}
        addVideo={addVideo}
        deleteVideo={deleteVideo}
        addPaper={addPaper}
        deletePaper={deletePaper}
        saveSettings={saveSettings}
        approveRequest={approveRequest}
        rejectRequest={rejectRequest}
      />
    );
  }

  return (
    <StudentApp
      currentUser={currentUser}
      onLogout={handleLogout}
      videos={videos}
      papers={papers}
      settings={settings}
      requests={requests}
      menuOpen={menuOpen}
      setMenuOpen={setMenuOpen}
      section={section}
      setSection={setSection}
      subject={subject}
      setSubject={setSubject}
      form={form}
      setForm={setForm}
      activeVideo={activeVideo}
      setActiveVideo={setActiveVideo}
      isUnlocked={isUnlocked}
      fileRequest={fileRequest}
      redeemCode={redeemCode}
    />
  );
}

// ---------- shared design tokens ----------
const BG = "#F7F2E6";
const INK = "#20301F";
const GREEN = "#173B2C";
const GREEN_DARK = "#0F2A1F";
const GOLD = "#D9A13B";
const GOLD_DARK = "#B9832A";
const CARD = "#FFFFFF";
const MUTED = "#6B7568";
const BORDER = "#E4DCC8";

const headingFont = "Georgia, 'Times New Roman', serif";
const bodyFont = "'Segoe UI', system-ui, -apple-system, sans-serif";

// ================= ADMIN SETUP (first run only) =================
function AdminSetupScreen({ error, onCreate }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState("");

  function submit() {
    setLocalError("");
    if (password.length < 6) {
      setLocalError("Password should be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setLocalError("Passwords don't match.");
      return;
    }
    onCreate(name, username, password);
  }

  return (
    <div style={{ minHeight: "100vh", background: GREEN, fontFamily: bodyFont, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "48px 24px 24px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <GraduationCap color={GOLD} size={30} />
          <span style={{ fontFamily: headingFont, fontSize: 30, color: "#fff", fontWeight: 700, letterSpacing: 0.5 }}>Phunzira</span>
        </div>
        <p style={{ color: "#C9D3C4", fontSize: 14, margin: 0 }}>First time here — set up your teacher account.</p>
      </div>

      <div style={{ flex: 1, background: BG, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: "28px 20px 40px", boxShadow: "0 -8px 24px rgba(0,0,0,0.15)" }}>
        <div style={{ maxWidth: 340, margin: "0 auto" }}>
          <div style={{ background: "#FBF2DC", border: `1px solid ${GOLD}`, borderRadius: 12, padding: 12, marginBottom: 18, display: "flex", gap: 10 }}>
            <ShieldAlert size={18} color={GOLD_DARK} style={{ flexShrink: 0, marginTop: 1 }} />
            <p style={{ fontSize: 12, color: INK, margin: 0, lineHeight: 1.5 }}>
              This account controls uploads, payments and student data — pick a username and password only you know.
            </p>
          </div>

          <Field label="Your name">
            <input value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} placeholder="e.g. Blessings" />
          </Field>
          <Field label="Username">
            <input value={username} onChange={(e) => setUsername(e.target.value)} style={inputStyle} placeholder="username" autoCapitalize="none" />
          </Field>
          <Field label="Password">
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" style={inputStyle} placeholder="At least 6 characters" />
          </Field>
          <Field label="Confirm password">
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} type="password" style={inputStyle} placeholder="••••••••" />
          </Field>

          {(localError || error) && <p style={{ color: "#B4432E", fontSize: 13, marginTop: 4, marginBottom: 10 }}>{localError || error}</p>}

          <button
            onClick={submit}
            style={{
              width: "100%", marginTop: 8, padding: "13px 0", borderRadius: 12, border: "none", cursor: "pointer",
              background: GOLD, color: GREEN_DARK, fontWeight: 700, fontSize: 15, fontFamily: bodyFont,
            }}
          >
            Create teacher account
          </button>
        </div>
      </div>
    </div>
  );
}

// ================= AUTH SCREEN =================
function AuthScreen({ mode, setMode, error, onLogin, onSignup }) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [studentForm, setStudentForm] = useState("");

  return (
    <div style={{ minHeight: "100vh", background: GREEN, fontFamily: bodyFont, display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "48px 24px 24px", textAlign: "center" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <GraduationCap color={GOLD} size={30} />
          <span style={{ fontFamily: headingFont, fontSize: 30, color: "#fff", fontWeight: 700, letterSpacing: 0.5 }}>Phunzira</span>
        </div>
        <p style={{ color: "#C9D3C4", fontSize: 14, margin: 0 }}>Lessons by subject. Your form. Your pace.</p>
      </div>

      <div style={{ flex: 1, background: BG, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: "28px 20px 40px", boxShadow: "0 -8px 24px rgba(0,0,0,0.15)" }}>
        <div style={{ display: "flex", borderRadius: 12, background: "#EFE7D2", padding: 4, marginBottom: 22, maxWidth: 340, margin: "0 auto 22px" }}>
          {["login", "signup"].map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                flex: 1, padding: "10px 0", borderRadius: 9, border: "none", cursor: "pointer",
                fontFamily: bodyFont, fontWeight: 600, fontSize: 14,
                background: mode === m ? GREEN : "transparent",
                color: mode === m ? "#fff" : INK,
              }}
            >
              {m === "login" ? "Log in" : "Sign up"}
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
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" style={inputStyle} placeholder="••••••••" />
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
                      background: studentForm === f ? GREEN : "#fff",
                      color: studentForm === f ? "#fff" : INK,
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </Field>
          )}

          {error && <p style={{ color: "#B4432E", fontSize: 13, marginTop: 4, marginBottom: 10 }}>{error}</p>}

          <button
            onClick={() => (mode === "login" ? onLogin(username, password) : onSignup(name, username, password, studentForm))}
            style={{
              width: "100%", marginTop: 8, padding: "13px 0", borderRadius: 12, border: "none", cursor: "pointer",
              background: GOLD, color: GREEN_DARK, fontWeight: 700, fontSize: 15, fontFamily: bodyFont,
            }}
          >
            {mode === "login" ? "Log in" : "Create account"}
          </button>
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

// ================= TOP BAR =================
function TopBar({ title, onMenu, onLogout, onBack, right }) {
  return (
    <div style={{
      background: GREEN, color: "#fff", padding: "16px 18px", display: "flex", alignItems: "center",
      justifyContent: "space-between", position: "sticky", top: 0, zIndex: 20,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {onBack ? (
          <button onClick={onBack} style={iconBtnStyle}><ChevronLeft size={22} color="#fff" /></button>
        ) : onMenu ? (
          <button onClick={onMenu} style={iconBtnStyle}><Menu size={22} color="#fff" /></button>
        ) : (
          <span style={{ width: 22 }} />
        )}
        <span style={{ fontFamily: headingFont, fontSize: 19, fontWeight: 700 }}>{title}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {right}
        <button onClick={onLogout} style={iconBtnStyle}><LogOut size={19} color="#fff" /></button>
      </div>
    </div>
  );
}
const iconBtnStyle = { background: "transparent", border: "none", cursor: "pointer", padding: 6, display: "flex" };

// ================= SUBJECT DRAWER =================
function SubjectDrawer({ open, onClose, onPick }) {
  if (!open) return null;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 30, display: "flex" }}>
      <div onClick={onClose} style={{ flex: 1, background: "rgba(15,20,15,0.45)" }} />
      <div style={{ width: "78%", maxWidth: 320, background: BG, height: "100%", boxShadow: "-6px 0 20px rgba(0,0,0,0.2)", padding: 20, overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <span style={{ fontFamily: headingFont, fontSize: 18, fontWeight: 700, color: INK }}>Choose a subject</span>
          <button onClick={onClose} style={{ ...iconBtnStyle, padding: 4 }}><X size={20} color={INK} /></button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {SUBJECTS.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                onClick={() => onPick(s.id)}
                style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "13px 14px", borderRadius: 12,
                  border: `1px solid ${BORDER}`, background: "#fff", cursor: "pointer", textAlign: "left",
                }}
              >
                <Icon size={20} color={GOLD_DARK} />
                <span style={{ fontFamily: bodyFont, fontSize: 15, fontWeight: 600, color: INK }}>{s.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ================= STUDENT APP =================
function StudentApp(props) {
  const {
    currentUser, onLogout, videos, papers, settings, requests,
    menuOpen, setMenuOpen, section, setSection,
    subject, setSubject, form, setForm, activeVideo, setActiveVideo,
    isUnlocked, fileRequest, redeemCode,
  } = props;

  const subjectMeta = SUBJECTS.find((s) => s.id === subject);

  function goPastPapers() {
    setSection("pastpapers");
    setSubject(null);
    setForm(null);
    setMenuOpen(false);
  }
  function goHome() {
    setSection("videos");
    setSubject(null);
    setForm(currentUser.form);
    setMenuOpen(false);
  }

  let title = "Phunzira";
  if (section === "pastpapers") title = "Past Papers";
  if (section === "videos" && subjectMeta) title = subjectMeta.name;

  return (
    <div style={{ minHeight: "100vh", background: BG, fontFamily: bodyFont }}>
      <TopBar
        title={title}
        onMenu={() => setMenuOpen(true)}
        onLogout={onLogout}
        onBack={subject || section === "pastpapers" ? goHome : null}
        right={
          <button
            onClick={goPastPapers}
            title="Past papers"
            style={{ ...iconBtnStyle, background: section === "pastpapers" ? "rgba(255,255,255,0.15)" : "transparent", borderRadius: 8 }}
          >
            <ScrollText size={19} color="#fff" />
          </button>
        }
      />
      <SubjectDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onPick={(s) => {
          setSection("videos");
          setSubject(s);
          setForm(currentUser.form);
          setMenuOpen(false);
        }}
      />

      <div style={{ padding: "16px 16px 90px" }}>
        <div style={{ marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 13, color: MUTED }}>
            Welcome, <strong style={{ color: INK }}>{currentUser.name}</strong>
          </span>
          <span style={{ fontSize: 12, background: "#EFE7D2", padding: "4px 10px", borderRadius: 20, color: GREEN_DARK, fontWeight: 700 }}>
            {currentUser.form}
          </span>
        </div>

        {section === "videos" && !subject && <EmptyPrompt icon={Menu} text="Tap the menu (top-left) to choose a subject." />}

        {section === "videos" && subject && (
          <>
            <FormPicker form={form} setForm={setForm} />
            <VideoGrid
              videos={videos.filter((v) => v.subject === subject && v.form === form)}
              isUnlocked={isUnlocked}
              onOpen={setActiveVideo}
            />
          </>
        )}

        {section === "pastpapers" && (
          <PastPapersBrowser papers={papers} subject={subject} setSubject={setSubject} form={form} setForm={setForm} />
        )}
      </div>

      {activeVideo && (
        <VideoModal
          video={activeVideo}
          onClose={() => setActiveVideo(null)}
          unlocked={isUnlocked(activeVideo.id)}
          settings={settings}
          requests={requests.filter((r) => r.username === currentUser.username && r.videoId === activeVideo.id)}
          onFileRequest={() => fileRequest(activeVideo.id)}
          onRedeem={(code) => redeemCode(activeVideo.id, code)}
        />
      )}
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

function FormPicker({ form, setForm }) {
  return (
    <div style={{ display: "flex", gap: 8, marginBottom: 16, overflowX: "auto" }}>
      {FORMS.map((f) => (
        <button
          key={f}
          onClick={() => setForm(f)}
          style={{
            padding: "8px 16px", borderRadius: 20, whiteSpace: "nowrap", cursor: "pointer", fontSize: 13.5, fontWeight: 600,
            border: `1.5px solid ${form === f ? GREEN : BORDER}`,
            background: form === f ? GREEN : "#fff",
            color: form === f ? "#fff" : INK,
          }}
        >
          {f}
        </button>
      ))}
    </div>
  );
}

function VideoGrid({ videos, isUnlocked, onOpen }) {
  if (videos.length === 0) {
    return <EmptyPrompt icon={Play} text="No videos here yet for this subject and class." />;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {videos.map((v) => {
        const free = Number(v.price) === 0;
        const unlocked = free || isUnlocked(v.id);
        return (
          <button
            key={v.id}
            onClick={() => onOpen(v)}
            style={{
              display: "flex", alignItems: "center", gap: 14, background: CARD, border: `1px solid ${BORDER}`,
              borderRadius: 14, padding: 14, cursor: "pointer", textAlign: "left",
            }}
          >
            <div style={{
              width: 52, height: 52, borderRadius: 12, background: unlocked ? "#EAF3EA" : "#F3EBD8",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}>
              {unlocked ? <Play size={20} color={GREEN} /> : <Lock size={19} color={GOLD_DARK} />}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: 14.5, color: INK, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v.title}</p>
              <p style={{ margin: "3px 0 0", fontSize: 12.5, color: MUTED }}>
                {free ? "Free" : `MWK ${Number(v.price).toLocaleString()}`}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function VideoModal({ video, onClose, unlocked, settings, requests, onFileRequest, onRedeem }) {
  const [code, setCode] = useState("");
  const [redeemMsg, setRedeemMsg] = useState("");
  const latest = requests[requests.length - 1];

  async function handleRedeem() {
    const res = await onRedeem(code);
    setRedeemMsg(res.ok ? "success" : "fail");
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(10,15,10,0.6)", zIndex: 40, display: "flex", alignItems: "flex-end" }}>
      <div style={{ background: BG, width: "100%", maxHeight: "88vh", overflowY: "auto", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 16, margin: 0, color: INK, paddingRight: 10 }}>{video.title}</p>
          <button onClick={onClose} style={{ ...iconBtnStyle, flexShrink: 0 }}><X size={22} color={INK} /></button>
        </div>

        {unlocked ? (
          <div style={{ borderRadius: 12, overflow: "hidden", background: "#000", aspectRatio: "16/9" }}>
            {video.url.match(/youtu/) ? (
              <iframe src={toEmbedUrl(video.url)} title={video.title} style={{ width: "100%", height: "100%", border: "none" }} allowFullScreen />
            ) : (
              <video src={video.url} controls style={{ width: "100%", height: "100%" }} />
            )}
          </div>
        ) : (
          <PaymentFlow
            video={video}
            settings={settings}
            latestRequest={latest}
            onFileRequest={onFileRequest}
            code={code}
            setCode={setCode}
            onRedeem={handleRedeem}
            redeemMsg={redeemMsg}
          />
        )}
      </div>
    </div>
  );
}

function PaymentFlow({ video, settings, latestRequest, onFileRequest, code, setCode, onRedeem, redeemMsg }) {
  const status = latestRequest?.status;
  const canPay = !status || status === "rejected";

  return (
    <div>
      <div style={{ background: "#FBF2DC", border: `1px solid ${GOLD}`, borderRadius: 12, padding: 14, marginBottom: 14 }}>
        <p style={{ margin: 0, fontSize: 13.5, color: GREEN_DARK, fontWeight: 700 }}>
          This lesson costs MWK {Number(video.price).toLocaleString()}
        </p>
      </div>

      {status === "rejected" && (
        <p style={{ fontSize: 13, color: "#B4432E", marginBottom: 12 }}>
          Your last payment couldn't be confirmed. You can try again below.
        </p>
      )}

      {canPay && (
        <>
          <p style={{ fontSize: 13.5, color: INK, lineHeight: 1.6 }}>
            Send the amount above using mobile money, using your username as the reference, then tap
            "I've paid" below. Your teacher will confirm the payment and send you a verification code.
          </p>
          <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
            <div style={payBtnStyle("#E4002B")}>
              <Smartphone size={16} /> Airtel Money<br /><span style={{ fontWeight: 400, fontSize: 11 }}>{settings.airtelNumber}</span>
            </div>
            <div style={payBtnStyle("#FFC20E", "#1a1a1a")}>
              <Smartphone size={16} /> TNM Mpamba<br /><span style={{ fontWeight: 400, fontSize: 11 }}>{settings.tnmNumber}</span>
            </div>
          </div>
          <button onClick={onFileRequest} style={primaryBtn}>I've paid — notify my teacher</button>
        </>
      )}

      {status === "pending" && (
        <div style={{ textAlign: "center", padding: "20px 0" }}>
          <Clock size={26} color={GOLD_DARK} style={{ marginBottom: 8 }} />
          <p style={{ fontSize: 13.5, color: INK, margin: 0 }}>Waiting for your teacher to confirm your payment. Check back soon.</p>
        </div>
      )}

      {(status === "approved" || redeemMsg === "fail") && (
        <div>
          <p style={{ fontSize: 13.5, color: INK, marginBottom: 10 }}>
            Payment confirmed. Enter the verification code your teacher sent you:
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code" style={{ ...inputStyle, flex: 1 }} />
            <button onClick={onRedeem} style={{ ...primaryBtn, width: "auto", padding: "0 18px" }}>
              <KeyRound size={16} />
            </button>
          </div>
          {redeemMsg === "fail" && <p style={{ color: "#B4432E", fontSize: 12.5, marginTop: 6 }}>That code doesn't match. Try again.</p>}
        </div>
      )}

      {status === "redeemed" && (
        <div style={{ textAlign: "center", padding: "20px 0" }}>
          <CheckCircle2 size={26} color={GREEN} style={{ marginBottom: 8 }} />
          <p style={{ fontSize: 13.5, color: INK, margin: 0 }}>Unlocked! Close and reopen this lesson to watch.</p>
        </div>
      )}
    </div>
  );
}

const payBtnStyle = (bg, color = "#fff") => ({
  flex: 1, background: bg, color, borderRadius: 12, padding: "10px 8px", textAlign: "center",
  fontSize: 12.5, fontWeight: 700, display: "flex", flexDirection: "column",
  alignItems: "center", gap: 4, lineHeight: 1.3,
});
const primaryBtn = {
  width: "100%", padding: "13px 0", borderRadius: 12, border: "none", cursor: "pointer",
  background: GREEN, color: "#fff", fontWeight: 700, fontSize: 14.5, fontFamily: bodyFont,
  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
};

function PastPapersBrowser({ papers, subject, setSubject, form, setForm }) {
  if (!subject) {
    return (
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        {SUBJECTS.map((s) => {
          const Icon = s.icon;
          return (
            <button key={s.id} onClick={() => setSubject(s.id)} style={{
              background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 16, cursor: "pointer",
              display: "flex", flexDirection: "column", gap: 8, alignItems: "flex-start",
            }}>
              <Icon size={20} color={GOLD_DARK} />
              <span style={{ fontSize: 13, fontWeight: 700, color: INK }}>{s.name}</span>
            </button>
          );
        })}
      </div>
    );
  }
  if (!form) return <FormPicker form={form} setForm={setForm} />;
  const list = papers.filter((p) => p.subject === subject && p.form === form);
  return (
    <div>
      <FormPicker form={form} setForm={setForm} />
      {list.length === 0 ? (
        <EmptyPrompt icon={FileText} text="No past papers here yet." />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {list.map((p) => (
            <a key={p.id} href={p.url} target="_blank" rel="noreferrer" style={{
              display: "flex", alignItems: "center", gap: 12, background: CARD, border: `1px solid ${BORDER}`,
              borderRadius: 12, padding: 13, textDecoration: "none",
            }}>
              <FileText size={20} color={GREEN} />
              <span style={{ fontSize: 14, fontWeight: 600, color: INK }}>{p.title}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ================= ADMIN APP =================
function AdminApp(props) {
  const {
    currentUser, onLogout, videos, papers, requests, users, settings,
    adminTab, setAdminTab, addVideo, deleteVideo, addPaper, deletePaper,
    saveSettings, approveRequest, rejectRequest,
  } = props;

  const tabs = [
    { id: "upload", label: "Upload video" },
    { id: "papers", label: "Past papers" },
    { id: "requests", label: "Payment requests" },
    { id: "manage", label: "Manage" },
    { id: "settings", label: "Payment numbers" },
  ];

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div style={{ minHeight: "100vh", background: BG, fontFamily: bodyFont }}>
      <TopBar title="Phunzira · Teacher" onLogout={onLogout} onBack={null} />
      <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "12px 14px 0" }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setAdminTab(t.id)}
            style={{
              whiteSpace: "nowrap", padding: "8px 14px", borderRadius: 20, cursor: "pointer", fontSize: 12.5, fontWeight: 600,
              border: `1.5px solid ${adminTab === t.id ? GREEN : BORDER}`,
              background: adminTab === t.id ? GREEN : "#fff",
              color: adminTab === t.id ? "#fff" : INK, position: "relative",
            }}
          >
            {t.label}
            {t.id === "requests" && pendingCount > 0 && (
              <span style={{
                position: "absolute", top: -4, right: -4, background: "#B4432E", color: "#fff", borderRadius: 10,
                fontSize: 10, width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center",
              }}>{pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      <div style={{ padding: 16 }}>
        {adminTab === "upload" && <UploadVideoForm onAdd={addVideo} />}
        {adminTab === "papers" && <UploadPaperForm onAdd={addPaper} papers={papers} onDelete={deletePaper} />}
        {adminTab === "requests" && (
          <RequestsPanel requests={requests} users={users} videos={videos} onApprove={approveRequest} onReject={rejectRequest} />
        )}
        {adminTab === "manage" && <ManageContent videos={videos} onDelete={deleteVideo} />}
        {adminTab === "settings" && <SettingsForm settings={settings} onSave={saveSettings} />}
      </div>
    </div>
  );
}

function SectionCard({ children }) {
  return <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: 16 }}>{children}</div>;
}
function Select({ value, onChange, options, placeholder }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle }}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value || o} value={o.value || o}>{o.label || o}</option>
      ))}
    </select>
  );
}

function UploadVideoForm({ onAdd }) {
  const [title, setTitle] = useState("");
  const [subj, setSubj] = useState("");
  const [f, setF] = useState("");
  const [url, setUrl] = useState("");
  const [price, setPrice] = useState("0");
  const [msg, setMsg] = useState("");

  function submit() {
    if (!title || !subj || !f || !url) {
      setMsg("Please fill in every field.");
      return;
    }
    onAdd({ title, subject: subj, form: f, url, price: Number(price) || 0 });
    setTitle(""); setSubj(""); setF(""); setUrl(""); setPrice("0");
    setMsg("Video added.");
    setTimeout(() => setMsg(""), 2500);
  }

  return (
    <SectionCard>
      <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 16, marginTop: 0 }}>Upload a video</p>
      <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} placeholder="e.g. Photosynthesis explained" /></Field>
      <Field label="Subject"><Select value={subj} onChange={setSubj} placeholder="Select subject" options={SUBJECTS.map((s) => ({ value: s.id, label: s.name }))} /></Field>
      <Field label="Class"><Select value={f} onChange={setF} placeholder="Select class" options={FORMS} /></Field>
      <Field label="Video link (YouTube or direct video URL)"><input value={url} onChange={(e) => setUrl(e.target.value)} style={inputStyle} placeholder="https://youtube.com/watch?v=..." /></Field>
      <Field label="Price in MWK (0 = free)"><input value={price} onChange={(e) => setPrice(e.target.value)} type="number" style={inputStyle} /></Field>
      {msg && <p style={{ fontSize: 12.5, color: GREEN, marginBottom: 10 }}>{msg}</p>}
      <button onClick={submit} style={primaryBtn}><Plus size={16} /> Add video</button>
    </SectionCard>
  );
}

function UploadPaperForm({ onAdd, papers, onDelete }) {
  const [title, setTitle] = useState("");
  const [subj, setSubj] = useState("");
  const [f, setF] = useState("");
  const [url, setUrl] = useState("");
  const [msg, setMsg] = useState("");

  function submit() {
    if (!title || !subj || !f || !url) {
      setMsg("Please fill in every field.");
      return;
    }
    onAdd({ title, subject: subj, form: f, url });
    setTitle(""); setSubj(""); setF(""); setUrl("");
    setMsg("Past paper added.");
    setTimeout(() => setMsg(""), 2500);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionCard>
        <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 16, marginTop: 0 }}>Upload a past paper</p>
        <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} placeholder="e.g. 2023 Form 4 Physics — Paper 1" /></Field>
        <Field label="Subject"><Select value={subj} onChange={setSubj} placeholder="Select subject" options={SUBJECTS.map((s) => ({ value: s.id, label: s.name }))} /></Field>
        <Field label="Class"><Select value={f} onChange={setF} placeholder="Select class" options={FORMS} /></Field>
        <Field label="Link to file (PDF, Google Drive, etc.)"><input value={url} onChange={(e) => setUrl(e.target.value)} style={inputStyle} placeholder="https://drive.google.com/..." /></Field>
        {msg && <p style={{ fontSize: 12.5, color: GREEN, marginBottom: 10 }}>{msg}</p>}
        <button onClick={submit} style={primaryBtn}><Plus size={16} /> Add past paper</button>
      </SectionCard>

      <SectionCard>
        <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 15, marginTop: 0 }}>Uploaded past papers ({papers.length})</p>
        {papers.length === 0 ? <p style={{ fontSize: 13, color: MUTED }}>None yet.</p> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {papers.map((p) => (
              <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${BORDER}` }}>
                <span style={{ fontSize: 13 }}>{p.title} <span style={{ color: MUTED }}>· {p.form}</span></span>
                <button onClick={() => onDelete(p.id)} style={{ ...iconBtnStyle }}><Trash2 size={16} color="#B4432E" /></button>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function ManageContent({ videos, onDelete }) {
  return (
    <SectionCard>
      <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 16, marginTop: 0 }}>Your videos ({videos.length})</p>
      {videos.length === 0 ? <p style={{ fontSize: 13, color: MUTED }}>None yet.</p> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {videos.map((v) => (
            <div key={v.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: `1px solid ${BORDER}` }}>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 600 }}>{v.title}</p>
                <p style={{ margin: 0, fontSize: 11.5, color: MUTED }}>
                  {SUBJECTS.find((s) => s.id === v.subject)?.name} · {v.form} · {Number(v.price) === 0 ? "Free" : `MWK ${v.price}`}
                </p>
              </div>
              <button onClick={() => onDelete(v.id)} style={{ ...iconBtnStyle }}><Trash2 size={16} color="#B4432E" /></button>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function RequestsPanel({ requests, users, videos, onApprove, onReject }) {
  const pending = requests.filter((r) => r.status === "pending");
  const others = requests.filter((r) => r.status !== "pending").sort((a, b) => b.timestamp - a.timestamp).slice(0, 15);

  function label(r) {
    const v = videos.find((v) => v.id === r.videoId);
    const u = users[r.username];
    return { student: u?.name || r.username, video: v?.title || "(deleted video)", price: v?.price };
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <SectionCard>
        <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 16, marginTop: 0 }}>Pending payments ({pending.length})</p>
        {pending.length === 0 ? <p style={{ fontSize: 13, color: MUTED }}>Nothing waiting for approval.</p> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {pending.map((r) => {
              const l = label(r);
              return (
                <div key={r.id} style={{ border: `1px solid ${BORDER}`, borderRadius: 10, padding: 12 }}>
                  <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600 }}>{l.student}</p>
                  <p style={{ margin: "2px 0 10px", fontSize: 12.5, color: MUTED }}>{l.video} · MWK {l.price}</p>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button onClick={() => onApprove(r.id)} style={{ ...primaryBtn, flex: 1, padding: "9px 0", fontSize: 13 }}>Confirm payment</button>
                    <button onClick={() => onReject(r.id)} style={{ flex: 1, padding: "9px 0", borderRadius: 12, border: `1.5px solid #B4432E`, background: "#fff", color: "#B4432E", fontWeight: 700, fontSize: 13, cursor: "pointer" }}>Reject</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard>
        <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 15, marginTop: 0 }}>Recent activity</p>
        {others.length === 0 ? <p style={{ fontSize: 13, color: MUTED }}>Nothing yet.</p> : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {others.map((r) => {
              const l = label(r);
              return (
                <div key={r.id} style={{ fontSize: 12.5, padding: "6px 0", borderBottom: `1px solid ${BORDER}` }}>
                  <strong>{l.student}</strong> · {l.video} —{" "}
                  <span style={{ color: r.status === "rejected" ? "#B4432E" : GREEN }}>{r.status}</span>
                  {r.code && r.status === "approved" && <> · code: <strong>{r.code}</strong> (send this to the student)</>}
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

function SettingsForm({ settings, onSave }) {
  const [airtel, setAirtel] = useState(settings.airtelNumber);
  const [tnm, setTnm] = useState(settings.tnmNumber);
  const [msg, setMsg] = useState("");
  return (
    <SectionCard>
      <p style={{ fontFamily: headingFont, fontWeight: 700, fontSize: 16, marginTop: 0 }}>Your payment numbers</p>
      <p style={{ fontSize: 12.5, color: MUTED, marginTop: -6, marginBottom: 14 }}>Shown to students during checkout so they know where to send money.</p>
      <Field label="Airtel Money number"><input value={airtel} onChange={(e) => setAirtel(e.target.value)} style={inputStyle} /></Field>
      <Field label="TNM Mpamba number"><input value={tnm} onChange={(e) => setTnm(e.target.value)} style={inputStyle} /></Field>
      <button onClick={() => { onSave({ airtelNumber: airtel, tnmNumber: tnm }); setMsg("Saved."); setTimeout(() => setMsg(""), 2000); }} style={primaryBtn}>Save</button>
      {msg && <p style={{ fontSize: 12.5, color: GREEN, marginTop: 8 }}>{msg}</p>}
      <div style={{ marginTop: 18, padding: 12, background: "#FBF2DC", borderRadius: 10, display: "flex", gap: 10 }}>
        <ShieldAlert size={18} color={GOLD_DARK} style={{ flexShrink: 0, marginTop: 1 }} />
        <p style={{ fontSize: 11.5, color: INK, margin: 0, lineHeight: 1.5 }}>
          This still confirms payments manually rather than through a real Airtel/TNM merchant API,
          and account passwords aren't encrypted — fine for a small pilot, but don't scale this up
          with real money and real student data without hardening it further.
        </p>
      </div>
    </SectionCard>
  );
}