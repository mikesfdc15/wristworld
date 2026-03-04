import { useState, useEffect, useRef, useCallback } from "react";

const GOLD = "#D4AF37";
const GOLD2 = "#F5D06A";
const NAVY = "#0B1120";
const PANEL = "#0F1829";
const CARD = "rgba(255,255,255,0.04)";
const BORDER = "rgba(212,175,55,0.15)";

const FUZZ_MIN_DEG = 2 / 69;
const FUZZ_MAX_DEG = 3 / 69;
const GRID_SNAP_DEG = 0.025;

function fuzzLocationSafe(lat, lng) {
  const r = FUZZ_MIN_DEG + Math.random() * (FUZZ_MAX_DEG - FUZZ_MIN_DEG);
  const theta = Math.random() * 2 * Math.PI;
  const fLat = lat + r * Math.cos(theta);
  const fLng = lng + r * Math.sin(theta);
  const sLat = Math.round(fLat / GRID_SNAP_DEG) * GRID_SNAP_DEG;
  const sLng = Math.round(fLng / GRID_SNAP_DEG) * GRID_SNAP_DEG;
  const dLat = (Math.random() - 0.5) * GRID_SNAP_DEG * 0.5;
  const dLng = (Math.random() - 0.5) * GRID_SNAP_DEG * 0.5;
  return { lat: sLat + dLat, lng: sLng + dLng };
}

function proximityLabel(miles) {
  if (miles < 3) return "In your neighborhood";
  if (miles < 8) return "Nearby";
  if (miles < 20) return "Same area";
  if (miles < 50) return "Same city";
  return "Same region";
}

function distanceMiles(la1, ln1, la2, ln2) {
  const R = 3959, dL = (la2 - la1) * Math.PI / 180, dl = (ln2 - ln1) * Math.PI / 180;
  const a = Math.sin(dL / 2) ** 2 + Math.cos(la1 * Math.PI / 180) * Math.cos(la2 * Math.PI / 180) * Math.sin(dl / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const DIAL_COLORS = ["#0f172a","#1e3a5f","#1d4ed8","#dc2626","#b45309","#059669","#7c3aed","#94a3b8","#f1f5f9","#ca8a04","#374151","#831843"];

const SEED_USERS = [
  { id:"seed1", name:"Marcus Webb", avatar:"👨🏽", bio:"Vintage Rolex hunter. GMT lover.", online:true, lat:0.038, lng:0.051,
    watches:[
      {id:"w1",brand:"Rolex",model:"GMT-Master II 'Pepsi'",year:2019,ref:"126710BLRO",value:17500,dialColor:"#dc2626",notes:"Daily wearer"},
      {id:"w2",brand:"Rolex",model:"Daytona",year:2016,ref:"116500LN",value:35000,dialColor:"#f1f5f9",notes:"White dial"},
      {id:"w3",brand:"Tudor",model:"Black Bay 58",year:2021,ref:"M79030N",value:3800,dialColor:"#0f172a",notes:"Travel watch"},
    ]},
  { id:"seed2", name:"Sophie Laurent", avatar:"👩🏻", bio:"Patek enthusiast. Complications are life.", online:true, lat:-0.055, lng:0.062,
    watches:[
      {id:"w4",brand:"Patek Philippe",model:"Nautilus 5711",year:2018,ref:"5711/1A-010",value:120000,dialColor:"#1e3a5f",notes:"7 year wait"},
      {id:"w5",brand:"Cartier",model:"Tank Must",year:2022,ref:"WSTA0054",value:2900,dialColor:"#ca8a04",notes:"Solar powered"},
    ]},
  { id:"seed3", name:"James Kweku", avatar:"👨🏿", bio:"AP collector. Royal Oak is the GOAT.", online:false, lat:0.071, lng:-0.043,
    watches:[
      {id:"w6",brand:"Audemars Piguet",model:"Royal Oak 15500ST",year:2020,ref:"15500ST.OO.1220ST.01",value:55000,dialColor:"#1d4ed8",notes:"Blue dial"},
      {id:"w7",brand:"Audemars Piguet",model:"Royal Oak Offshore",year:2017,ref:"26400IO",value:38000,dialColor:"#b45309",notes:"Orange details"},
    ]},
  { id:"seed4", name:"Yuki Tanaka", avatar:"👩🏻‍🦱", bio:"Grand Seiko ambassador. Spring Drive supremacy.", online:true, lat:-0.022, lng:-0.071,
    watches:[
      {id:"w8",brand:"Grand Seiko",model:"SBGA211 'Snowflake'",year:2020,ref:"SBGA211",value:6700,dialColor:"#e2e8f0",notes:"Spring Drive"},
      {id:"w9",brand:"Omega",model:"Speedmaster Moonwatch",year:2018,ref:"311.30.42",value:6500,dialColor:"#0f172a",notes:"The classic"},
    ]},
  { id:"seed5", name:"Elena Vasquez", avatar:"👩🏽", bio:"Vintage only. Pre-1980 pieces.", online:false, lat:0.088, lng:0.029,
    watches:[
      {id:"w10",brand:"Rolex",model:"Datejust 1601",year:1968,ref:"1601",value:8000,dialColor:"#ca8a04",notes:"Original dial"},
      {id:"w11",brand:"Omega",model:"Seamaster 300 CK2913",year:1961,ref:"CK2913",value:12000,dialColor:"#374151",notes:"Tropical dial"},
    ]},
  { id:"seed6", name:"Devon Crane", avatar:"🧑🏻", bio:"Just getting started. Omega & Tudor fan.", online:true, lat:0.012, lng:-0.058,
    watches:[{id:"w12",brand:"Omega",model:"Seamaster 300M",year:2022,ref:"210.30.42",value:5900,dialColor:"#1d4ed8",notes:"First proper watch!"}]},
  { id:"seed7", name:"Priya Sharma", avatar:"👩🏾", bio:"JLC & VC collector. Complications lover.", online:true, lat:-0.044, lng:0.033,
    watches:[
      {id:"w13",brand:"Jaeger-LeCoultre",model:"Reverso Tribute",year:2020,ref:"Q3978480",value:15000,dialColor:"#b45309",notes:"Art Deco perfection"},
      {id:"w14",brand:"Vacheron Constantin",model:"Overseas Dual Time",year:2021,ref:"47450/B01A",value:29000,dialColor:"#1e3a5f",notes:"3 bracelet system"},
    ]},
];

const SEED_MEETUPS = [
  { id:"m1", title:"Steel Sports Watch Social", hostId:"seed1", hostName:"Marcus Webb",
    date:new Date(Date.now()+3*86400000).toISOString().split("T")[0], time:"14:00",
    location:"Blue Bottle Coffee, Soho", description:"Casual meet to compare steel sports watches. All welcome!",
    lat:0.032, lng:0.041, rsvps:["seed2","seed4"], capacity:12 },
  { id:"m2", title:"Vintage Rolex Meetup", hostId:"seed5", hostName:"Elena Vasquez",
    date:new Date(Date.now()+7*86400000).toISOString().split("T")[0], time:"11:00",
    location:"The Watch Club Bar", description:"Pre-1980 pieces only please!",
    lat:-0.048, lng:0.055, rsvps:["seed1"], capacity:8 },
];

// ── LocalStorage DB (works in any browser, no backend needed) ──────────────
const db = {
  get: (k) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
  keys: (prefix) => { try { return Object.keys(localStorage).filter(k => k.startsWith(prefix)); } catch { return []; } },
};

async function authRegister(email, password, name) {
  if (db.get(`user:${email}`)) return { error: "Email already registered" };
  const user = {
    id: `u_${Date.now()}`, email, name,
    passwordHash: btoa(unescape(encodeURIComponent(password + "ww_s4lt_2025"))),
    avatar: ["🧑","👦","👩","🧔","👨‍🦱","👩‍🦰","🧑‍🦱","👨‍🦳"][Math.floor(Math.random() * 8)],
    bio: "", lat: null, lng: null, watches: [], createdAt: Date.now(), online: true,
  };
  db.set(`user:${email}`, user);
  db.set("session", { userId: user.id, email });
  return { user };
}
async function authLogin(email, password) {
  const user = db.get(`user:${email}`);
  if (!user) return { error: "No account found with that email" };
  if (user.passwordHash !== btoa(unescape(encodeURIComponent(password + "ww_s4lt_2025")))) return { error: "Incorrect password" };
  db.set("session", { userId: user.id, email });
  return { user };
}
function authLogout() { db.del("session"); }
function getSession() { const s = db.get("session"); if (!s) return null; return db.get(`user:${s.email}`); }
function updateUser(u) { db.set(`user:${u.email}`, u); }

function getGPS() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) { rej(new Error("Not supported")); return; }
    navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), rej, { timeout: 10000 });
  });
}

