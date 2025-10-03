import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Trophy, UserPlus, Mail, Building2, Briefcase, User, Star } from "lucide-react";

// --- Minimal UI primitives (blue-themed to match the 2nd mockup)
const Card = ({ className = "", children }) => (
  <div className={`rounded-2xl border border-blue-500/20 bg-blue-900/30 backdrop-blur-xl shadow-xl ${className}`}>{children}</div>
);

const CardContent = ({ className = "", children }) => (
  <div className={`p-6 ${className}`}>{children}</div>
);

const Button = ({ className = "", children, ...props }) => (
  <button
    className={`px-4 py-2 rounded-2xl shadow transition active:scale-[0.99]
                bg-gradient-to-b from-yellow-400 to-yellow-500 text-black font-semibold
                hover:shadow-yellow-500/30 ${className}`}
    {...props}
  >
    {children}
  </button>
);

const Input = ({ className = "", ...props }) => (
  <input
    className={`w-full rounded-xl border border-blue-500/30 bg-blue-800/50
                px-3 py-2 outline-none focus:ring-2 focus:ring-yellow-400/50
                text-white placeholder-blue-300/50 ${className}`}
    {...props}
  />
);

const Label = ({ className = "", children, htmlFor }) => (
  <label className={`block text-sm font-semibold text-blue-200 mb-1 ${className}`} htmlFor={htmlFor}>
    {children}
  </label>
);