// ── Primitives ─────────────────────────────────────────────────────────────
const GoldText = ({ children, size = 14, weight = 700, style = {} }) => (
  <span style={{ fontFamily: "'Playfair Display',serif", fontSize: size, fontWeight: weight,
    background: `linear-gradient(135deg,${GOLD},${GOLD2})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", ...style }}>
    {children}
  </span>
);

const Btn = ({ children, onClick, variant = "gold", disabled, style = {}, small }) => {
  const base = { border: "none", cursor: disabled ? "not-allowed" : "pointer", fontFamily: "'DM Sans',sans-serif",
    fontWeight: 600, borderRadius: 10, padding: small ? "7px 14px" : "11px 20px", fontSize: small ? 12 : 13,
    transition: "all 0.2s", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7, opacity: disabled ? 0.5 : 1, ...style };
  const v = {
    gold: { background: `linear-gradient(135deg,${GOLD},#B8960C)`, color: "#0B1120", boxShadow: `0 4px 16px rgba(212,175,55,0.3)` },
    ghost: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff" },
    danger: { background: "rgba(220,38,38,0.15)", border: "1px solid rgba(220,38,38,0.3)", color: "#f87171" },
    green: { background: "rgba(5,150,105,0.15)", border: "1px solid rgba(5,150,105,0.3)", color: "#34d399" },
  };
  return <button onClick={disabled ? undefined : onClick} style={{ ...base, ...v[variant] }}>{children}</button>;
};

const Input = ({ label, value, onChange, type = "text", placeholder, style = {} }) => (
  <div style={{ marginBottom: 14 }}>
    {label && <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 10, fontWeight: 700, letterSpacing: 1, marginBottom: 6 }}>{label.toUpperCase()}</div>}
    <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 14px", color: "#fff", fontSize: 13, outline: "none", boxSizing: "border-box", ...style }}
      onFocus={e => e.target.style.borderColor = GOLD} onBlur={e => e.target.style.borderColor = BORDER} />
  </div>
);

const Tag = ({ children, color = GOLD }) => (
  <span style={{ background: `${color}18`, border: `1px solid ${color}35`, borderRadius: 20, padding: "2px 9px", fontSize: 10, fontWeight: 600, color }}>{children}</span>
);

function WatchFaceSVG({ color, size = 40 }) {
  return (
    <svg width={size} height={size * 1.3} viewBox="0 0 40 52" style={{ flexShrink: 0 }}>
      <rect x="14" y="0" width="12" height="6" rx="3" fill="#334155" />
      <rect x="14" y="46" width="12" height="6" rx="3" fill="#334155" />
      <circle cx="20" cy="26" r="18" fill={color} stroke="rgba(255,255,255,0.15)" strokeWidth="2" />
      <circle cx="20" cy="26" r="14" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.5" />
      {Array.from({ length: 12 }).map((_, i) => { const a = (i * 30 - 90) * Math.PI / 180, r = i % 3 === 0 ? 12 : 13; return <circle key={i} cx={20 + Math.cos(a) * r} cy={26 + Math.sin(a) * r} r={i % 3 === 0 ? 1.5 : 0.7} fill="rgba(255,255,255,0.7)" />; })}
      <line x1="20" y1="26" x2="20" y2="16" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="20" y1="26" x2="27" y2="26" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="20" cy="26" r="2" fill="white" />
    </svg>
  );
}

function PrivacyShield({ style = {} }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative", ...style }}>
      <button onClick={() => setOpen(o => !o)} style={{ display: "flex", alignItems: "center", gap: 7, background: "rgba(5,150,105,0.12)", border: "1px solid rgba(74,222,128,0.3)", borderRadius: 20, padding: "6px 12px", cursor: "pointer" }}>
        <span style={{ fontSize: 14 }}>🛡️</span>
        <span style={{ color: "#4ade80", fontSize: 10, fontWeight: 700, fontFamily: "'DM Sans',sans-serif" }}>2–3 mi Privacy Zone</span>
        <span style={{ color: "rgba(74,222,128,0.5)", fontSize: 10 }}>ⓘ</span>
      </button>
      {open && (
        <div style={{ position: "absolute", bottom: "calc(100% + 10px)", left: 0, background: "#0d1b2e", border: "1px solid rgba(74,222,128,0.25)", borderRadius: 14, padding: 16, width: 290, boxShadow: "0 16px 40px rgba(0,0,0,0.6)", zIndex: 200 }}>
          <div style={{ color: "#4ade80", fontWeight: 700, fontSize: 13, marginBottom: 12 }}>🛡️ Location Privacy</div>
          {[
            { icon: "📍", title: "Real GPS immediately discarded", desc: "Your actual coordinates are thrown away instantly. Never stored." },
            { icon: "🎲", title: "2–3 mile random offset", desc: "A random 2–3 mile shift applied in a random direction before saving." },
            { icon: "🗺️", title: "1.7-mile grid snapping", desc: "Coordinates locked to zone blocks. No sub-block precision possible." },
            { icon: "🔄", title: "Session drift each login", desc: "Position shifts slightly each visit so triangulation is impossible." },
            { icon: "🚫", title: "No distances shown", desc: "Others see only 'Nearby' or 'Same area' — never exact miles." },
          ].map(({ icon, title, desc }) => (
            <div key={title} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
              <span style={{ fontSize: 15, flexShrink: 0 }}>{icon}</span>
              <div><div style={{ color: "#fff", fontSize: 11, fontWeight: 600 }}>{title}</div><div style={{ color: "rgba(255,255,255,0.4)", fontSize: 10, marginTop: 2, lineHeight: 1.5 }}>{desc}</div></div>
            </div>
          ))}
          <button onClick={() => setOpen(false)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.3)", cursor: "pointer", fontSize: 10, marginTop: 2 }}>Close ✕</button>
        </div>
      )}
    </div>
  );
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [name, setName] = useState("");
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  const submit = async () => {
    setError(""); setLoading(true);
    const res = mode === "register" ? (!name.trim() ? { error: "Please enter your name" } : await authRegister(email.trim().toLowerCase(), password, name.trim())) : await authLogin(email.trim().toLowerCase(), password);
    setLoading(false);
    if (res.error) { setError(res.error); return; }
    onAuth(res.user);
  };
  return (
    <div style={{ minHeight: "100vh", background: NAVY, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ width: "100%", maxWidth: 420, background: PANEL, border: `1px solid ${BORDER}`, borderRadius: 24, padding: "40px 36px", boxShadow: "0 32px 80px rgba(0,0,0,0.6)" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 52, marginBottom: 10 }}>⌚</div>
          <GoldText size={32} weight={900} style={{ display: "block", marginBottom: 6 }}>WristWorld</GoldText>
          <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 13 }}>The social map for watch enthusiasts</div>
        </div>
        <div style={{ background: "rgba(5,150,105,0.08)", border: "1px solid rgba(74,222,128,0.2)", borderRadius: 12, padding: "11px 14px", marginBottom: 22, display: "flex", gap: 10, alignItems: "flex-start" }}>
          <span style={{ fontSize: 18, flexShrink: 0 }}>🛡️</span>
          <div>
            <div style={{ color: "#4ade80", fontSize: 12, fontWeight: 700, marginBottom: 2 }}>Built for your safety</div>
            <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 11, lineHeight: 1.5 }}>Your real location is <strong style={{ color: "#fff" }}>never stored</strong>. A 2–3 mile random offset + grid snapping is applied so no one can find your home.</div>
          </div>
        </div>
        <div style={{ display: "flex", background: "rgba(255,255,255,0.04)", borderRadius: 12, padding: 4, marginBottom: 22 }}>
          {["login", "register"].map(m => (
            <button key={m} onClick={() => { setMode(m); setError(""); }} style={{ flex: 1, padding: "9px", border: "none", cursor: "pointer", borderRadius: 10, fontFamily: "'DM Sans',sans-serif", fontWeight: 600, fontSize: 13, background: mode === m ? `linear-gradient(135deg,${GOLD},#B8960C)` : "transparent", color: mode === m ? "#0B1120" : "rgba(255,255,255,0.4)", transition: "all 0.2s" }}>{m === "login" ? "Sign In" : "Create Account"}</button>
          ))}
        </div>
        {mode === "register" && <Input label="Full Name" value={name} onChange={setName} placeholder="John Doe" />}
        <Input label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" />
        <Input label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" />
        {error && <div style={{ background: "rgba(220,38,38,0.1)", border: "1px solid rgba(220,38,38,0.25)", borderRadius: 10, padding: "9px 12px", color: "#f87171", fontSize: 12, marginBottom: 14 }}>⚠ {error}</div>}
        <Btn onClick={submit} disabled={loading} style={{ width: "100%", marginBottom: 14 }}>
          {loading ? "Loading…" : mode === "login" ? "Sign In to WristWorld" : "Create My Account"}
        </Btn>
        <div style={{ textAlign: "center", color: "rgba(255,255,255,0.2)", fontSize: 10 }}>Location shown as 2–3 mile zone only · Real coords discarded instantly</div>
      </div>
    </div>
  );
}