const Badge = ({ className = "", children, variant = "default" }) => (
  <span
    className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
      variant === "complete" ? "bg-green-500/20 text-green-300 border border-green-500/30" :
      variant === "champion" ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30" :
      variant === "elite" ? "bg-purple-500/20 text-purple-300 border border-purple-500/30" :
      "bg-gray-500/20 text-gray-300 border border-gray-500/30"
    } ${className}`}
  >
    {children}
  </span>
);

// --- Local storage store
const STORAGE_KEY = "leaderboard_entries_v1";
const DataStore = {
  list() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
  add(entry) {
    const items = DataStore.list();
    items.push(entry);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  },
  clear() {
    localStorage.removeItem(STORAGE_KEY);
  },
};

// --- Helpers
const emailOk = (v) => /.+@.+\..+/.test(String(v).trim());
const nonEmpty = (v) => String(v || "").trim().length > 0;
const nowIso = () => new Date().toISOString();
const formatTime = (s) => {
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 0) return "—";
  const m = Math.floor(n / 60);
  const sec = (n - m * 60).toFixed(2);
  return `${m}:${sec.padStart(5, "0")}`;
};

// Simple status assignment based on rank (customize as needed)
const getStatus = (rank) => {
  if (rank === 1) return "Champion";
  if (rank <= 3) return "Elite";
  return "Complete";
};

// --- Components
function EmptyState({ icon, title, subtitle, cta }) {
  const Icon = icon;
  return (
    <Card className="text-center">
      <CardContent>
        <div className="flex flex-col items-center gap-3">
          <Icon className="w-10 h-10 text-yellow-400" />
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <p className="text-blue-300 max-w-md">{subtitle}</p>
          {cta}
        </div>
      </CardContent>
    </Card>
  );
}

function PageHeader({ current, onNavigate, timeStr }) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-yellow-400 text-black grid place-items-center shadow-lg">
          <Trophy className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-wide text-white">LEADERBOARD</h1>
          <p className="text-sm text-yellow-300">DIGGER CHALLENGE Convention Championship</p>
        </div>
      </div>
      <div className="flex items-center justify-between w-full sm:w-auto gap-3">
        <div className="text-right">
          <div className="text-yellow-400 font-extrabold tracking-widest text-xl">
            {timeStr}
          </div>
          <div className="text-xs text-blue-300 -mt-1">Live Time</div>
        </div>
        <div className="flex gap-2">
          <Button
            className={`bg-blue-800/50 text-white border border-blue-500/30 ${current === "form" ? "ring-2 ring-yellow-400/30" : ""}`}
            onClick={() => onNavigate("form")}
          >
            <UserPlus className="w-4 h-4 mr-2" /> Info Capture
          </Button>
          <Button
            className={`bg-blue-800/50 text-white border border-blue-500/30 ${current === "board" ? "ring-2 ring-yellow-400/30" : ""}`}
            onClick={() => onNavigate("board")}
          >
            <Trophy className="w-4 h-4 mr-2" /> Leaderboard
          </Button>
        </div>
      </div>
    </div>
  );
}

function InfoForm({ onSaved }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [timeSec, setTimeSec] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setOk(false);
    setSubmitting(true);

    if (!nonEmpty(firstName) || !nonEmpty(lastName) || !nonEmpty(company) || !nonEmpty(role)) {
      setError("Please fill in all fields.");
      setSubmitting(false);
      return;
    }
    if (!emailOk(email)) {
      setError("Please enter a valid email address.");
      setSubmitting(false);
      return;
    }
    const t = Number(timeSec);
    if (!Number.isFinite(t) || t <= 0) {
      setError("Please enter a valid time in seconds (e.g., 65.78).");
      setSubmitting(false);
      return;
    }

    const entry = {
      id: crypto.randomUUID(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      company: company.trim(),
      role: role.trim(),
      email: email.trim(),
      createdAt: nowIso(),
      time: t,
    };

    DataStore.add(entry);
    setOk(true);
    setFirstName("");
    setLastName("");
    setCompany("");
    setRole("");
    setEmail("");
    setTimeSec("");
    setSubmitting(false);
    onSaved?.(entry);
  };

  const handleReset = () => {
    if (window.confirm("Clear all entries? This can't be undone.")) {
      DataStore.clear();
    }
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardContent>
        <h2 className="text-2xl font-bold text-white mb-6 text-center">Submit Your Time</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="first">First Name</Label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 w-4 h-4 text-blue-400" />
              <Input id="first" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Mike" className="pl-9" />
            </div>
          </div>
          <div>
            <Label htmlFor="last">Last Name</Label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 w-4 h-4 text-blue-400" />
              <Input id="last" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Johnson" className="pl-9" />
            </div>
          </div>
          <div>
            <Label htmlFor="company">Company</Label>
            <div className="relative">
              <Building2 className="absolute left-3 top-2.5 w-4 h-4 text-blue-400" />
              <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Rigoby Inc." className="pl-9" />
            </div>
          </div>
          <div>
            <Label htmlFor="role">Role</Label>
            <div className="relative">
              <Briefcase className="absolute left-3 top-2.5 w-4 h-4 text-blue-400" />
              <Input id="role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Developer" className="pl-9" />
            </div>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="time">Time (seconds)</Label>
            <div className="relative">
              <Trophy className="absolute left-3 top-2.5 w-4 h-4 text-yellow-400" />
              <Input
                id="time"
                type="number"
                step="0.01"
                min="0.01"
                value={timeSec}
                onChange={(e) => setTimeSec(e.target.value)}
                placeholder="e.g. 65.78"
                className="pl-9"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-4 h-4 text-blue-400" />
              <Input id="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@rigoby.com" className="pl-9" />
            </div>
          </div>

          {error && <div className="md:col-span-2 text-sm text-red-400 font-medium">{error}</div>}
          {ok && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="md:col-span-2 text-sm text-green-400 font-medium text-center">
              Saved! Your entry has been added to the leaderboard.
            </motion.div>
          )}

          <div className="md:col-span-2 flex gap-2 justify-center">
            <Button type="submit" className="bg-yellow-500 text-black" disabled={submitting}>
              <Plus className="w-4 h-4 mr-2" /> {submitting ? "Submitting..." : "Submit"}
            </Button>
            <Button type="button" onClick={handleReset} className="bg-blue-800/50 text-white border border-blue-500/30" disabled={submitting}>
              Reset All
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Leaderboard() {
  const [items, setItems] = useState([]);
  const [viewers] = useState(123); // Static for demo; could be dynamic via API

  useEffect(() => {
    const load = () => setItems(DataStore.list());
    load();
    const onStorage = () => load();
    window.addEventListener("storage", onStorage);
    const poll = setInterval(load, 10000);
    return () => {
      window.removeEventListener("storage", onStorage);
      clearInterval(poll);
    };
  }, []);

  const ordered = useMemo(() => {
    return [...items].sort((a, b) => a.time - b.time);
  }, [items]);

  const top3 = ordered.slice(0, 3);
  const participants = ordered.length;

  if (ordered.length === 0) {
    return (
      <EmptyState
        icon={Trophy}
        title="No entries yet"
        subtitle="Submit your best time to kick off the rankings!"
        cta={<span className="text-sm text-blue-300">Head to Info Capture to get started.</span>}
      />
    );
  }

  return (
    <div className="space-y-8">
      {/* stats row */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-blue-200">
        <div className="flex items-center gap-1">
          <Star className="w-4 h-4 text-yellow-400" />
          <span className="text-sm">{viewers} Viewers</span>
        </div>
        {participants > 0 && (
          <div className="flex items-center gap-1">
            <Star className="w-4 h-4 text-yellow-400" />
            <span className="text-sm">Best Time: {formatTime(ordered[0]?.time)}</span>
          </div>
        )}
      </div>

      {/* podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {top3.map((p, i) => {
          const isFirst = i === 0;
          const isSecond = i === 1;
          const isThird = i === 2;
          const rank = i + 1;
          return (
            <div
              key={p.id}
              className={`rounded-2xl border px-6 py-6 shadow-xl backdrop-blur-md ${
                isFirst
                  ? "bg-gradient-to-b from-yellow-400/20 to-orange-500/20 text-white border-yellow-500/30"
                  : isSecond
                  ? "bg-gradient-to-b from-blue-500/20 to-blue-600/20 text-white border-blue-500/30"
                  : isThird
                  ? "bg-gradient-to-b from-orange-500/20 to-red-500/20 text-white border-orange-500/30"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-full grid place-items-center font-bold text-white ${
                  isFirst ? "bg-yellow-500" : isSecond ? "bg-blue-500" : "bg-orange-500"
                }`}>
                  {rank}
                </div>
                {isFirst && (
                  <div className="w-10 h-10 rounded-full bg-yellow-400 grid place-items-center text-black font-bold shadow-lg">👑</div>
                )}
              </div>
              <div className="text-xl font-bold text-white mb-1">{p.firstName} {p.lastName}</div>
              <div className="text-lg font-semibold text-yellow-300 mb-2">⏱ {formatTime(p.time)}</div>
              <div className="text-sm text-blue-300 mb-1">{p.company}</div>
              <div className="text-sm text-blue-300">{p.role}</div>
              <div className="flex justify-between items-center mt-4">
                <Badge variant={getStatus(rank)}>{getStatus(rank)}</Badge>
                <div className="text-xs text-blue-400 opacity-70">Submitted: {new Date(p.createdAt).toLocaleTimeString()}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* full table */}
      <Card className="bg-blue-900/20 backdrop-blur border border-blue-500/20 text-white">
        <CardContent>
          <h3 className="text-center font-bold text-xl mb-4 text-white">Complete Rankings</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left uppercase tracking-wide text-blue-300">
                  <th className="py-3 pr-4">Rank</th>
                  <th className="py-3 pr-4">Player Name</th>
                  <th className="py-3 pr-4">Time</th>
                  <th className="py-3 pr-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {ordered.map((e, idx) => {
                  const rank = idx + 1;
                  return (
                    <tr key={e.id} className="border-t border-blue-500/10">
                      <td className="py-3 pr-4 font-bold text-white">{rank}</td>
                      <td className="py-3 pr-4 text-white">{e.firstName} {e.lastName}</td>
                      <td className="py-3 pr-4 font-semibold text-yellow-300">{formatTime(e.time)}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={getStatus(rank)}>{getStatus(rank)}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// --- Main App
export default function App() {
  const [page, setPage] = useState(() =>
    location.hash?.includes("leaderboard") ? "board" : "form"
  );

  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const hh = String(time.getHours()).padStart(2, "0");
  const mm = String(time.getMinutes()).padStart(2, "0");
  const ss = String(time.getSeconds()).padStart(2, "0");
  const timeStr = `${hh}:${mm}:${ss}`;

  useEffect(() => {
    const onHash = () => setPage(location.hash.includes("leaderboard") ? "board" : "form");
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const navigate = (p) => {
    setPage(p);
    location.hash = p === "board" ? "#/leaderboard" : "#/form";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <PageHeader current={page} onNavigate={navigate} timeStr={timeStr} />
        <motion.main
          key={page}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-8"
        >
          {page === "form" ? <InfoForm onSaved={(entry) => console.log("Saved:", entry)} /> : <Leaderboard />}
        </motion.main>
      </div>
    </div>
  );
}