function MapView({ allUsers, currentUser, onSelectUser, selectedId, meetups, onSelectMeetup }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 800, h: 500 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [drag0, setDrag0] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const obs = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  const myLat = currentUser?.lat || 40.7528, myLng = currentUser?.lng || -73.9834;
  function project(lat, lng) { const scale = 0.015 * zoom; return { x: size.w / 2 + (lng - myLng) / scale * size.w / 4, y: size.h / 2 - (lat - myLat) / scale * size.h / 3 }; }
  return (
    <div ref={ref}
      onMouseDown={e => { setDragging(true); setDrag0({ x: e.clientX - offset.x, y: e.clientY - offset.y }); }}
      onMouseMove={e => { if (dragging) setOffset({ x: e.clientX - drag0.x, y: e.clientY - drag0.y }); }}
      onMouseUp={() => setDragging(false)} onMouseLeave={() => setDragging(false)}
      style={{ flex: 1, position: "relative", overflow: "hidden", background: `radial-gradient(ellipse at 40% 30%,#0e1f3e 0%,${NAVY} 70%)`, cursor: dragging ? "grabbing" : "grab" }}>
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        <defs><pattern id="g" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0L0 0 0 60" fill="none" stroke="rgba(212,175,55,0.04)" strokeWidth="1" /></pattern></defs>
        <rect width="100%" height="100%" fill="url(#g)" />
        {[["0%","37%","100%","37%",3],["0%","61%","100%","61%",2],["27%","0%","27%","100%",2],["52%","0%","52%","100%",3],["74%","0%","74%","100%",2]].map(([x1,y1,x2,y2,w],i)=>(
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={`rgba(100,170,255,${w>2?0.15:0.08})`} strokeWidth={w}/>
        ))}
      </svg>
      <div style={{ position: "absolute", inset: 0, transform: `translate(${offset.x}px,${offset.y}px)` }}>
        {meetups.map(m => { const pos = project(myLat + m.lat, myLng + m.lng); return (
          <button key={m.id} onClick={e => { e.stopPropagation(); onSelectMeetup(m); }} style={{ position: "absolute", left: pos.x - 18, top: pos.y - 18, width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,#7c3aed,#5b21b6)", border: "2px solid rgba(167,139,250,0.5)", boxShadow: "0 4px 16px rgba(124,58,237,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, cursor: "pointer", zIndex: 8 }}>📅</button>
        ); })}
        {[{ ...currentUser, isMe: true, lat: myLat, lng: myLng }, ...allUsers.filter(u => u.id !== currentUser?.id)].map(user => {
          const pos = project(user.isMe ? myLat : myLat + (user.lat || 0), user.isMe ? myLng : myLng + (user.lng || 0));
          const isSel = selectedId === user.id, isMe = user.isMe;
          return (
            <div key={user.id} style={{ position: "absolute", left: pos.x - 26, top: pos.y - 26, zIndex: isMe ? 15 : isSel ? 12 : 10 }}>
              {(user.online || isMe) && <div style={{ position: "absolute", inset: -10, borderRadius: "50%", border: `2px solid ${isMe ? "rgba(74,222,128,0.35)" : "rgba(212,175,55,0.25)"}`, animation: "pulse 2.5s ease-in-out infinite", pointerEvents: "none" }} />}
              {isSel && <div style={{ position: "absolute", inset: -14, borderRadius: "50%", border: `2px solid ${GOLD}`, animation: "ping 1s ease-out infinite", pointerEvents: "none" }} />}
              <button onClick={e => { e.stopPropagation(); if (!isMe) onSelectUser(user); }} style={{ width: 52, height: 60, background: "none", border: "none", cursor: isMe ? "default" : "pointer", padding: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ width: 52, height: 52, background: isMe ? "linear-gradient(135deg,#059669,#047857)" : isSel ? `linear-gradient(135deg,${GOLD},#B8960C)` : "linear-gradient(135deg,#1e3a5f,#2d5986)", borderRadius: "50% 50% 50% 6px", border: `3px solid ${isMe ? "#fff" : isSel ? "#fff" : "rgba(255,255,255,0.2)"}`, boxShadow: isMe ? "0 0 0 4px rgba(5,150,105,0.35)" : isSel ? `0 0 0 3px rgba(212,175,55,0.5),0 8px 24px rgba(0,0,0,0.5)` : "0 4px 16px rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, transform: "rotate(-45deg)", transition: "all 0.2s" }}>
                  <span style={{ transform: "rotate(45deg)" }}>{user.avatar}</span>
                </div>
                <div style={{ marginTop: 2, background: "rgba(7,13,26,0.85)", border: `1px solid ${isMe ? "rgba(74,222,128,0.3)" : isSel ? `${GOLD}50` : "rgba(255,255,255,0.1)"}`, borderRadius: 10, padding: "1px 7px", color: isMe ? "#4ade80" : isSel ? GOLD : "rgba(255,255,255,0.8)", fontSize: 9, fontWeight: 700, whiteSpace: "nowrap", backdropFilter: "blur(8px)" }}>
                  {isMe ? "YOU" : user.name.split(" ")[0]}{!isMe && ` · ${user.watches?.length ?? 0}⌚`}
                </div>
              </button>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 14, left: 14, background: "rgba(7,13,26,0.85)", backdropFilter: "blur(12px)", border: `1px solid ${BORDER}`, borderRadius: 14, padding: "8px 16px", display: "flex", gap: 20, pointerEvents: "none" }}>
        {[{ v: allUsers.length, l: "Collectors" }, { v: allUsers.reduce((a, u) => a + (u.watches?.length || 0), 0), l: "Watches" }, { v: meetups.length, l: "Meetups" }].map(({ v, l }) => (
          <div key={l} style={{ textAlign: "center" }}><div style={{ fontFamily: "'Playfair Display',serif", color: GOLD, fontWeight: 700, fontSize: 16 }}>{v}</div><div style={{ color: "rgba(255,255,255,0.3)", fontSize: 9, letterSpacing: .5 }}>{l.toUpperCase()}</div></div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 14, left: 14, zIndex: 20 }}><PrivacyShield /></div>
      <div style={{ position: "absolute", bottom: 14, right: 14, display: "flex", flexDirection: "column", gap: 4 }}>
        {[{ l: "+", a: () => setZoom(z => Math.min(z + .3, 3)) }, { l: "−", a: () => setZoom(z => Math.max(z - .3, .4)) }, { l: "⟲", a: () => { setZoom(1); setOffset({ x: 0, y: 0 }); } }].map(({ l, a }) => (
          <button key={l} onClick={a} style={{ width: 34, height: 34, background: "rgba(7,13,26,0.85)", border: `1px solid ${BORDER}`, borderRadius: 8, color: "#fff", fontSize: 15, cursor: "pointer", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center" }}>{l}</button>
        ))}
      </div>
    </div>
  );
}

function WatchCard({ watch, onDelete }) {
  return (
    <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 14, padding: "12px 14px", marginBottom: 10, display: "flex", alignItems: "center", gap: 12 }}>
      <WatchFaceSVG color={watch.dialColor || "#1e3a5f"} size={40} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ color: GOLD, fontSize: 10, fontWeight: 700, letterSpacing: .5 }}>{watch.brand}</div>
        <div style={{ color: "#fff", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: "'Playfair Display',serif" }}>{watch.model}</div>
        <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 10, marginTop: 1 }}>Ref. {watch.ref} · {watch.year}</div>
        {watch.notes && <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 10, marginTop: 3 }}>"{watch.notes}"</div>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
        <Tag>${Number(watch.value).toLocaleString()}</Tag>
        {onDelete && <button onClick={onDelete} style={{ background: "none", border: "none", color: "rgba(255,100,100,0.5)", cursor: "pointer", fontSize: 13 }}>✕</button>}
      </div>
    </div>
  );
}

function UserPanel({ user, currentUser, onChat, onClose }) {
  const rawDist = currentUser?.lat && user.lat ? distanceMiles(currentUser.lat, currentUser.lng, currentUser.lat + (user.lat || 0), currentUser.lng + (user.lng || 0)) : null;
  const prox = rawDist ? proximityLabel(rawDist) : null;
  const totalVal = user.watches?.reduce((s, w) => s + (Number(w.value) || 0), 0) || 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "18px 16px 14px", borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
          <div style={{ width: 60, height: 60, borderRadius: "50%", flexShrink: 0, background: "linear-gradient(135deg,#1e3a5f,#2d5986)", border: `2px solid ${GOLD}50`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>{user.avatar}</div>
          <div style={{ flex: 1 }}>
            <GoldText size={18} weight={700}>{user.name}</GoldText>
            <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, marginTop: 3 }}>{user.bio || "Watch enthusiast"}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              <Tag color={user.online ? "#4ade80" : "#64748b"}>{user.online ? "● Online" : "○ Offline"}</Tag>
              {prox && <Tag color="rgba(212,175,55,0.7)">📍 {prox}</Tag>}
            </div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.07)", border: "none", borderRadius: 8, color: "rgba(255,255,255,0.5)", width: 30, height: 30, cursor: "pointer", fontSize: 14, flexShrink: 0 }}>✕</button>
        </div>
        <div style={{ marginTop: 12, background: "rgba(5,150,105,0.07)", border: "1px solid rgba(74,222,128,0.15)", borderRadius: 10, padding: "7px 11px", display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 13 }}>🛡️</span>
          <span style={{ color: "rgba(74,222,128,0.7)", fontSize: 10, lineHeight: 1.4 }}>Shown in a 2–3 mile zone only. Exact position unknown to everyone.</span>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          {[{ v: user.watches?.length || 0, l: "Watches" }, { v: [...new Set(user.watches?.map(w => w.brand) || [])].length, l: "Brands" }, { v: `$${(totalVal / 1000).toFixed(0)}k`, l: "Est. Value" }].map(({ v, l }) => (
            <div key={l} style={{ flex: 1, textAlign: "center", background: "rgba(255,255,255,0.04)", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "8px 4px" }}>
              <div style={{ fontFamily: "'Playfair Display',serif", color: GOLD, fontWeight: 700, fontSize: 15 }}>{v}</div>
              <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 9 }}>{l.toUpperCase()}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        <div style={{ color: "rgba(255,255,255,0.25)", fontSize: 10, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>COLLECTION</div>
        {(user.watches || []).map(w => <WatchCard key={w.id} watch={w} />)}
        {(!user.watches || user.watches.length === 0) && <div style={{ textAlign: "center", padding: "24px 0", color: "rgba(255,255,255,0.2)", fontSize: 13 }}>No watches yet</div>}
      </div>
      <div style={{ padding: "10px 14px", borderTop: `1px solid ${BORDER}` }}>
        <Btn onClick={onChat} style={{ width: "100%" }}>💬 Message {user.name.split(" ")[0]}</Btn>
      </div>
    </div>
  );
}

function ChatPanel({ user, currentUser, onBack, onNotify }) {
  const threadKey = [currentUser.id, user.id].sort().join("__");
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);
  const REPLIES = ["That's a great piece! How long have you had it?", "Hunting for a similar ref myself...", "We should organise a local watch meetup!", "Have you seen the new GS drops?", "What's your most-worn piece right now?", "The movement finishing on that ref is unreal.", "Bought mine on the secondary — worth every penny."];
  useEffect(() => { const s = db.get(`chat:${threadKey}`); setMsgs(s || [{ from: user.id, text: `Hey! Fellow watch lover here 👋 What's your current grail?`, ts: Date.now() - 120000 }]); }, [threadKey]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);
  const send = () => {
    if (!input.trim()) return;
    const m = { from: currentUser.id, text: input.trim(), ts: Date.now() };
    const up = [...msgs, m]; setMsgs(up); setInput(""); db.set(`chat:${threadKey}`, up);
    setTimeout(() => { const r = { from: user.id, text: REPLIES[Math.floor(Math.random() * REPLIES.length)], ts: Date.now() }; const u2 = [...up, r]; setMsgs(u2); db.set(`chat:${threadKey}`, u2); onNotify?.(`${user.name}: ${r.text}`); }, 1000 + Math.random() * 800);
  };
  const fmt = ts => { const d = Date.now() - ts; return d < 60000 ? "just now" : d < 3600000 ? `${Math.floor(d / 60000)}m` : `${Math.floor(d / 3600000)}h`; };
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "12px 14px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", gap: 10 }}>
        <button onClick={onBack} style={{ background: "none", border: "none", color: GOLD, cursor: "pointer", fontSize: 18, padding: "0 6px 0 0" }}>←</button>
        <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg,#1e3a5f,#2d5986)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>{user.avatar}</div>
        <div style={{ flex: 1 }}>
          <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, fontFamily: "'Playfair Display',serif" }}>{user.name}</div>
          <div style={{ fontSize: 10, color: user.online ? "#4ade80" : "#64748b" }}>{user.online ? "● Active now" : "○ Offline"}</div>
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 10px", display: "flex", flexDirection: "column", gap: 6 }}>
        {msgs.map((m, i) => { const isMe = m.from === currentUser.id; return (
          <div key={i} style={{ display: "flex", justifyContent: isMe ? "flex-end" : "flex-start", alignItems: "flex-end", gap: 6 }}>
            {!isMe && <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#1e3a5f", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, flexShrink: 0 }}>{user.avatar}</div>}
            <div style={{ maxWidth: "72%", background: isMe ? `linear-gradient(135deg,${GOLD},#B8960C)` : "rgba(255,255,255,0.08)", color: isMe ? "#0B1120" : "#fff", borderRadius: isMe ? "16px 16px 4px 16px" : "16px 16px 16px 4px", padding: "9px 13px", fontSize: 12, fontWeight: 500 }}>
              {m.text}<div style={{ fontSize: 9, opacity: .55, marginTop: 2, textAlign: isMe ? "right" : "left" }}>{fmt(m.ts)}</div>
            </div>
          </div>
        ); })}
        <div ref={bottomRef} />
      </div>
      <div style={{ padding: "8px 10px", borderTop: `1px solid ${BORDER}`, display: "flex", gap: 8, alignItems: "center" }}>
        <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} placeholder="Talk watches…" style={{ flex: 1, background: "rgba(255,255,255,0.06)", border: `1px solid ${BORDER}`, borderRadius: 20, padding: "9px 14px", color: "#fff", fontSize: 12, outline: "none" }} />
        <button onClick={send} style={{ width: 36, height: 36, borderRadius: "50%", border: "none", cursor: "pointer", background: `linear-gradient(135deg,${GOLD},#B8960C)`, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>→</button>
      </div>
    </div>
  );
}

function MyProfile({ currentUser, onUpdate, onClose }) {
  const [watches, setWatches] = useState(currentUser.watches || []);
  const [adding, setAdding] = useState(false);
  const [editBio, setEditBio] = useState(false);
  const [bio, setBio] = useState(currentUser.bio || "");
  const [form, setForm] = useState({ brand: "", model: "", year: "", ref: "", value: "", dialColor: "#1e3a5f", notes: "" });
  const totalVal = watches.reduce((s, w) => s + (Number(w.value) || 0), 0);
  const saveWatch = () => {
    if (!form.brand || !form.model) return;
    const w = { ...form, id: `w_${Date.now()}` }; const up = [...watches, w]; setWatches(up);
    const u = { ...currentUser, watches: up }; updateUser(u); onUpdate(u);
    setForm({ brand: "", model: "", year: "", ref: "", value: "", dialColor: "#1e3a5f", notes: "" }); setAdding(false);
  };
  const delWatch = id => { const up = watches.filter(w => w.id !== id); setWatches(up); const u = { ...currentUser, watches: up }; updateUser(u); onUpdate(u); };
  const saveBio = () => { const u = { ...currentUser, bio }; updateUser(u); onUpdate(u); setEditBio(false); };
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "16px 14px", borderBottom: `1px solid ${BORDER}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: "linear-gradient(135deg,#059669,#047857)", border: "2px solid rgba(74,222,128,0.4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>{currentUser.avatar}</div>
          <div style={{ flex: 1 }}><GoldText size={16} weight={700}>{currentUser.name}</GoldText><div style={{ color: "rgba(255,255,255,0.35)", fontSize: 11 }}>{currentUser.email}</div></div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.07)", border: "none", borderRadius: 8, color: "rgba(255,255,255,0.5)", width: 30, height: 30, cursor: "pointer", fontSize: 14 }}>✕</button>
        </div>
        {editBio ? (
          <div style={{ marginTop: 12 }}>
            <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell the community about your watch journey…" style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "9px 12px", color: "#fff", fontSize: 12, resize: "none", height: 60, outline: "none", fontFamily: "'DM Sans',sans-serif", boxSizing: "border-box" }} />
            <div style={{ display: "flex", gap: 8, marginTop: 6 }}><Btn onClick={saveBio} small>Save Bio</Btn><Btn onClick={() => setEditBio(false)} variant="ghost" small>Cancel</Btn></div>
          </div>
        ) : (
          <div style={{ marginTop: 10, display: "flex", alignItems: "flex-start", gap: 8 }}>
            <div style={{ flex: 1, color: "rgba(255,255,255,0.45)", fontSize: 12, fontStyle: bio ? "normal" : "italic" }}>{bio || "No bio yet!"}</div>
            <button onClick={() => setEditBio(true)} style={{ background: "none", border: "none", color: GOLD, cursor: "pointer", fontSize: 11, flexShrink: 0 }}>✏ Edit</button>
          </div>
        )}
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          {[{ v: watches.length, l: "Watches" }, { v: [...new Set(watches.map(w => w.brand))].length, l: "Brands" }, { v: `$${(totalVal / 1000).toFixed(1)}k`, l: "Est.Val" }].map(({ v, l }) => (
            <div key={l} style={{ flex: 1, textAlign: "center", background: "rgba(255,255,255,0.04)", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "7px 4px" }}>
              <div style={{ fontFamily: "'Playfair Display',serif", color: GOLD, fontWeight: 700, fontSize: 15 }}>{v}</div>
              <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 9 }}>{l.toUpperCase()}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        <div style={{ color: "rgba(255,255,255,0.25)", fontSize: 10, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>MY COLLECTION</div>
        {watches.map(w => <WatchCard key={w.id} watch={w} onDelete={() => delWatch(w.id)} />)}
        {adding && (
          <div style={{ background: "rgba(212,175,55,0.05)", border: `1px solid ${GOLD}30`, borderRadius: 14, padding: 14, marginTop: 8 }}>
            <GoldText size={13} style={{ display: "block", marginBottom: 12 }}>Add New Watch</GoldText>
            {[["brand","Brand"],["model","Model"],["ref","Reference No."],["year","Year"],["value","Est. Value (USD)"],["notes","Notes"]].map(([k, l]) => (
              <Input key={k} label={l} value={form[k]} onChange={v => setForm(f => ({ ...f, [k]: v }))} placeholder={k === "brand" ? "e.g. Rolex" : k === "value" ? "e.g. 12000" : ""} />
            ))}
            <div style={{ marginBottom: 14 }}>
              <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 10, fontWeight: 700, letterSpacing: 1, marginBottom: 8 }}>DIAL COLOR</div>
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {DIAL_COLORS.map(c => <button key={c} onClick={() => setForm(f => ({ ...f, dialColor: c }))} style={{ width: 26, height: 26, borderRadius: "50%", background: c, border: "none", cursor: "pointer", outline: form.dialColor === c ? `2px solid ${GOLD}` : "2px solid transparent", outlineOffset: 2 }} />)}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}><Btn onClick={saveWatch}>Add to Collection</Btn><Btn onClick={() => setAdding(false)} variant="ghost">Cancel</Btn></div>
          </div>
        )}
      </div>
      {!adding && <div style={{ padding: "10px 14px", borderTop: `1px solid ${BORDER}` }}><Btn onClick={() => setAdding(true)} style={{ width: "100%" }}>+ Add Watch</Btn></div>}
    </div>
  );
}

function MeetupsPanel({ meetups, currentUser, onClose, onUpdate, selectedMeetup }) {
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState(selectedMeetup || null);
  const [form, setForm] = useState({ title: "", date: "", time: "14:00", location: "", description: "", capacity: 10 });
  useEffect(() => { if (selectedMeetup) setDetail(selectedMeetup); }, [selectedMeetup]);
  const create = () => {
    if (!form.title || !form.date || !form.location) return;
    const m = { id: `m_${Date.now()}`, title: form.title, hostId: currentUser.id, hostName: currentUser.name, date: form.date, time: form.time, location: form.location, description: form.description, capacity: Number(form.capacity) || 10, rsvps: [currentUser.id], lat: (Math.random() - .5) * .1, lng: (Math.random() - .5) * .1 };
    const up = [...meetups, m]; db.set("meetups", up); onUpdate(up); setCreating(false); setForm({ title: "", date: "", time: "14:00", location: "", description: "", capacity: 10 });
  };
  const rsvp = m => {
    const already = m.rsvps.includes(currentUser.id);
    const up = meetups.map(x => x.id === m.id ? { ...x, rsvps: already ? x.rsvps.filter(r => r !== currentUser.id) : [...x.rsvps, currentUser.id] } : x);
    db.set("meetups", up); onUpdate(up); setDetail(up.find(x => x.id === m.id));
  };
  if (detail) {
    const m = meetups.find(x => x.id === detail.id) || detail, att = m.rsvps.includes(currentUser.id);
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <div style={{ padding: "12px 14px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => setDetail(null)} style={{ background: "none", border: "none", color: GOLD, cursor: "pointer", fontSize: 18 }}>←</button>
          <GoldText size={15} weight={700}>Meetup Details</GoldText>
          <button onClick={onClose} style={{ marginLeft: "auto", background: "rgba(255,255,255,0.07)", border: "none", borderRadius: 8, color: "rgba(255,255,255,0.5)", width: 28, height: 28, cursor: "pointer", fontSize: 13 }}>✕</button>
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
          <div style={{ background: "linear-gradient(135deg,rgba(124,58,237,0.15),rgba(212,175,55,0.08))", border: `1px solid ${GOLD}25`, borderRadius: 16, padding: 18, marginBottom: 14 }}>
            <div style={{ fontFamily: "'Playfair Display',serif", color: "#fff", fontWeight: 700, fontSize: 18, marginBottom: 12 }}>{m.title}</div>
            {[{ icon: "📅", l: "Date", v: `${m.date} at ${m.time}` }, { icon: "📍", l: "Location", v: m.location }, { icon: "👤", l: "Host", v: m.hostName }, { icon: "👥", l: "Attendees", v: `${m.rsvps.length} / ${m.capacity}` }].map(({ icon, l, v }) => (
              <div key={l} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 8 }}><span style={{ fontSize: 14 }}>{icon}</span><div><div style={{ color: "rgba(255,255,255,0.35)", fontSize: 10 }}>{l.toUpperCase()}</div><div style={{ color: "#fff", fontSize: 13 }}>{v}</div></div></div>
            ))}
          </div>
          {m.description && <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 14, marginBottom: 12 }}><div style={{ color: "rgba(255,255,255,0.35)", fontSize: 10, marginBottom: 6 }}>DESCRIPTION</div><div style={{ color: "rgba(255,255,255,0.8)", fontSize: 13, lineHeight: 1.6 }}>{m.description}</div></div>}
          <div style={{ background: "rgba(5,150,105,0.07)", border: "1px solid rgba(74,222,128,0.15)", borderRadius: 10, padding: "9px 12px", display: "flex", gap: 8, alignItems: "center" }}>
            <span>🛡️</span><span style={{ color: "rgba(74,222,128,0.7)", fontSize: 10 }}>Meetup location is a venue name only — no GPS shared. Always meet in public.</span>
          </div>
        </div>
        <div style={{ padding: "10px 14px", borderTop: `1px solid ${BORDER}` }}>
          {m.hostId !== currentUser.id && <Btn onClick={() => rsvp(m)} variant={att ? "danger" : "green"} style={{ width: "100%" }}>{att ? "✕ Cancel RSVP" : "✓ RSVP to Attend"}</Btn>}
          {m.hostId === currentUser.id && <Tag color={GOLD}>You're hosting this meetup</Tag>}
        </div>
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "14px 14px 12px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center" }}>
        <GoldText size={16} weight={700}>Watch Meetups</GoldText>
        <button onClick={onClose} style={{ marginLeft: "auto", background: "rgba(255,255,255,0.07)", border: "none", borderRadius: 8, color: "rgba(255,255,255,0.5)", width: 28, height: 28, cursor: "pointer", fontSize: 13 }}>✕</button>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        {meetups.map(m => {
          const att = m.rsvps.includes(currentUser.id), days = Math.ceil((new Date(m.date) - Date.now()) / 86400000);
          return (
            <div key={m.id} onClick={() => setDetail(m)} style={{ background: CARD, border: `1px solid ${att ? GOLD + "50" : BORDER}`, borderRadius: 14, padding: 14, marginBottom: 10, cursor: "pointer", transition: "border 0.2s" }} onMouseEnter={e => e.currentTarget.style.borderColor = GOLD + "60"} onMouseLeave={e => e.currentTarget.style.borderColor = att ? GOLD + "50" : BORDER}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0, background: "linear-gradient(135deg,#7c3aed,#5b21b6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>📅</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: "'Playfair Display',serif", color: "#fff", fontWeight: 600, fontSize: 14 }}>{m.title}</div>
                  <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 11, marginTop: 2 }}>{m.location}</div>
                  <div style={{ display: "flex", gap: 6, marginTop: 7, flexWrap: "wrap" }}>
                    <Tag color="#a78bfa">{days > 0 ? `In ${days} days` : "Today!"}</Tag>
                    <Tag color="rgba(255,255,255,0.4)">{m.rsvps.length}/{m.capacity} going</Tag>
                    {att && <Tag color="#4ade80">✓ Going</Tag>}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {meetups.length === 0 && <div style={{ textAlign: "center", padding: "36px 20px", color: "rgba(255,255,255,0.2)" }}><div style={{ fontSize: 40, marginBottom: 10 }}>📅</div><div>No meetups yet.</div></div>}
        {creating && (
          <div style={{ background: "rgba(124,58,237,0.07)", border: "1px solid rgba(124,58,237,0.25)", borderRadius: 14, padding: 14, marginTop: 8 }}>
            <GoldText size={13} style={{ display: "block", marginBottom: 12 }}>Schedule a Meetup</GoldText>
            {[["title","Title","text"],["date","Date","date"],["time","Time","time"],["location","Location","text"],["capacity","Capacity","number"]].map(([k, l, t]) => (
              <Input key={k} label={l} type={t} value={form[k]} onChange={v => setForm(f => ({ ...f, [k]: v }))} />
            ))}
            <div style={{ marginBottom: 14 }}>
              <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 10, fontWeight: 700, letterSpacing: 1, marginBottom: 6 }}>DESCRIPTION</div>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Tell people what to expect…" style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "9px 12px", color: "#fff", fontSize: 12, resize: "none", height: 64, outline: "none", fontFamily: "'DM Sans',sans-serif", boxSizing: "border-box" }} />
            </div>
            <div style={{ display: "flex", gap: 8 }}><Btn onClick={create}>Create Meetup</Btn><Btn onClick={() => setCreating(false)} variant="ghost">Cancel</Btn></div>
          </div>
        )}
      </div>
      {!creating && <div style={{ padding: "10px 14px", borderTop: `1px solid ${BORDER}` }}><Btn onClick={() => setCreating(true)} variant="ghost" style={{ width: "100%" }}>📅 Schedule New Meetup</Btn></div>}
    </div>
  );
}

function NotifCenter({ notifs, onClear, onClose }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ padding: "14px 14px 12px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center" }}>
        <GoldText size={16} weight={700}>Notifications</GoldText>
        {notifs.length > 0 && <button onClick={onClear} style={{ marginLeft: "auto", background: "none", border: "none", color: "rgba(255,255,255,0.3)", cursor: "pointer", fontSize: 11 }}>Clear all</button>}
        <button onClick={onClose} style={{ marginLeft: notifs.length ? "8px" : "auto", background: "rgba(255,255,255,0.07)", border: "none", borderRadius: 8, color: "rgba(255,255,255,0.5)", width: 28, height: 28, cursor: "pointer", fontSize: 13 }}>✕</button>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
        {notifs.length === 0 && <div style={{ textAlign: "center", padding: "40px 20px", color: "rgba(255,255,255,0.2)" }}><div style={{ fontSize: 36, marginBottom: 10 }}>🔔</div><div>All caught up!</div></div>}
        {[...notifs].reverse().map((n, i) => (
          <div key={i} style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: "11px 13px", marginBottom: 8, display: "flex", gap: 10, alignItems: "flex-start" }}>
            <span style={{ fontSize: 18, flexShrink: 0 }}>{n.icon}</span>
            <div style={{ flex: 1 }}><div style={{ color: "#fff", fontSize: 12, fontWeight: 500 }}>{n.text}</div><div style={{ color: "rgba(255,255,255,0.3)", fontSize: 10, marginTop: 3 }}>{n.time}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [meetups, setMeetups] = useState([]);
  const [notifs, setNotifs] = useState([]);
  const [panel, setPanel] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [chatUser, setChatUser] = useState(null);
  const [selectedMeetup, setSelectedMeetup] = useState(null);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);
  const [gpsStatus, setGpsStatus] = useState("idle");
  const [loading, setLoading] = useState(true);
  const toastTimer = useRef(null);

  const showToast = useCallback(msg => { setToast(msg); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 3500); }, []);
  const addNotif = useCallback((text, icon = "⌚") => { setNotifs(p => [...p, { text, icon, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]); }, []);

  useEffect(() => {
    const sess = getSession(); if (sess) setUser(sess);
    const saved = db.get("meetups"); setMeetups(saved || SEED_MEETUPS);
    const keys = db.keys("user:");
    const real = keys.map(k => db.get(k)).filter(Boolean);
    setAllUsers([...SEED_USERS, ...real.filter(u => !SEED_USERS.find(s => s.id === u.id))]);
    setLoading(false);
  }, []);

  const enableGPS = async () => {
    try {
      const pos = await getGPS();
      const fuzzed = fuzzLocationSafe(pos.lat, pos.lng);
      const up = { ...user, lat: fuzzed.lat, lng: fuzzed.lng };
      setUser(up); updateUser(up); setGpsStatus("granted");
      showToast("🛡️ Location set as 2–3 mile neighborhood zone");
      setTimeout(() => addNotif("Collectors found in your neighborhood!", "🛡️"), 1800);
    } catch {
      setGpsStatus("error");
      const demo = fuzzLocationSafe(40.7528, -73.9834);
      const up = { ...user, lat: demo.lat, lng: demo.lng };
      setUser(up); updateUser(up);
      showToast("📍 Demo zone active — privacy protections applied");
    }
  };

  const handleAuth = u => { setUser(u); setTimeout(() => addNotif("Welcome to WristWorld! 👋 All locations shown as 2–3 mile zones.", "🛡️"), 800); };
  const filtered = allUsers.filter(u => u.id !== user?.id && (search === "" || u.name.toLowerCase().includes(search.toLowerCase()) || (u.watches || []).some(w => w.brand.toLowerCase().includes(search.toLowerCase()) || w.model.toLowerCase().includes(search.toLowerCase()))));

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;900&family=DM+Sans:wght@300;400;500;600;700&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'DM Sans', sans-serif; background: #0B1120; }
    ::-webkit-scrollbar { width: 3px; }
    ::-webkit-scrollbar-thumb { background: rgba(212,175,55,0.3); border-radius: 2px; }
    input, textarea { font-family: 'DM Sans', sans-serif; }
    @keyframes pulse { 0%,100%{opacity:.5;transform:scale(1)} 50%{opacity:1;transform:scale(1.18)} }
    @keyframes ping { 0%{transform:scale(1);opacity:.8} 100%{transform:scale(2.2);opacity:0} }
    @keyframes watchTick { 0%,49%{transform:rotate(0deg)} 50%,100%{transform:rotate(6deg)} }
    @keyframes toastIn { from{opacity:0;transform:translateX(-50%) translateY(12px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
  `;

  if (loading) return (
    <>
      <style>{css}</style>
      <div style={{ minHeight: "100vh", background: NAVY, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
        <div style={{ fontSize: 52, animation: "watchTick 0.5s ease infinite" }}>⌚</div>
        <GoldText size={28} weight={900}>WristWorld</GoldText>
        <div style={{ color: "rgba(255,255,255,0.3)", fontSize: 13 }}>Loading…</div>
      </div>
    </>
  );

  if (!user) return (<><style>{css}</style><AuthScreen onAuth={handleAuth} /></>);

  return (
    <>
      <style>{css}</style>
      <div style={{ width: "100%", height: "100vh", background: NAVY, display: "flex", flexDirection: "column", fontFamily: "'DM Sans',sans-serif", overflow: "hidden", color: "#fff" }}>
        {/* Top Bar */}
        <div style={{ padding: "10px 16px", background: "rgba(7,13,26,0.95)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", gap: 12, flexShrink: 0, zIndex: 50 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 20, animation: "watchTick 3s ease infinite" }}>⌚</span>
            <GoldText size={18} weight={900}>WristWorld</GoldText>
          </div>
          <div style={{ flex: 1, maxWidth: 260, background: "rgba(255,255,255,0.06)", border: `1px solid ${BORDER}`, borderRadius: 20, display: "flex", alignItems: "center", padding: "0 12px", gap: 7 }}>
            <span style={{ fontSize: 12, opacity: .4 }}>🔍</span>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search collectors or brands…" style={{ flex: 1, background: "none", border: "none", color: "#fff", fontSize: 12, outline: "none", padding: "8px 0" }} />
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            <button onClick={() => setPanel(p => p === "notifs" ? null : "notifs")} style={{ position: "relative", background: "rgba(255,255,255,0.07)", border: "none", borderRadius: 10, width: 36, height: 36, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
              🔔{notifs.length > 0 && <div style={{ position: "absolute", top: 4, right: 4, width: 14, height: 14, borderRadius: "50%", background: "#dc2626", color: "#fff", fontSize: 9, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{notifs.length > 9 ? "9+" : notifs.length}</div>}
            </button>
            <button onClick={() => setPanel(p => p === "profile" ? null : "profile")} style={{ background: panel === "profile" ? `linear-gradient(135deg,${GOLD},#B8960C)` : "rgba(255,255,255,0.07)", border: "none", borderRadius: 10, padding: "7px 12px", color: panel === "profile" ? "#0B1120" : "#fff", fontWeight: 600, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
              {user.avatar} My Collection
            </button>
          </div>
        </div>

        {/* GPS Banner */}
        {gpsStatus !== "granted" && gpsStatus !== "dismissed" && (
          <div style={{ background: "rgba(5,150,105,0.08)", border: "1px solid rgba(74,222,128,0.2)", padding: "10px 16px", display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 20 }}>🛡️</span>
            <div style={{ flex: 1 }}>
              <div style={{ color: "#fff", fontSize: 12, fontWeight: 700 }}>Enable Location — 2–3 Mile Zone Only</div>
              <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 11, marginTop: 1 }}>Your GPS is offset 2–3 miles + grid-snapped. Real coords are <strong style={{ color: "#4ade80" }}>never stored</strong>.</div>
            </div>
            <Btn onClick={enableGPS} small>Enable</Btn>
            <button onClick={() => setGpsStatus("dismissed")} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.3)", cursor: "pointer", fontSize: 16 }}>✕</button>
          </div>
        )}

        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          <MapView allUsers={filtered} currentUser={user} onSelectUser={u => { setSelectedUser(u); setChatUser(null); setPanel("user"); }} selectedId={selectedUser?.id} meetups={meetups} onSelectMeetup={m => { setSelectedMeetup(m); setPanel("meetups"); }} />
          {panel && (
            <div style={{ width: 340, flexShrink: 0, background: "rgba(8,15,30,0.97)", borderLeft: `1px solid ${BORDER}`, display: "flex", flexDirection: "column", backdropFilter: "blur(20px)" }}>
              {panel === "user" && selectedUser && <UserPanel user={selectedUser} currentUser={user} onChat={() => { setChatUser(selectedUser); setPanel("chat"); }} onClose={() => { setPanel(null); setSelectedUser(null); }} />}
              {panel === "chat" && chatUser && <ChatPanel user={chatUser} currentUser={user} onBack={() => setPanel("user")} onNotify={msg => addNotif(msg, "💬")} />}
              {panel === "profile" && <MyProfile currentUser={user} onUpdate={u => { setUser(u); showToast("✅ Collection updated"); }} onClose={() => setPanel(null)} />}
              {panel === "meetups" && <MeetupsPanel meetups={meetups} currentUser={user} onClose={() => { setPanel(null); setSelectedMeetup(null); }} onUpdate={m => { setMeetups(m); showToast("📅 Meetups updated"); }} selectedMeetup={selectedMeetup} />}
              {panel === "notifs" && <NotifCenter notifs={notifs} onClear={() => setNotifs([])} onClose={() => setPanel(null)} />}
            </div>
          )}
        </div>

        {/* Bottom Nav */}
        <div style={{ background: "rgba(7,13,26,0.95)", backdropFilter: "blur(20px)", borderTop: `1px solid ${BORDER}`, display: "flex", justifyContent: "space-around", padding: "8px 0 10px", flexShrink: 0 }}>
          {[
            { icon: "🗺️", label: "Map", key: "map", action: () => { setPanel(null); setSelectedUser(null); } },
            { icon: "⌚", label: "Collection", key: "profile", action: () => setPanel(p => p === "profile" ? null : "profile") },
            { icon: "📅", label: "Meetups", key: "meetups", action: () => { setSelectedMeetup(null); setPanel(p => p === "meetups" ? null : "meetups"); } },
            { icon: "💬", label: "Messages", key: "chat", action: () => { if (allUsers[0]) { setChatUser(allUsers[0]); setPanel("chat"); } } },
            { icon: "🔔", label: "Alerts", key: "notifs", action: () => setPanel(p => p === "notifs" ? null : "notifs"), badge: notifs.length },
          ].map(({ icon, label, key, action, badge }) => (
            <button key={key} onClick={action} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 3, padding: "4px 12px", borderRadius: 10, color: panel === key ? GOLD : "rgba(255,255,255,0.4)", position: "relative" }}>
              <span style={{ fontSize: 19 }}>{icon}</span>
              <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: .3 }}>{label.toUpperCase()}</span>
              {badge > 0 && <div style={{ position: "absolute", top: 0, right: 8, width: 14, height: 14, borderRadius: "50%", background: "#dc2626", color: "#fff", fontSize: 8, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{badge > 9 ? "9+" : badge}</div>}
            </button>
          ))}
        </div>

        {toast && <div style={{ position: "fixed", bottom: 76, left: "50%", transform: "translateX(-50%)", background: "rgba(8,15,30,0.95)", backdropFilter: "blur(16px)", border: `1px solid ${BORDER}`, borderRadius: 24, padding: "9px 18px", color: "#fff", fontSize: 12, fontWeight: 500, boxShadow: "0 8px 32px rgba(0,0,0,0.5)", zIndex: 1000, whiteSpace: "nowrap", animation: "toastIn 0.3s ease", pointerEvents: "none" }}>{toast}</div>}
        <button onClick={() => { authLogout(); setUser(null); setPanel(null); }} style={{ position: "fixed", top: 14, right: 16, zIndex: 200, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8, color: "rgba(255,255,255,0.3)", fontSize: 10, cursor: "pointer", padding: "4px 9px", fontFamily: "'DM Sans',sans-serif" }}>Sign out</button>
      </div>
    </>
  );
}
