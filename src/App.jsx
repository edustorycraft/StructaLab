import React, {
  useState, useMemo, useRef, useEffect, createContext, useContext, useCallback
} from "react";
import {
  Activity, Info, Layers, Maximize, Sliders, Move3d, Settings2, Wind,
  ArrowDownToLine, Zap, Calculator, MousePointer2, RefreshCw, Leaf,
  Weight, Building2, FlaskConical, ShieldAlert, TableProperties, Sun,
  Grid3x3, LayoutTemplate, Sparkles, Send, Loader2, Bot, X,
  CheckCircle2, TrendingUp, BarChart3, Target, ChevronDown, ChevronUp,
  Lightbulb, BookOpen, XCircle, AlertTriangle
} from "lucide-react";

/* ─────────────────────────────────────────────────────────
   DESIGN TOKENS  — single source of truth
───────────────────────────────────────────────────────── */
const T = {
  bg0:   "#070E1A",   // deepest background
  bg1:   "#0D1626",   // page background
  bg2:   "#111E30",   // card background
  bg3:   "#172236",   // elevated surface
  bg4:   "#1E2D42",   // hover / input
  bdr:   "#243347",   // border default
  bdrH:  "#2E4060",   // border hover
  txt0:  "#F0F4FA",   // primary text
  txt1:  "#8DA0BA",   // secondary text
  txt2:  "#4E6480",   // muted text
  blue:  "#3B82F6",   // tension / primary action
  red:   "#EF4444",   // compression / danger
  amber: "#F59E0B",   // load / warning
  green: "#10B981",   // eco / success
  purple:"#A78BFA",   // AI tutor
  cyan:  "#22D3EE",   // info accent
  zero:  "#64748B",   // zero-force members
};

/* ─────────────────────────────────────────────────────────
   GLOBAL STYLES
───────────────────────────────────────────────────────── */
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600;700&family=Inter:wght@400;500;600&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    body, #root {
      background: ${T.bg1};
      color: ${T.txt0};
      font-family: 'Inter', sans-serif;
      font-size: 14px;
      line-height: 1.5;
    }

    /* ── Scrollbars ── */
    ::-webkit-scrollbar { width: 4px; height: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${T.bdr}; border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: ${T.bdrH}; }
    .no-scroll::-webkit-scrollbar { display: none; }
    .no-scroll { -ms-overflow-style: none; scrollbar-width: none; }

    /* ── Animations ── */
    @keyframes fadeUp {
      from { opacity: 0; transform: translateY(10px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .fade-up { animation: fadeUp 0.3s ease forwards; }

    @keyframes pulseRing {
      0%, 100% { box-shadow: 0 0 0 0 rgba(167,139,250,0); }
      50%       { box-shadow: 0 0 0 6px rgba(167,139,250,0.12); }
    }
    .ai-btn { animation: pulseRing 3s ease-in-out infinite; }

    @keyframes spin { to { transform: rotate(360deg); } }
    .spin { animation: spin 0.8s linear infinite; }

    @keyframes structureShake {
      0%,100% { transform: translate(0,0) rotate(0deg); }
      25%      { transform: translate(-1px,1px) rotate(-0.3deg); }
      75%      { transform: translate(1px,-1px) rotate(0.3deg); }
    }

    /* ── SVG drag cursor ── */
    .node-drag { cursor: grab; touch-action: none; }
    .node-drag:active { cursor: grabbing; }

    /* ── Range slider ── */
    input[type=range] {
      -webkit-appearance: none;
      height: 4px;
      border-radius: 2px;
      background: ${T.bg4};
      outline: none;
      cursor: pointer;
    }
    input[type=range]::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 16px; height: 16px;
      border-radius: 50%;
      background: ${T.amber};
      border: 2px solid ${T.bg2};
      cursor: pointer;
    }

    /* ── Utility ── */
    .mono { font-family: 'JetBrains Mono', monospace; }
    .syne { font-family: 'Syne', sans-serif; }
    .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  `}</style>
);

/* ─────────────────────────────────────────────────────────
   CONSTANTS — materials, cladding, truss defs
───────────────────────────────────────────────────────── */
const MATERIALS = {
  steel:    { id:"steel",    name:"Structural Steel", eRel:200, yield:250,  density:7850, costKg:4.5,   carbonKg:1.85, dot:"#94A3B8" },
  aluminum: { id:"aluminum", name:"Aluminum Alloy",   eRel:69,  yield:214,  density:2700, costKg:12.0,  carbonKg:8.20, dot:"#CBD5E1" },
  timber:   { id:"timber",   name:"GLT Timber",       eRel:11,  yield:24,   density:500,  costKg:3.0,   carbonKg:0.20, dot:"#F59E0B" },
  carbon:   { id:"carbon",   name:"Carbon Fibre",     eRel:150, yield:600,  density:1600, costKg:100.0, carbonKg:22.0, dot:"#6366F1" },
};

const CLADDING = {
  none:  { id:"none",  name:"No Cladding",       weightSqM:0,  costSqM:0,   carbonSqM:0,   hex:null,      opacity:0    },
  metal: { id:"metal", name:"Corrugated Metal",   weightSqM:10, costSqM:45,  carbonSqM:25,  hex:"#94A3B8", opacity:1.0  },
  glass: { id:"glass", name:"Arch. Glass",        weightSqM:35, costSqM:250, carbonSqM:85,  hex:"#38BDF8", opacity:0.55 },
  solar: { id:"solar", name:"Solar Array",        weightSqM:20, costSqM:600, carbonSqM:120, hex:"#1D4ED8", opacity:0.9  },
};

const TRUSS_DEFS = {
  warren: {
    name:"Warren Truss",
    nodes:{ n0:{x:100,y:295},n1:{x:300,y:295},n2:{x:500,y:295},n3:{x:700,y:295},n4:{x:200,y:155},n5:{x:400,y:155},n6:{x:600,y:155} },
    supports:["n0","n3"], loadNodes:["n4","n5","n6"], pointLoadNode:"n5", windNodes:["n0","n4"],
    members:[
      {id:"b1",n1:"n0",n2:"n1"},{id:"b2",n1:"n1",n2:"n2"},{id:"b3",n1:"n2",n2:"n3"},
      {id:"t1",n1:"n4",n2:"n5"},{id:"t2",n1:"n5",n2:"n6"},
      {id:"d1",n1:"n0",n2:"n4"},{id:"d2",n1:"n4",n2:"n1"},{id:"d3",n1:"n1",n2:"n5"},
      {id:"d4",n1:"n5",n2:"n2"},{id:"d5",n1:"n2",n2:"n6"},{id:"d6",n1:"n6",n2:"n3"},
    ],
  },
  pratt: {
    name:"Pratt Truss",
    nodes:{ n0:{x:100,y:295},n1:{x:250,y:295},n2:{x:400,y:295},n3:{x:550,y:295},n4:{x:700,y:295},n5:{x:100,y:155},n6:{x:250,y:155},n7:{x:400,y:155},n8:{x:550,y:155},n9:{x:700,y:155} },
    supports:["n0","n4"], loadNodes:["n6","n7","n8"], pointLoadNode:"n7", windNodes:["n0","n5"],
    members:[
      {id:"b1",n1:"n0",n2:"n1"},{id:"b2",n1:"n1",n2:"n2"},{id:"b3",n1:"n2",n2:"n3"},{id:"b4",n1:"n3",n2:"n4"},
      {id:"t1",n1:"n5",n2:"n6"},{id:"t2",n1:"n6",n2:"n7"},{id:"t3",n1:"n7",n2:"n8"},{id:"t4",n1:"n8",n2:"n9"},
      {id:"v1",n1:"n0",n2:"n5"},{id:"v2",n1:"n1",n2:"n6"},{id:"v3",n1:"n2",n2:"n7"},{id:"v4",n1:"n3",n2:"n8"},{id:"v5",n1:"n4",n2:"n9"},
      {id:"d1",n1:"n5",n2:"n1"},{id:"d2",n1:"n6",n2:"n2"},{id:"d3",n1:"n8",n2:"n2"},{id:"d4",n1:"n9",n2:"n3"},
    ],
  },
  howe: {
    name:"Howe Truss",
    nodes:{ n0:{x:100,y:295},n1:{x:250,y:295},n2:{x:400,y:295},n3:{x:550,y:295},n4:{x:700,y:295},n5:{x:100,y:155},n6:{x:250,y:155},n7:{x:400,y:155},n8:{x:550,y:155},n9:{x:700,y:155} },
    supports:["n0","n4"], loadNodes:["n6","n7","n8"], pointLoadNode:"n7", windNodes:["n0","n5"],
    members:[
      {id:"b1",n1:"n0",n2:"n1"},{id:"b2",n1:"n1",n2:"n2"},{id:"b3",n1:"n2",n2:"n3"},{id:"b4",n1:"n3",n2:"n4"},
      {id:"t1",n1:"n5",n2:"n6"},{id:"t2",n1:"n6",n2:"n7"},{id:"t3",n1:"n7",n2:"n8"},{id:"t4",n1:"n8",n2:"n9"},
      {id:"v1",n1:"n0",n2:"n5"},{id:"v2",n1:"n1",n2:"n6"},{id:"v3",n1:"n2",n2:"n7"},{id:"v4",n1:"n3",n2:"n8"},{id:"v5",n1:"n4",n2:"n9"},
      {id:"d1",n1:"n0",n2:"n6"},{id:"d2",n1:"n1",n2:"n7"},{id:"d3",n1:"n3",n2:"n7"},{id:"d4",n1:"n4",n2:"n8"},
    ],
  },
  fink: {
    name:"Fink Truss",
    nodes:{ n0:{x:100,y:295},n1:{x:250,y:295},n2:{x:400,y:295},n3:{x:550,y:295},n4:{x:700,y:295},n5:{x:250,y:200},n6:{x:400,y:105},n7:{x:550,y:200} },
    supports:["n0","n4"], loadNodes:["n5","n6","n7"], pointLoadNode:"n6", windNodes:["n0","n5"],
    members:[
      {id:"b1",n1:"n0",n2:"n1"},{id:"b2",n1:"n1",n2:"n2"},{id:"b3",n1:"n2",n2:"n3"},{id:"b4",n1:"n3",n2:"n4"},
      {id:"t1",n1:"n0",n2:"n5"},{id:"t2",n1:"n5",n2:"n6"},{id:"t3",n1:"n6",n2:"n7"},{id:"t4",n1:"n7",n2:"n4"},
      {id:"w1",n1:"n5",n2:"n1"},{id:"w2",n1:"n1",n2:"n6"},{id:"w3",n1:"n2",n2:"n6"},{id:"w4",n1:"n6",n2:"n3"},{id:"w5",n1:"n3",n2:"n7"},
    ],
  },
};

const MEMBER_TYPE_LABEL = { b:"Bottom Chord", t:"Top Chord", d:"Diagonal", v:"Vertical", w:"Web" };
const memberLabel = (id) => `${MEMBER_TYPE_LABEL[id[0]] ?? "Member"} ${id.toUpperCase()}`;
const cloneNodes  = (n) => JSON.parse(JSON.stringify(n));

/* ─────────────────────────────────────────────────────────
   SCRIPT LOADER + THREE.JS DISPOSAL
───────────────────────────────────────────────────────── */
const _scriptCache = {};
const loadScript = (url) => {
  if (_scriptCache[url]) return _scriptCache[url];
  const p = new Promise((res, rej) => {
    if (document.querySelector(`script[src="${url}"]`)) { res(); return; }
    const s = document.createElement("script");
    s.src = url; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
  _scriptCache[url] = p;
  return p;
};
const disposeObj = (o) => {
  if (!o) return;
  o.geometry?.dispose();
  if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
  else o.material?.dispose();
  o.children?.forEach(disposeObj);
};

/* ─────────────────────────────────────────────────────────
   FEM SOLVER
───────────────────────────────────────────────────────── */
function solveGauss(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < n; i++) {
    let max = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[max][i])) max = k;
    [M[i], M[max]] = [M[max], M[i]];
    if (Math.abs(M[i][i]) < 1e-10) throw new Error("Singular");
    for (let k = i + 1; k < n; k++) {
      const c = -M[k][i] / M[i][i];
      for (let j = i; j <= n; j++) M[k][j] += c * M[i][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    if (Math.abs(M[i][i]) < 1e-10) throw new Error("Singular");
    x[i] = M[i][n] / M[i][i];
    for (let k = i - 1; k >= 0; k--) M[k][n] -= M[k][i] * x[i];
  }
  return x;
}

function solveTruss(def, nodes, liveLoad, loadType, matId, cladId) {
  try {
    const keys = Object.keys(nodes);
    const nN = keys.length;
    const idx = {}; keys.forEach((k, i) => (idx[k] = i));
    const mat  = MATERIALS[matId]  ?? MATERIALS.steel;
    const clad = CLADDING[cladId]  ?? CLADDING.none;
    const EA   = mat.eRel * 100;
    const PPM  = 100; // pixels per metre

    const K = Array.from({ length: nN * 2 }, () => new Array(nN * 2).fill(0));
    const F = new Array(nN * 2).fill(0);

    // Dead load from cladding
    let topLen = 0;
    def.members.forEach(m => {
      if (!m.id.startsWith("t")) return;
      const a = nodes[m.n1], b = nodes[m.n2];
      topLen += Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2) / PPM;
    });
    const roofArea        = topLen * 3;
    const claddingMassKg  = roofArea * clad.weightSqM;
    const claddingForceKN = claddingMassKg * 9.81 / 1000;
    const deadPerNode     = claddingForceKN / (def.loadNodes?.length || 1);
    def.loadNodes?.forEach(n => { F[idx[n] * 2 + 1] += deadPerNode; });

    // Live load
    if (liveLoad > 0) {
      if      (loadType === "point"       && def.pointLoadNode) { F[idx[def.pointLoadNode] * 2 + 1] += liveLoad; }
      else if (loadType === "distributed" && def.loadNodes)     { def.loadNodes.forEach(n => { F[idx[n] * 2 + 1] += liveLoad / def.loadNodes.length; }); }
      else if (loadType === "wind"        && def.windNodes)     { def.windNodes.forEach(n => { F[idx[n] * 2]     += liveLoad / def.windNodes.length; }); }
    }

    // Assemble stiffness
    const mdata = def.members.map(m => {
      const a = nodes[m.n1], b = nodes[m.n2];
      const dx = b.x - a.x, dy = b.y - a.y;
      const L  = Math.max(Math.sqrt(dx * dx + dy * dy), 5);
      const c = dx / L, s = dy / L, k = EA / L;
      const kl = [[c*c,c*s,-c*c,-c*s],[c*s,s*s,-c*s,-s*s],[-c*c,-c*s,c*c,c*s],[-c*s,-s*s,c*s,s*s]];
      const ii = idx[m.n1], jj = idx[m.n2];
      const is = [2*ii, 2*ii+1, 2*jj, 2*jj+1];
      for (let r = 0; r < 4; r++) for (let cc = 0; cc < 4; cc++) K[is[r]][is[cc]] += kl[r][cc] * k;
      return { ...m, L, Lm: L / PPM, c, s, k, ii, jj };
    });

    // Apply BCs
    const pin = idx[def.supports[0]], rol = idx[def.supports[1]];
    [pin*2, pin*2+1, rol*2+1].forEach(d => {
      for (let i = 0; i < nN * 2; i++) { K[d][i] = 0; K[i][d] = 0; }
      K[d][d] = 1; F[d] = 0;
    });

    const U = solveGauss(K, F);
    if (U.some(v => !isFinite(v))) throw new Error("Singular");

    // Adaptive visual scale — max 55px deflection so structure stays in frame
    const maxRaw = Math.max(...keys.map(k => {
      const i = idx[k];
      return Math.sqrt(U[i*2]**2 + U[i*2+1]**2);
    }), 1e-9);
    const vizScale = Math.min(55 / maxRaw, 800);

    const deflected = {};
    keys.forEach(k => {
      const i = idx[k];
      deflected[k] = { x: nodes[k].x + U[i*2] * vizScale, y: nodes[k].y + U[i*2+1] * vizScale };
    });

    let metrics = {
      sC: 0, sW: 0, sCO2: 0,
      cC: roofArea * clad.costSqM,
      cW: claddingMassKg,
      cCO2: roofArea * clad.carbonSqM,
      roofArea, deadKN: claddingForceKN,
    };

    const members = mdata.map(m => {
      const u = [U[2*m.ii], U[2*m.ii+1], U[2*m.jj], U[2*m.jj+1]];
      let f = m.k * (-m.c*u[0] - m.s*u[1] + m.c*u[2] + m.s*u[3]);
      if (Math.abs(f) < 0.1) f = 0;
      const area   = Math.max(Math.abs(f) / mat.yield, 0.1);
      const vol    = area * m.L / 100;
      const wt     = vol * mat.density;
      const cost   = wt * mat.costKg;
      metrics.sC   += cost;
      metrics.sW   += wt;
      metrics.sCO2 += wt * mat.carbonKg;
      return { ...m, force: f, absF: Math.abs(f), wt, cost, type: f === 0 ? "zero" : f > 0 ? "tension" : "compression" };
    });

    metrics.totalCost   = metrics.sC   + metrics.cC;
    metrics.totalWeight = metrics.sW   + metrics.cW;
    metrics.totalCO2    = metrics.sCO2 + metrics.cCO2;

    return { members, deflected, metrics, stable: true };
  } catch {
    return {
      members:  def.members.map(m => ({ ...m, force:0, absF:0, type:"zero", wt:0, cost:0, Lm:0 })),
      deflected: nodes,
      metrics:  { sC:0, sW:0, sCO2:0, cC:0, cW:0, cCO2:0, totalCost:0, totalWeight:0, totalCO2:0, roofArea:0, deadKN:0 },
      stable:   false,
    };
  }
}

// Eco grade: carbonKg per kN of total applied load (structural + dead)
// Lower = better. Timber wins on embodied carbon; steel wins on strength efficiency.
function ecoGrade(ratio) {
  if (ratio < 8)   return { g:"A+", c:T.green,   label:"Ultra Low Carbon",  tip:"Timber or light aluminium with no cladding. Peak efficiency." };
  if (ratio < 20)  return { g:"A",  c:"#4ADE80",  label:"Excellent",         tip:"Good material choice. Try GLT Timber or reduce dead load." };
  if (ratio < 45)  return { g:"B",  c:"#A3E635",  label:"Good",              tip:"Solid result. Switch to Timber or remove heavy cladding to reach A." };
  if (ratio < 90)  return { g:"C",  c:T.amber,    label:"Average",           tip:"Steel + glass or metal cladding. Remove cladding or switch to Timber." };
  if (ratio < 180) return { g:"D",  c:"#FB923C",  label:"High Impact",       tip:"Carbon Fibre has very high embodied carbon. Try Steel or Timber." };
  return               { g:"F",  c:T.red,     label:"Severe Impact",     tip:"Carbon Fibre + heavy cladding. Change material to GLT Timber immediately." };
}

/* ─────────────────────────────────────────────────────────
   APP CONTEXT
───────────────────────────────────────────────────────── */
const Ctx = createContext(null);
const useCtx = () => useContext(Ctx);

function Provider({ children }) {
  const [page,      setPage]      = useState("sandbox");
  const [trussKey,  setTrussKey]  = useState("warren");
  const [nodes,     setNodes]     = useState(cloneNodes(TRUSS_DEFS.warren.nodes));
  const [material,  setMaterial]  = useState("steel");
  const [cladding,  setCladding]  = useState("none");
  const [load,      setLoad]      = useState(0);
  const [loadType,  setLoadType]  = useState("point");
  const [tab,       setTab]       = useState("workspace");
  const [is3D,      setIs3D]      = useState(false);
  const [aiOpen,    setAiOpen]    = useState(false);

  const def = TRUSS_DEFS[trussKey];
  const changeTruss = (k) => { setTrussKey(k); setNodes(cloneNodes(TRUSS_DEFS[k].nodes)); };
  const resetShape  = ()  => setNodes(cloneNodes(def.nodes));

  return (
    <Ctx.Provider value={{
      page, setPage, trussKey, nodes, setNodes, material, setMaterial,
      cladding, setCladding, load, setLoad, loadType, setLoadType,
      tab, setTab, is3D, setIs3D, aiOpen, setAiOpen,
      def, changeTruss, resetShape,
    }}>
      {children}
    </Ctx.Provider>
  );
}

/* ─────────────────────────────────────────────────────────
   ROOT
───────────────────────────────────────────────────────── */
export default function Root() {
  return <Provider><App /></Provider>;
}

function App() {
  return (
    <div style={{ height:"100vh", background:T.bg1, color:T.txt0, display:"flex", flexDirection:"column", overflow:"hidden", fontFamily:"'Inter',sans-serif" }}>
      <GlobalStyles />
      <NavBar />
      <div style={{ flex:1, overflow:"hidden", position:"relative", display:"flex", flexDirection:"column" }}>
        <PageContent />
        <AiTutor />
      </div>
      <StatusBar />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   NAV BAR
───────────────────────────────────────────────────────── */
function NavBar() {
  const { page, setPage, tab, setTab, aiOpen, setAiOpen } = useCtx();

  return (
    <header style={{
      background:T.bg0, borderBottom:`1px solid ${T.bdr}`,
      display:"flex", alignItems:"center", gap:12, padding:"0 20px",
      height:56, flexShrink:0, zIndex:30,
    }}>
      {/* Brand */}
      <div style={{ display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
        <div style={{ width:32, height:32, background:"#fff", borderRadius:6, display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", flexShrink:0 }}>
          <img src="https://cdn.freebiesupply.com/logos/large/2x/uitm-universiti-teknologi-mara-logo-png-transparent.png" alt="UiTM" style={{ width:28, height:28, objectFit:"contain" }} />
        </div>
        <div>
          <div style={{ fontSize:15, fontWeight:700, color:T.txt0, fontFamily:"'Syne',sans-serif", lineHeight:1.1 }}>
            StructaLab
          </div>
          <div style={{ fontSize:10, color:T.blue, fontFamily:"'JetBrains Mono',monospace", letterSpacing:1 }}>
            v14 · UiTM
          </div>
        </div>
      </div>

      {/* Page switch */}
      <div style={{ marginLeft:8, display:"flex", background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:8, padding:3, gap:2, flexShrink:0 }}>
        <NavPill active={page==="sandbox"} onClick={()=>setPage("sandbox")} icon={<FlaskConical size={14}/>} label="Physics Lab" accent={T.blue} />
        <NavPill active={page==="bim"}     onClick={()=>setPage("bim")}     icon={<LayoutTemplate size={14}/>} label="BIM Lab"   accent={T.green} />
      </div>

      {/* Sub-tabs (sandbox only) */}
      {page === "sandbox" && (
        <div style={{ display:"flex", gap:0, background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:8, padding:3, overflow:"auto" }} className="no-scroll">
          <TabPill active={tab==="workspace"} onClick={()=>setTab("workspace")} icon={<Layers size={13}/>}   label="Workspace" />
          <TabPill active={tab==="info"}      onClick={()=>setTab("info")}      icon={<BookOpen size={13}/>} label="Theory" />
          <TabPill active={tab==="test"}      onClick={()=>setTab("test")}      icon={<Activity size={13}/>} label="Load Test" />
        </div>
      )}

      <div style={{ flex:1 }} />

      {/* AI button */}
      <button onClick={()=>setAiOpen(p=>!p)} className="ai-btn" style={{
        background: aiOpen ? "rgba(167,139,250,0.15)" : "rgba(167,139,250,0.08)",
        border: `1px solid rgba(167,139,250,${aiOpen?0.5:0.25})`,
        color: T.purple, borderRadius:8, padding:"6px 14px",
        display:"flex", alignItems:"center", gap:6, cursor:"pointer",
        fontSize:13, fontWeight:600, fontFamily:"'Syne',sans-serif",
        transition:"all 0.2s", flexShrink:0,
      }}>
        <Sparkles size={14}/> AI Tutor
      </button>
    </header>
  );
}

function NavPill({ active, onClick, icon, label, accent }) {
  return (
    <button onClick={onClick} style={{
      display:"flex", alignItems:"center", gap:6, padding:"5px 14px",
      borderRadius:6, border:"none", cursor:"pointer", fontSize:13, fontWeight:600,
      fontFamily:"'Syne',sans-serif", transition:"all 0.2s",
      background: active ? `${accent}20` : "transparent",
      color:       active ? accent        : T.txt2,
    }}>{icon}{label}</button>
  );
}

function TabPill({ active, onClick, icon, label }) {
  return (
    <button onClick={onClick} style={{
      display:"flex", alignItems:"center", gap:5, padding:"4px 12px",
      borderRadius:5, border:"none", cursor:"pointer", fontSize:12, fontWeight:500,
      transition:"all 0.2s",
      background: active ? `${T.blue}18` : "transparent",
      color:       active ? T.blue        : T.txt2,
    }}>{icon}{label}</button>
  );
}

/* ─────────────────────────────────────────────────────────
   PAGE ROUTER
───────────────────────────────────────────────────────── */
function PageContent() {
  const { page, tab } = useCtx();
  if (page === "bim") return <BimLab />;
  return (
    <div style={{ flex:1, overflow:"hidden", display:"flex", flexDirection:"column" }}>
      {tab === "workspace" && <Workspace />}
      {tab === "info"      && <TheoryTab />}
      {tab === "test"      && <LoadTestTab />}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   WORKSPACE TAB
───────────────────────────────────────────────────────── */
function Workspace() {
  const { def, nodes, material, setMaterial, cladding, setCladding,
          load, setLoad, loadType, setLoadType, changeTruss, trussKey,
          is3D, setIs3D, resetShape } = useCtx();

  const [exploded,    setExploded]    = useState(false);
  const [showLabels,  setShowLabels]  = useState(true);

  const { members, deflected, metrics, stable } = useMemo(
    () => solveTruss(def, nodes, load, loadType, material, cladding),
    [def, nodes, material, cladding, load, loadType]
  );

  const critical = useMemo(() =>
    [...members].filter(m => m.type !== "zero" && isFinite(m.absF))
      .sort((a, b) => b.absF - a.absF).slice(0, 5),
    [members]
  );

  const s = { panel: { background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, display:"flex", flexDirection:"column", overflow:"hidden" } };

  return (
    <div style={{ flex:1, display:"grid", gridTemplateColumns:"260px 1fr 240px", gap:12, padding:12, overflow:"hidden", minHeight:0 }}>

      {/* ── LEFT: Controls ── */}
      <div style={{ ...s.panel, overflowY:"auto" }}>
        <PanelHead title="Design Controls" icon={<Settings2 size={13} color={T.blue}/>}>
          <button onClick={resetShape} style={{ background:"none", border:"none", color:T.txt2, cursor:"pointer", fontSize:11, display:"flex", alignItems:"center", gap:4 }}>
            <RefreshCw size={11}/> Reset
          </button>
        </PanelHead>

        <div style={{ padding:"12px 14px", display:"flex", flexDirection:"column", gap:16 }}>

          {/* Material */}
          <Section label="Structural Material">
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6 }}>
              {Object.values(MATERIALS).map(m => (
                <MatCard key={m.id} mat={m} active={material===m.id} onClick={()=>setMaterial(m.id)} />
              ))}
            </div>
          </Section>

          {/* Cladding */}
          <Section label="Roof Cladding">
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6 }}>
              {Object.values(CLADDING).map(c => (
                <CladCard key={c.id} clad={c} active={cladding===c.id} onClick={()=>setCladding(c.id)} />
              ))}
            </div>
          </Section>

          <Divider />

          {/* Topology */}
          <Section label="Truss Topology">
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:5 }}>
              {Object.entries(TRUSS_DEFS).map(([k, d]) => (
                <button key={k} onClick={()=>changeTruss(k)} style={{
                  padding:"6px 0", borderRadius:6, border:`1px solid ${trussKey===k ? T.blue : T.bdr}`,
                  background: trussKey===k ? `${T.blue}18` : T.bg3,
                  color: trussKey===k ? T.blue : T.txt1,
                  fontSize:11, fontWeight:700, cursor:"pointer",
                  fontFamily:"'Syne',sans-serif",
                }} title={d.name}>{d.name[0]}</button>
              ))}
            </div>
            <div style={{ fontSize:11, color:T.txt2, marginTop:4, background:T.bg3, borderRadius:6, padding:"4px 8px", border:`1px solid ${T.bdr}` }}>
              {TRUSS_DEFS[trussKey].name}
            </div>
          </Section>

          {/* Load type */}
          <Section label="Load Pattern">
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:5 }}>
              {[["point","Point",<ArrowDownToLine size={13}/>],["distributed","Area",<Layers size={13}/>],["wind","Wind",<Wind size={13}/>]].map(([v,l,ic]) => (
                <button key={v} onClick={()=>setLoadType(v)} style={{
                  display:"flex", flexDirection:"column", alignItems:"center", gap:3,
                  padding:"7px 4px", borderRadius:6,
                  border:`1px solid ${loadType===v ? T.amber : T.bdr}`,
                  background: loadType===v ? `${T.amber}15` : T.bg3,
                  color: loadType===v ? T.amber : T.txt2,
                  fontSize:10, fontWeight:600, cursor:"pointer",
                }}>{ic}{l}</button>
              ))}
            </div>
          </Section>

          <Divider />

          {/* View toggles */}
          <Section label="View Options">
            <ToggleRow label="3D Orbit Mode"   on={is3D}      set={setIs3D}      icon={<Move3d size={13}/>} />
            {!is3D && <ToggleRow label="Exploded View" on={exploded}   set={setExploded}  icon={<Maximize size={13}/>} />}
            {!is3D && <ToggleRow label="Force Labels"  on={showLabels} set={setShowLabels} icon={<Activity size={13}/>} />}
          </Section>
        </div>
      </div>

      {/* ── CENTRE: Canvas ── */}
      <div style={{ ...s.panel, position:"relative", minHeight:0 }}>
        {/* Canvas hint */}
        <div style={{
          position:"absolute", top:12, left:12, zIndex:10,
          background:`${T.bg0}CC`, backdropFilter:"blur(4px)",
          border:`1px solid ${T.bdr}`, borderRadius:8,
          padding:"5px 10px", display:"flex", alignItems:"center", gap:6,
          fontSize:11, color:T.txt1, pointerEvents:"none",
        }}>
          <MousePointer2 size={12} color={is3D ? T.amber : T.green} style={{ animation:"pulseRing 2s ease-in-out infinite" }} />
          {is3D ? "3D Mode — drag to orbit" : "Drag joints to reshape the truss"}
        </div>

        {/* Unstable overlay */}
        {!stable && (
          <div style={{
            position:"absolute", inset:0, zIndex:20, borderRadius:12,
            background:"rgba(15,5,5,0.85)", backdropFilter:"blur(6px)",
            display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:12,
          }}>
            <XCircle size={48} color={T.red} />
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:20, fontWeight:800, color:T.txt0 }}>GEOMETRY UNSTABLE</div>
            <div style={{ fontSize:13, color:T.txt1, maxWidth:300, textAlign:"center", lineHeight:1.6 }}>
              Nodes are overlapping or the geometry is degenerate. The stiffness matrix cannot be solved.
            </div>
            <button onClick={resetShape} style={{ background:T.red, border:"none", color:"#fff", borderRadius:8, padding:"8px 20px", fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", gap:6, fontSize:13 }}>
              <RefreshCw size={14}/> Reset Geometry
            </button>
          </div>
        )}

        {/* Canvas */}
        <div style={{ flex:1, position:"relative", minHeight:0 }}>
          {is3D
            ? <Canvas3D members={members} deflected={deflected} stable={stable} />
            : <Canvas2D members={members} deflected={deflected} stable={stable} exploded={exploded} showLabels={showLabels} />
          }
        </div>

        {/* Load slider */}
        <div style={{ padding:"12px 16px", borderTop:`1px solid ${T.bdr}`, background:T.bg2, flexShrink:0 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:13, color:T.txt1 }}>
              <Sliders size={13} color={T.amber}/> Live Environmental Load
            </div>
            <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:14, fontWeight:700, color:T.amber }}>
              {load} kN
            </div>
          </div>
          <input type="range" min={0} max={200} value={load}
            onChange={e=>setLoad(Number(e.target.value))}
            style={{ width:"100%", accentColor:T.amber }} />
          {cladding !== "none" && (
            <div style={{ marginTop:7, fontSize:11, color:T.green, display:"flex", alignItems:"center", gap:4, background:`${T.green}10`, padding:"3px 8px", borderRadius:5, width:"fit-content", border:`1px solid ${T.green}30` }}>
              <Weight size={10}/> +{metrics.deadKN.toFixed(1)} kN dead load ({CLADDING[cladding].name})
            </div>
          )}
        </div>
      </div>

      {/* ── RIGHT: Analysis ── */}
      <div style={{ ...s.panel, overflowY:"auto" }}>
        <PanelHead title="Live Analysis" icon={<Zap size={13} color={T.amber}/>} />
        <div style={{ padding:"12px 14px", display:"flex", flexDirection:"column", gap:12 }}>

          {/* Cost card */}
          <div style={{ background:T.bg3, border:`1px solid ${T.green}30`, borderRadius:10, padding:"12px 14px" }}>
            <div style={{ fontSize:10, color:T.green, fontWeight:600, textTransform:"uppercase", letterSpacing:1, marginBottom:4, display:"flex", alignItems:"center", gap:4 }}>
              <Calculator size={10}/> System Cost
            </div>
            <div style={{ display:"flex", alignItems:"baseline", gap:4, marginBottom:2 }}>
              <span style={{ fontSize:13, color:T.green, fontWeight:700 }}>RM</span>
              <span style={{ fontSize:26, fontWeight:800, fontFamily:"'JetBrains Mono',monospace", color:T.txt0 }}>
                {stable ? Math.round(metrics.totalCost).toLocaleString() : "—"}
              </span>
            </div>
            <div style={{ fontSize:10, color:T.txt2, display:"flex", justifyContent:"space-between" }}>
              <span>Struct: RM {Math.round(metrics.sC).toLocaleString()}</span>
              <span>Clad: RM {Math.round(metrics.cC).toLocaleString()}</span>
            </div>
          </div>

          {/* Carbon card */}
          <MiniStat label="Carbon Footprint" value={stable ? `${Math.round(metrics.totalCO2).toLocaleString()} kg` : "—"} sub="CO₂ equivalent" icon={<Leaf size={11} color={T.green}/>} color={T.green} />
          <MiniStat label="Total Weight"     value={stable ? `${Math.round(metrics.totalWeight).toLocaleString()} kg` : "—"} sub={`Roof: ${metrics.roofArea.toFixed(1)} m²`} icon={<Weight size={11} color={T.amber}/>} color={T.amber} />

          <Divider />

          {/* Legend */}
          <Section label="Force Legend">
            {[["Tension","(member stretching)", T.blue],["Compression","(member squeezed)", T.red],["Zero Force","stable geometry", T.zero]].map(([l,s,c]) => (
              <div key={l} style={{ display:"flex", alignItems:"center", gap:7, marginBottom:5 }}>
                <div style={{ width:12, height:12, borderRadius:3, background:c, flexShrink:0 }}/>
                <div>
                  <div style={{ fontSize:12, color:T.txt0, fontWeight:500 }}>{l}</div>
                  <div style={{ fontSize:10, color:T.txt2 }}>{s}</div>
                </div>
              </div>
            ))}
          </Section>

          <Divider />

          {/* Critical members */}
          <Section label="Critical Members">
            {!stable
              ? <div style={{ fontSize:11, color:T.red, textAlign:"center", background:`${T.red}10`, borderRadius:6, padding:"6px", border:`1px solid ${T.red}30` }}>Unstable geometry</div>
              : critical.length === 0
                ? <div style={{ fontSize:11, color:T.txt2, textAlign:"center" }}>No forces active</div>
                : critical.map(m => <ForcePill key={m.id} m={m} />)
            }
          </Section>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   2D CANVAS
───────────────────────────────────────────────────────── */
function Canvas2D({ members, deflected, stable, exploded, showLabels }) {
  const { nodes, setNodes, load, loadType, cladding, def } = useCtx();
  const svgRef  = useRef(null);
  const rafRef  = useRef(null);
  const [drag,  setDrag]    = useState(null);
  const [hover, setHover]   = useState(null);

  const forceColor = (t) => t === "zero" ? T.zero : t === "tension" ? T.blue : T.red;
  const forceWidth = (f) => Math.max(3, 3 + f * 0.07);

  const exp = (p1, p2) => {
    if (!exploded) return { x1:p1.x,y1:p1.y,x2:p2.x,y2:p2.y };
    const cx=(p1.x+p2.x)/2, cy=(p1.y+p2.y)/2, s=0.76;
    return { x1:cx+(p1.x-cx)*s, y1:cy+(p1.y-cy)*s, x2:cx+(p2.x-cx)*s, y2:cy+(p2.y-cy)*s };
  };

  useEffect(() => {
    document.body.style.overflow = drag ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [drag]);

  const onDown = useCallback((e, id) => {
    e.stopPropagation();
    try { e.target.setPointerCapture(e.pointerId); } catch {}
    setDrag(id); setHover(null);
  }, []);

  const onMove = useCallback((e) => {
    if (!drag || !svgRef.current) return;
    if (rafRef.current) return;
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    rafRef.current = requestAnimationFrame(() => {
      const r = svgRef.current.getBoundingClientRect();
      setNodes(prev => ({
        ...prev,
        [drag]: {
          x: Math.max(20, Math.min(780, (cx - r.left)  * (800 / r.width))),
          y: Math.max(20, Math.min(380, (cy - r.top)   * (400 / r.height))),
        },
      }));
      rafRef.current = null;
    });
  }, [drag, setNodes]);

  const onUp = useCallback((e) => {
    if (drag) { try { e.target.releasePointerCapture(e.pointerId); } catch {} setDrag(null); }
  }, [drag]);

  const sL = deflected[def.supports[0]];
  const sR = deflected[def.supports[1]];

  return (
    <svg ref={svgRef} viewBox="0 0 800 400" style={{ width:"100%", height:"100%", touchAction:"none", opacity: stable ? 1 : 0.2 }}
      onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>

      {/* Grid */}
      <defs>
        <pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0L0 0 0 40" fill="none" stroke={T.bdr} strokeWidth="0.5" strokeDasharray="2,3"/>
        </pattern>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <rect width="100%" height="100%" fill="url(#g)" opacity="0.6"/>

      {/* Cladding overlay */}
      {cladding !== "none" && members.filter(m => m.id.startsWith("t")).map(m => {
        const p1 = deflected[m.n1], p2 = deflected[m.n2]; if (!p1||!p2) return null;
        const e = exp(p1, p2);
        return <line key={`c${m.id}`} x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
          stroke={CLADDING[cladding].hex} strokeWidth="18" strokeLinecap="round" opacity={CLADDING[cladding].opacity * 0.45} pointerEvents="none"/>;
      })}

      {/* Members */}
      {members.map(m => {
        const p1 = deflected[m.n1], p2 = deflected[m.n2]; if (!p1||!p2) return null;
        const e = exp(p1, p2);
        const col = forceColor(m.type);
        const isH = hover?.id === m.id && !drag;
        return (
          <g key={m.id}>
            <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke="transparent" strokeWidth={22} strokeLinecap="round"
              style={{ cursor:"pointer" }}
              onPointerEnter={ev => { if (!drag) setHover({ id:m.id, x:ev.clientX, y:ev.clientY, data:m, kind:"member" }); }}
              onPointerLeave={() => setHover(null)} />
            <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2}
              stroke={col} strokeWidth={forceWidth(m.absF)} strokeLinecap="round" pointerEvents="none"
              filter={load > 20 && m.type !== "zero" ? "url(#glow)" : ""}
              style={isH ? { filter:"brightness(1.6) drop-shadow(0 0 6px rgba(255,255,255,0.4))" } : {}} />
            {showLabels && m.absF > 0 && !exploded && (
              <text x={(e.x1+e.x2)/2} y={(e.y1+e.y2)/2 - 10}
                fill={T.txt0} fontSize="11" fontWeight="700" textAnchor="middle"
                style={{ pointerEvents:"none", textShadow:"0 1px 3px #000" }}
                fontFamily="JetBrains Mono, monospace">
                {m.absF.toFixed(1)}
              </text>
            )}
          </g>
        );
      })}

      {/* Nodes */}
      {Object.entries(deflected).map(([id, p]) => {
        const isSupport = def.supports.includes(id);
        const isActive  = drag === id || hover?.id === id;
        return (
          <circle key={id} cx={p.x} cy={p.y} r={exploded ? 5 : isActive ? 14 : 9}
            fill={isActive ? T.blue : T.bg3}
            stroke={isActive ? T.txt0 : isSupport ? T.amber : T.bdrH}
            strokeWidth={isSupport ? "2.5" : "2"}
            style={{ cursor:"grab", transition:"r 0.1s, fill 0.1s" }}
            onPointerDown={e => onDown(e, id)}
            onPointerEnter={ev => { if (!drag) setHover({ id, x:ev.clientX, y:ev.clientY, data:{ id, isSupport, ...p }, kind:"node" }); }}
            onPointerLeave={() => setHover(null)} />
        );
      })}

      {/* Support symbols */}
      {sL && sR && (
        <g pointerEvents="none" stroke={T.txt1} strokeWidth="1.8" fill="none">
          <polygon points={`${sL.x},${sL.y+8} ${sL.x-13},${sL.y+26} ${sL.x+13},${sL.y+26}`} />
          <line x1={sL.x-18} y1={sL.y+26} x2={sL.x+18} y2={sL.y+26} strokeWidth="2.5"/>
          <circle cx={sR.x} cy={sR.y+18} r="9"/>
          <line x1={sR.x-18} y1={sR.y+27} x2={sR.x+18} y2={sR.y+27} strokeWidth="2.5"/>
        </g>
      )}

      {/* Load arrows */}
      {load > 0 && (
        <g pointerEvents="none">
          {loadType==="point" && def.pointLoadNode && deflected[def.pointLoadNode] &&
            <LoadArrow x={deflected[def.pointLoadNode].x} y={deflected[def.pointLoadNode].y-12} mag={load} angle={0}/>}
          {loadType==="distributed" && def.loadNodes?.map(n =>
            deflected[n] ? <LoadArrow key={n} x={deflected[n].x} y={deflected[n].y-12} mag={load*0.5} angle={0}/> : null)}
          {loadType==="wind" && def.windNodes?.map(n =>
            deflected[n] ? <LoadArrow key={n} x={deflected[n].x-12} y={deflected[n].y} mag={load*0.5} angle={-90}/> : null)}
        </g>
      )}

      {/* Tooltip */}
      {hover && !drag && <Tooltip2D hover={hover}/>}
    </svg>
  );
}

function LoadArrow({ x, y, mag, angle }) {
  const h = 28 + mag * 0.28;
  return (
    <g transform={`translate(${x},${y}) rotate(${angle}) translate(0,${-h})`}>
      <line x1="0" y1="0" x2="0" y2={h-10} stroke={T.amber} strokeWidth="3.5" strokeLinecap="round"/>
      <polygon points="-5,-8 5,-8 0,0" fill={T.amber} transform={`translate(0,${h})`}/>
    </g>
  );
}

function Tooltip2D({ hover }) {
  const { x, y, kind, data } = hover;
  if (!data) return null;
  const bg = kind==="member"
    ? data.type==="tension" ? `${T.blue}22` : data.type==="compression" ? `${T.red}22` : `${T.zero}22`
    : `${T.bg0}EE`;
  const bdr = kind==="member"
    ? data.type==="tension" ? T.blue : data.type==="compression" ? T.red : T.zero
    : T.bdrH;
  return (
    <foreignObject x={x - 140} y={y - 130} width="200" height="120" style={{ pointerEvents:"none", overflow:"visible" }}>
      <div style={{ background:bg, border:`1px solid ${bdr}`, borderRadius:10, padding:"10px 12px", backdropFilter:"blur(8px)", width:200 }}>
        {kind === "member" ? (
          <>
            <div style={{ fontSize:10, fontWeight:700, color:T.txt1, textTransform:"uppercase", letterSpacing:0.8, marginBottom:4 }}>{memberLabel(data.id)}</div>
            <div style={{ fontSize:16, fontWeight:700, fontFamily:"'JetBrains Mono',monospace", color: data.type==="tension" ? T.blue : data.type==="compression" ? T.red : T.zero }}>
              {data.absF.toFixed(1)} kN
            </div>
            <div style={{ fontSize:11, color:T.txt1, marginTop:3, lineHeight:1.4 }}>
              {data.type==="tension" ? "Tension — member is being stretched" : data.type==="compression" ? "Compression — member is being crushed" : "Zero-force — provides stability only"}
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize:11, fontWeight:700, color:T.txt0 }}>{data.isSupport ? "Support Node" : "Structural Joint"}</div>
            <div style={{ fontSize:11, color:T.txt1, marginTop:3, lineHeight:1.4 }}>
              {data.isSupport ? "Ground anchor — drag changes geometry only" : "Drag freely to reshape the truss geometry"}
            </div>
          </>
        )}
      </div>
    </foreignObject>
  );
}

/* ─────────────────────────────────────────────────────────
   3D CANVAS
───────────────────────────────────────────────────────── */
function Canvas3D({ members, deflected, stable }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const [ready, setReady] = useState(false);
  const { load, loadType, def, cladding } = useCtx();

  useEffect(() => {
    let raf, renderer, camera, scene, controls, mounted = true;
    const init = async () => {
      try {
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js");
        await loadScript("https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js");
      } catch { return; }
      const THREE = window.THREE;
      if (!mountRef.current || !THREE || !mounted) return;

      scene = new THREE.Scene();
      scene.background = new THREE.Color(T.bg0);
      sceneRef.current = scene;

      const grid = new THREE.GridHelper(1200, 24, 0x1E2D42, 0x172236);
      grid.position.set(400, -385, 0);
      scene.add(grid);

      scene.add(Object.assign(new THREE.AmbientLight(0xffffff, 0.65)));
      const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(400, 600, 700); scene.add(dl);
      const bl = new THREE.DirectionalLight(0x4080ff, 0.25); bl.position.set(400, 200, -600); scene.add(bl);

      const w = mountRef.current.clientWidth, h = mountRef.current.clientHeight;
      camera = new THREE.PerspectiveCamera(42, w / Math.max(h, 1), 1, 5000);
      camera.position.set(400, -30, 860);

      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      while (mountRef.current.firstChild) mountRef.current.removeChild(mountRef.current.firstChild);
      mountRef.current.appendChild(renderer.domElement);

      if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.target.set(400, -200, 0);
        controls.enableDamping = true; controls.dampingFactor = 0.06;
        controls.maxPolarAngle = Math.PI / 2 + 0.15;
      }
      setReady(true);

      const ro = new ResizeObserver(() => {
        if (!mountRef.current || !renderer || !camera || !mounted) return;
        const nw = mountRef.current.clientWidth, nh = mountRef.current.clientHeight;
        camera.aspect = nw / Math.max(nh, 1); camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      });
      ro.observe(mountRef.current);

      const loop = () => { if (!mounted) return; raf = requestAnimationFrame(loop); controls?.update(); renderer.render(scene, camera); };
      loop();
    };
    init();
    return () => { mounted = false; cancelAnimationFrame(raf); renderer?.dispose(); sceneRef.current && disposeObj(sceneRef.current); };
  }, []);

  useEffect(() => {
    const THREE = window.THREE, scene = sceneRef.current;
    if (!THREE || !scene || !stable) return;
    const old = scene.getObjectByName("trussMesh");
    if (old) { disposeObj(old); scene.remove(old); }

    const g = new THREE.Group(); g.name = "trussMesh";

    // Per-type materials matching 2D colour legend
    const mats = {
      tension:     new THREE.MeshPhongMaterial({ color:0x3B82F6, shininess:90, emissive:0x0a1e40, emissiveIntensity:0.25 }),
      compression: new THREE.MeshPhongMaterial({ color:0xEF4444, shininess:90, emissive:0x400a0a, emissiveIntensity:0.25 }),
      zero:        new THREE.MeshPhongMaterial({ color:0x64748B, shininess:40 }),
      purlin:      new THREE.MeshPhongMaterial({ color:0x334155, shininess:30 }),
      node:        new THREE.MeshPhongMaterial({ color:0x1E293B, shininess:120 }),
      support:     new THREE.MeshPhongMaterial({ color:0x10B981, shininess:60 }),
    };

    const cyl = (p1, p2, r, mat) => {
      const d = p1.distanceTo(p2); if (d < 0.1) return;
      const geo = new THREE.CylinderGeometry(r, r, d, 12);
      const m   = new THREE.Mesh(geo, mat);
      m.position.copy(p1.clone().add(p2).divideScalar(2));
      let dir = p2.clone().sub(p1); if (dir.lengthSq() < 1e-5) dir.set(0,1,0); else dir.normalize();
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
      g.add(m);
    };

    const zz = [155, -155];
    zz.forEach(z => {
      // Nodes
      Object.values(deflected).forEach(p => {
        if (!p) return;
        const s = new THREE.Mesh(new THREE.SphereGeometry(11, 16, 16), mats.node);
        s.position.set(p.x, -p.y, z); g.add(s);
      });
      // Members — colour coded by force type
      members.forEach(m => {
        if (!deflected[m.n1] || !deflected[m.n2]) return;
        const r = Math.max(4, 4 + m.absF * 0.07);
        cyl(
          new THREE.Vector3(deflected[m.n1].x, -deflected[m.n1].y, z),
          new THREE.Vector3(deflected[m.n2].x, -deflected[m.n2].y, z),
          r, mats[m.type]
        );
      });
    });

    // Purlins (cross members)
    Object.values(deflected).forEach(p => {
      if (!p) return;
      cyl(new THREE.Vector3(p.x,-p.y,155), new THREE.Vector3(p.x,-p.y,-155), 3.5, mats.purlin);
    });

    // Cladding
    if (cladding !== "none") {
      const cd = CLADDING[cladding];
      const cm = new THREE.MeshPhongMaterial({
        color: parseInt(cd.hex.replace("#",""), 16), transparent: cd.opacity < 1,
        opacity: cd.opacity, side: THREE.DoubleSide, shininess: cladding==="glass" ? 120 : 20,
      });
      members.filter(m => m.id.startsWith("t")).forEach(m => {
        if (!deflected[m.n1]||!deflected[m.n2]) return;
        const p1 = new THREE.Vector3(deflected[m.n1].x,-deflected[m.n1].y,0);
        const p2 = new THREE.Vector3(deflected[m.n2].x,-deflected[m.n2].y,0);
        const d  = p1.distanceTo(p2);
        const ag = Math.atan2(p2.y-p1.y, p2.x-p1.x);
        const geo = new THREE.PlaneGeometry(d, 310);
        geo.rotateX(-Math.PI/2); geo.rotateZ(ag);
        const mesh = new THREE.Mesh(geo, cm);
        mesh.position.copy(p1.clone().add(p2).divideScalar(2));
        const n = new THREE.Vector3(-Math.sin(ag), Math.cos(ag), 0).normalize();
        mesh.position.add(n.multiplyScalar(6)); g.add(mesh);
      });
    }

    // Support boxes
    zz.forEach(z => def.supports.forEach(sid => {
      if (!deflected[sid]) return;
      const bx = new THREE.Mesh(new THREE.BoxGeometry(36,18,36), mats.support);
      bx.position.set(deflected[sid].x, -deflected[sid].y - 14, z); g.add(bx);
    }));

    // Load arrows
    if (load > 0) {
      const arrow = (nid, dir, col) => {
        if (!deflected[nid]) return;
        zz.forEach(z => {
          const o = new THREE.Vector3(deflected[nid].x, -deflected[nid].y, z);
          const len = 38 + load * 0.38; o.sub(dir.clone().multiplyScalar(len));
          g.add(new THREE.ArrowHelper(dir, o, len, col, 18, 13));
        });
      };
      if (loadType==="point" && def.pointLoadNode) arrow(def.pointLoadNode, new THREE.Vector3(0,-1,0), 0xF59E0B);
      else if (loadType==="distributed") def.loadNodes?.forEach(n => arrow(n, new THREE.Vector3(0,-1,0), 0xF59E0B));
      else if (loadType==="wind")        def.windNodes?.forEach(n  => arrow(n, new THREE.Vector3(1,0,0), 0xF59E0B));
    }

    scene.add(g);
  }, [members, deflected, load, loadType, def, cladding, stable]);

  return (
    <div style={{ width:"100%", height:"100%", position:"relative" }}>
      {!ready && (
        <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:10, background:T.bg0, borderRadius:12 }}>
          <div style={{ width:36, height:36, borderRadius:"50%", border:`3px solid ${T.green}`, borderTopColor:"transparent" }} className="spin"/>
          <div style={{ fontSize:12, color:T.green, fontFamily:"'JetBrains Mono',monospace", letterSpacing:2, textTransform:"uppercase" }}>Loading 3D Engine</div>
        </div>
      )}
      <div ref={mountRef} style={{ width:"100%", height:"100%", cursor:"move" }}/>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   THEORY TAB
───────────────────────────────────────────────────────── */
function TheoryTab() {
  const [open, setOpen] = useState("top");
  const items = [
    { id:"top",     title:"Top Chord",         badge:"Compression", badgeC:T.red,   icon:<ArrowDownToLine size={16} color={T.red}/>,
      body:"The uppermost members form the roof line. Under standard downward gravity loads, they are always under COMPRESSION — squeezed from both ends. This is why adequate buckling resistance is critical here. When you slide the load up and see red members glowing on the top chord, the physics is working correctly." },
    { id:"bot",     title:"Bottom Chord",       badge:"Tension",     badgeC:T.blue,  icon:<Move3d size={16} color={T.blue}/>,
      body:"The lowest horizontal members tie the two support points together, resisting the tendency of the roof to push outward at the base. Under gravity, the bottom chord is always in TENSION — stretched. This is why high-tensile steel is so efficient here. Timber bottom chords need mechanical connectors to handle tension joints." },
    { id:"web",     title:"Web Members",        badge:"Varies",      badgeC:T.purple,icon:<Zap size={16} color={T.purple}/>,
      body:"Diagonals and verticals transfer shear between the chords. Their force type depends on the truss topology: in a Pratt truss, diagonals are designed to carry tension (more efficient for steel). In a Howe truss, they carry compression. Warren trusses alternate — try switching topology and observing the colour flip in real time." },
    { id:"zero",    title:"Zero-Force Members", badge:"Zero",        badgeC:T.zero,  icon:<Activity size={16} color={T.zero}/>,
      body:"Grey members carry no axial force in a specific load case. They may appear redundant, but are structurally essential: they prevent slender members from buckling in compression, maintain geometric stability under asymmetric or dynamic loads, and ensure the truss keeps its shape when unloaded. Never remove them from a real design." },
    { id:"support", title:"Support Conditions", badge:"Reactions",   badgeC:T.amber, icon:<Building2 size={16} color={T.amber}/>,
      body:"The triangle (▽) is a PIN — resists forces in all directions but permits rotation. The circle (○) is a ROLLER — resists vertical force only, allowing horizontal movement. This pair is the correct statically determinate arrangement. Using two pins would over-constrain the truss and cause thermal stress." },
  ];

  return (
    <div style={{ flex:1, overflowY:"auto", padding:"24px 32px" }}>
      <div style={{ maxWidth:760, margin:"0 auto" }}>
        {/* Hero */}
        <div style={{ textAlign:"center", marginBottom:32 }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:`${T.blue}18`, border:`1px solid ${T.blue}30`, borderRadius:20, padding:"4px 14px", color:T.blue, fontSize:11, fontWeight:600, marginBottom:12, letterSpacing:0.8, textTransform:"uppercase" }}>
            <BookOpen size={11}/> Structural Theory Reference
          </div>
          <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:28, fontWeight:800, color:T.txt0, marginBottom:10 }}>Understanding Trusses</h2>
          <p style={{ color:T.txt1, fontSize:14, lineHeight:1.7, maxWidth:560, margin:"0 auto" }}>
            A truss converts applied loads into pure axial forces — every member carries only tension or compression, never bending. This makes them extremely material-efficient for long spans.
          </p>
        </div>

        {/* Stats row */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:24 }}>
          {[
            { v:"Triangles", label:"Load path mechanism",    c:T.blue   },
            { v:"2m+3=2j",   label:"Statical determinacy",   c:T.green  },
            { v:"3 types",   label:"Point / Area / Wind",    c:T.amber  },
          ].map(s => (
            <div key={s.v} style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:10, padding:"14px", textAlign:"center" }}>
              <div style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:18, fontWeight:700, color:s.c }}>{s.v}</div>
              <div style={{ fontSize:11, color:T.txt2, marginTop:4 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Accordion */}
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {items.map(it => (
            <div key={it.id} style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, overflow:"hidden" }}>
              <button onClick={()=>setOpen(open===it.id ? null : it.id)} style={{
                width:"100%", background:"none", border:"none", cursor:"pointer",
                padding:"14px 18px", display:"flex", alignItems:"center", gap:12, textAlign:"left",
              }}>
                <div style={{ width:32, height:32, borderRadius:8, background:T.bg3, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{it.icon}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:14, fontWeight:600, color:T.txt0, fontFamily:"'Syne',sans-serif" }}>{it.title}</div>
                </div>
                <span style={{ fontSize:10, fontWeight:700, padding:"3px 8px", borderRadius:4, background:`${it.badgeC}20`, color:it.badgeC, textTransform:"uppercase", letterSpacing:0.6, marginRight:8 }}>{it.badge}</span>
                {open===it.id ? <ChevronUp size={14} color={T.txt2}/> : <ChevronDown size={14} color={T.txt2}/>}
              </button>
              {open===it.id && (
                <div style={{ padding:"0 18px 16px 18px", borderTop:`1px solid ${T.bdr}`, paddingTop:14, fontSize:13, color:T.txt1, lineHeight:1.75 }} className="fade-up">
                  {it.body}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Callout */}
        <div style={{ marginTop:24, background:`${T.amber}10`, border:`1px solid ${T.amber}30`, borderRadius:12, padding:"16px 20px", display:"flex", gap:12 }}>
          <Lightbulb size={18} color={T.amber} style={{ flexShrink:0, marginTop:2 }}/>
          <div>
            <div style={{ fontSize:13, fontWeight:600, color:T.txt0, marginBottom:4 }}>Try it live</div>
            <div style={{ fontSize:13, color:T.txt1, lineHeight:1.65 }}>
              Go to Workspace → raise the load to 150 kN → switch Topology from Warren to Pratt. Watch the diagonal member colours completely reverse as the force path changes. This is the core design insight of truss topology selection.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   LOAD TEST TAB
───────────────────────────────────────────────────────── */
function LoadTestTab() {
  const { def, nodes, material, cladding } = useCtx();
  const [ltype,    setLtype]    = useState("point");
  const [running,  setRunning]  = useState(false);
  const [progress, setProgress] = useState(0);
  const [results,  setResults]  = useState(null);

  const STEPS = [0, 25, 50, 75, 100, 125, 150, 175, 200];

  const run = () => {
    setRunning(true); setProgress(0); setResults(null);
    const out = [];
    let i = 0;
    const tick = setInterval(() => {
      if (i >= STEPS.length) { clearInterval(tick); setRunning(false); setResults(out); return; }
      const { members: ms, metrics: mx, stable } = solveTruss(def, nodes, STEPS[i], ltype, material, cladding);
      out.push({
        load:    STEPS[i],
        maxF:    Math.max(...ms.map(m => m.absF)),
        cost:    mx.totalCost,
        carbon:  mx.totalCO2,
        stable,
        tCount:  ms.filter(m=>m.type==="tension").length,
        cCount:  ms.filter(m=>m.type==="compression").length,
      });
      setProgress(Math.round(((i+1)/STEPS.length)*100));
      i++;
    }, 180);
  };

  const maxF    = results ? Math.max(...results.map(r=>r.maxF), 1) : 1;
  const maxCost = results ? Math.max(...results.map(r=>r.cost), 1) : 1;
  const mat     = MATERIALS[material];

  return (
    <div style={{ flex:1, overflowY:"auto", padding:"20px 28px" }}>
      <div style={{ maxWidth:900, margin:"0 auto" }}>
        {/* Header */}
        <div style={{ textAlign:"center", marginBottom:24 }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:`${T.red}15`, border:`1px solid ${T.red}30`, borderRadius:20, padding:"4px 14px", color:T.red, fontSize:11, fontWeight:600, marginBottom:10, letterSpacing:0.8, textTransform:"uppercase" }}>
            <ShieldAlert size={11}/> Structural Load Testing
          </div>
          <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:26, fontWeight:800, color:T.txt0, marginBottom:6 }}>Progressive Load Analysis</h2>
          <p style={{ color:T.txt1, fontSize:13, maxWidth:500, margin:"0 auto", lineHeight:1.65 }}>
            Automatically sweep load levels from 0 → 200 kN and record structural response at each step.
          </p>
        </div>

        {/* Config row */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:16 }}>
          {/* Load type */}
          <div style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, padding:"16px" }}>
            <div style={{ fontSize:11, color:T.txt2, textTransform:"uppercase", letterSpacing:0.8, fontWeight:600, marginBottom:10 }}>Load Type</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:6 }}>
              {["point","distributed","wind"].map(v => (
                <button key={v} onClick={()=>!running&&setLtype(v)} style={{
                  padding:"8px 4px", borderRadius:7, border:`1px solid ${ltype===v?T.amber:T.bdr}`,
                  background: ltype===v ? `${T.amber}18` : T.bg3,
                  color: ltype===v ? T.amber : T.txt2,
                  fontSize:11, fontWeight:600, cursor:running?"not-allowed":"pointer",
                  textTransform:"capitalize",
                }}>{v}</button>
              ))}
            </div>
            <div style={{ marginTop:12, fontSize:11, color:T.txt2, borderTop:`1px solid ${T.bdr}`, paddingTop:10 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                <span>Material</span><span style={{ color:T.txt0, fontWeight:600 }}>{mat.name}</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                <span>Yield strength</span><span style={{ color:T.txt0, fontFamily:"'JetBrains Mono',monospace" }}>{mat.yield} MPa</span>
              </div>
              <div style={{ display:"flex", justifyContent:"space-between" }}>
                <span>Density</span><span style={{ color:T.txt0, fontFamily:"'JetBrains Mono',monospace" }}>{mat.density} kg/m³</span>
              </div>
            </div>
          </div>

          {/* Run panel */}
          <div style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, padding:"16px", display:"flex", flexDirection:"column" }}>
            <div style={{ fontSize:11, color:T.txt2, textTransform:"uppercase", letterSpacing:0.8, fontWeight:600, marginBottom:10 }}>Test Sweep</div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:6, marginBottom:12 }}>
              {STEPS.filter(s=>s>0).map(s => (
                <div key={s} style={{
                  textAlign:"center", padding:"5px 4px", borderRadius:6,
                  border:`1px solid ${results?.find(r=>r.load===s) ? T.green : T.bdr}`,
                  background: results?.find(r=>r.load===s) ? `${T.green}12` : T.bg3,
                  color: results?.find(r=>r.load===s) ? T.green : T.txt2,
                  fontSize:10, fontFamily:"'JetBrains Mono',monospace",
                }}>{s}</div>
              ))}
            </div>
            {running && (
              <div style={{ marginBottom:10 }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, color:T.txt2, marginBottom:5 }}>
                  <span>Running…</span><span>{progress}%</span>
                </div>
                <div style={{ height:4, background:T.bg4, borderRadius:2, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:`${progress}%`, background:`linear-gradient(90deg,${T.blue},${T.green})`, transition:"width 0.18s", borderRadius:2 }}/>
                </div>
              </div>
            )}
            <div style={{ flex:1 }}/>
            <button onClick={run} disabled={running} style={{
              width:"100%", padding:"10px", borderRadius:8, border:"none",
              background: running ? T.bg4 : `linear-gradient(135deg,${T.blue},${T.green})`,
              color: running ? T.txt2 : "#fff",
              fontWeight:700, cursor:running?"not-allowed":"pointer", fontSize:13,
              display:"flex", alignItems:"center", justifyContent:"center", gap:6,
              fontFamily:"'Syne',sans-serif",
            }}>
              {running ? <><Loader2 size={14} className="spin"/>Testing…</> : <><Zap size={14}/>Run Progressive Test</>}
            </button>
          </div>
        </div>

        {/* Results */}
        {results && (
          <div style={{ display:"flex", flexDirection:"column", gap:14 }} className="fade-up">
            {/* KPIs */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10 }}>
              {[
                { label:"Max Force",     val:`${Math.max(...results.map(r=>r.maxF)).toFixed(1)} kN`, c:T.amber },
                { label:"Max Cost",      val:`RM ${Math.round(Math.max(...results.map(r=>r.cost))).toLocaleString()}`, c:T.green },
                { label:"Tests Passed",  val:`${results.filter(r=>r.stable).length} / ${results.length}`, c:T.blue },
                { label:"Max Carbon",    val:`${Math.round(results[results.length-1]?.carbon||0)} kg`, c:"#4ADE80" },
              ].map(k => (
                <div key={k.label} style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:10, padding:"12px 14px" }}>
                  <div style={{ fontSize:10, color:T.txt2, textTransform:"uppercase", letterSpacing:0.7, marginBottom:5 }}>{k.label}</div>
                  <div style={{ fontSize:18, fontWeight:700, fontFamily:"'JetBrains Mono',monospace", color:k.c }}>{k.val}</div>
                </div>
              ))}
            </div>

            {/* SVG Chart */}
            <div style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, padding:"16px 20px" }}>
              <div style={{ fontSize:12, fontWeight:600, color:T.txt1, marginBottom:12, display:"flex", alignItems:"center", gap:6 }}>
                <TrendingUp size={13} color={T.blue}/> Max Member Force vs Applied Load
              </div>
              <svg viewBox="0 0 620 160" style={{ width:"100%", height:160 }}>
                {[0,25,50,75,100].map(pct => (
                  <g key={pct}>
                    <line x1="46" y1={148-(pct/100)*130} x2="608" y2={148-(pct/100)*130} stroke={T.bdr} strokeWidth="0.5" strokeDasharray="3,3"/>
                    <text x="40" y={152-(pct/100)*130} fill={T.txt2} fontSize="9" textAnchor="end" fontFamily="JetBrains Mono,monospace">
                      {Math.round(pct/100*maxF)}
                    </text>
                  </g>
                ))}
                {results.map((r,i)=>(
                  <text key={i} x={46+i*(562/Math.max(results.length-1,1))} y="160" fill={T.txt2} fontSize="9" textAnchor="middle" fontFamily="JetBrains Mono,monospace">{r.load}</text>
                ))}
                {results.length>1 && (
                  <polyline
                    points={results.map((r,i)=>`${46+i*(562/Math.max(results.length-1,1))},${148-(r.maxF/maxF)*130}`).join(" ")}
                    fill="none" stroke={T.blue} strokeWidth="2" strokeLinejoin="round"
                  />
                )}
                {results.map((r,i) => (
                  <circle key={i} cx={46+i*(562/Math.max(results.length-1,1))} cy={148-(r.maxF/maxF)*130}
                    r="4" fill={r.stable?T.blue:T.red} stroke={T.bg2} strokeWidth="2"/>
                ))}
              </svg>
              <div style={{ display:"flex", gap:16, marginTop:6, fontSize:11, color:T.txt2 }}>
                <span style={{ display:"flex", alignItems:"center", gap:4 }}><span style={{ width:8, height:8, borderRadius:"50%", background:T.blue, display:"inline-block" }}/> Stable</span>
                <span style={{ display:"flex", alignItems:"center", gap:4 }}><span style={{ width:8, height:8, borderRadius:"50%", background:T.red, display:"inline-block" }}/> Unstable</span>
                <span style={{ marginLeft:"auto" }}>X: Load (kN) | Y: Max force (kN)</span>
              </div>
            </div>

            {/* Table */}
            <div style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, overflow:"hidden" }}>
              <div style={{ padding:"12px 16px", borderBottom:`1px solid ${T.bdr}`, display:"flex", alignItems:"center", gap:6, fontSize:12, fontWeight:600, color:T.txt1 }}>
                <TableProperties size={13}/> Detailed Results
              </div>
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
                  <thead>
                    <tr style={{ background:T.bg3 }}>
                      {["Load (kN)","Max Force","Tension","Compression","Cost (RM)","Carbon (kg)","Status"].map(h=>(
                        <th key={h} style={{ padding:"8px 14px", textAlign:"left", color:T.txt2, fontWeight:600, fontSize:10, textTransform:"uppercase", letterSpacing:0.7, whiteSpace:"nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r,i)=>(
                      <tr key={i} style={{ borderTop:`1px solid ${T.bdr}` }}>
                        <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.amber, fontWeight:700 }}>{r.load}</td>
                        <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.txt0 }}>{r.maxF.toFixed(1)}</td>
                        <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.blue }}>{r.tCount}</td>
                        <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.red }}>{r.cCount}</td>
                        <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.green }}>{Math.round(r.cost).toLocaleString()}</td>
                        <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:"#4ADE80" }}>{Math.round(r.carbon)}</td>
                        <td style={{ padding:"8px 14px" }}>
                          {r.stable
                            ? <span style={{ display:"flex", alignItems:"center", gap:4, color:T.green, fontSize:11, fontWeight:700 }}><CheckCircle2 size={12}/> PASS</span>
                            : <span style={{ display:"flex", alignItems:"center", gap:4, color:T.red,   fontSize:11, fontWeight:700 }}><XCircle size={12}/> FAIL</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   BIM DATA LAB
───────────────────────────────────────────────────────── */
function BimLab() {
  const { def, nodes, material, setMaterial, cladding, setCladding, load, loadType } = useCtx();

  const { members, metrics, stable } = useMemo(
    () => solveTruss(def, nodes, load, loadType, material, cladding),
    [def, nodes, material, cladding, load, loadType]
  );

  const grade = useMemo(() => {
    const r = metrics.totalCO2 / Math.max(load + metrics.deadKN, 1);
    return ecoGrade(r);
  }, [metrics, load]);

  const matComps = useMemo(() =>
    Object.values(MATERIALS).map(m => {
      const { metrics: mx } = solveTruss(def, nodes, load, loadType, m.id, cladding);
      return { ...m, cost: mx.totalCost, carbon: mx.totalCO2, weight: mx.totalWeight };
    }), [def, nodes, load, loadType, cladding]
  );

  const cladComps = useMemo(() =>
    Object.values(CLADDING).map(c => {
      const { metrics: mx } = solveTruss(def, nodes, load, loadType, material, c.id);
      return { ...c, cost: mx.totalCost, carbon: mx.totalCO2 };
    }), [def, nodes, load, loadType, material]
  );

  const maxMC = Math.max(...matComps.map(m=>m.cost), 1);
  const maxCC = Math.max(...matComps.map(m=>m.carbon), 1);

  return (
    <div style={{ flex:1, overflowY:"auto", padding:"16px 24px" }}>
      <div style={{ maxWidth:1200, margin:"0 auto" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18, flexWrap:"wrap", gap:12 }}>
          <div>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
              <LayoutTemplate size={18} color={T.green}/>
              <h2 style={{ fontFamily:"'Syne',sans-serif", fontSize:22, fontWeight:800, color:T.txt0 }}>BIM Lab</h2>
              <span style={{ fontSize:10, background:`${T.green}18`, border:`1px solid ${T.green}30`, color:T.green, padding:"2px 8px", borderRadius:10, fontWeight:700, letterSpacing:0.6 }}>STAGE 2</span>
            </div>
            <div style={{ fontSize:12, color:T.txt2 }}>Quantity Surveying · Cost Analysis · Environmental Impact</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{
              width:72, height:72, borderRadius:14,
              background:`${grade.c}18`, border:`2px solid ${grade.c}50`,
              display:"flex", alignItems:"center", justifyContent:"center",
              flexShrink:0,
            }}>
              <span style={{ fontSize:40, fontWeight:900, fontFamily:"'JetBrains Mono',monospace", color:grade.c, lineHeight:1 }}>{grade.g}</span>
            </div>
            <div style={{ maxWidth:220 }}>
              <div style={{ fontSize:10, color:T.txt2, textTransform:"uppercase", letterSpacing:0.7, marginBottom:2 }}>ECO RATING</div>
              <div style={{ fontSize:14, fontWeight:700, color:grade.c, marginBottom:4 }}>{grade.label}</div>
              <div style={{ fontSize:11, color:T.txt1, lineHeight:1.5, background:`${grade.c}0D`, border:`1px solid ${grade.c}25`, borderRadius:7, padding:"5px 8px" }}>
                💡 {grade.tip}
              </div>
            </div>
          </div>
        </div>

        {/* KPI Row */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:16 }}>
          {[
            { label:"Total Project Cost",  value:`RM ${stable?Math.round(metrics.totalCost).toLocaleString():"—"}`, sub:`Struct: RM ${Math.round(metrics.sC).toLocaleString()} + Clad: RM ${Math.round(metrics.cC).toLocaleString()}`, icon:<Calculator size={14} color={T.green}/>,  border:T.green  },
            { label:"System Weight",       value:`${stable?Math.round(metrics.totalWeight).toLocaleString():"—"} kg`, sub:`Roof area: ${metrics.roofArea.toFixed(1)} m²`,                                                                                                                    icon:<Weight size={14} color={T.amber}/>,  border:T.amber  },
            { label:"Carbon Footprint",    value:`${stable?Math.round(metrics.totalCO2).toLocaleString():"—"} kg`,   sub:`CO₂ equivalent · Grade ${grade.g}`,                                                                                                                               icon:<Leaf size={14} color={T.green}/>, border:"#4ADE80" },
            { label:"Applied Load",        value:`${load} kN`,                                                        sub:`Dead: ${metrics.deadKN.toFixed(1)} kN · Type: ${loadType}`,                                                                                                      icon:<Zap size={14} color={T.blue}/>,     border:T.blue   },
          ].map(k => (
            <div key={k.label} style={{ background:T.bg2, border:`1px solid ${k.border}28`, borderRadius:12, padding:"14px 16px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                <div style={{ fontSize:10, color:T.txt2, textTransform:"uppercase", letterSpacing:0.7, fontWeight:600 }}>{k.label}</div>
                {k.icon}
              </div>
              <div style={{ fontSize:20, fontWeight:800, fontFamily:"'JetBrains Mono',monospace", color:T.txt0, marginBottom:3 }}>{k.value}</div>
              <div style={{ fontSize:10, color:T.txt2 }}>{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Material comparison */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14 }}>
          {/* Cost bars */}
          <div style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, padding:"16px" }}>
            <div style={{ fontSize:12, fontWeight:600, color:T.txt1, marginBottom:12, display:"flex", alignItems:"center", gap:6 }}><BarChart3 size={13} color={T.blue}/>Material Cost Comparison</div>
            {matComps.map(m => (
              <div key={m.id} onClick={()=>setMaterial(m.id)} style={{ marginBottom:10, cursor:"pointer", borderRadius:8, padding:"8px 10px", border:`1px solid ${material===m.id?T.blue:T.bdr}`, background:material===m.id?`${T.blue}10`:T.bg3, transition:"all 0.15s" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:5 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <div style={{ width:8, height:8, borderRadius:"50%", background:m.dot }}/>
                    <span style={{ fontSize:12, fontWeight:500, color:T.txt0 }}>{m.name}</span>
                    {material===m.id && <span style={{ fontSize:9, background:`${T.blue}20`, color:T.blue, padding:"1px 6px", borderRadius:4, fontWeight:700 }}>ACTIVE</span>}
                  </div>
                  <span style={{ fontSize:11, fontFamily:"'JetBrains Mono',monospace", color:T.green }}>RM {Math.round(m.cost).toLocaleString()}</span>
                </div>
                <div style={{ height:5, background:T.bg4, borderRadius:3, overflow:"hidden" }}>
                  <div style={{ height:"100%", width:`${(m.cost/maxMC)*100}%`, background:`linear-gradient(90deg,${T.green},#4ADE80)`, borderRadius:3, transition:"width 0.4s" }}/>
                </div>
              </div>
            ))}
          </div>

          {/* Carbon bars */}
          <div style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, padding:"16px" }}>
            <div style={{ fontSize:12, fontWeight:600, color:T.txt1, marginBottom:12, display:"flex", alignItems:"center", gap:6 }}><Leaf size={13} color="#4ADE80"/>Carbon Footprint Comparison</div>
            {[...matComps].sort((a,b)=>a.carbon-b.carbon).map(m => {
              const g = ecoGrade(m.carbon / Math.max(load, 1));
              return (
                <div key={m.id} onClick={()=>setMaterial(m.id)} style={{ marginBottom:10, cursor:"pointer", borderRadius:8, padding:"8px 10px", border:`1px solid ${material===m.id?"#4ADE80":T.bdr}`, background:material===m.id?`rgba(74,222,128,0.08)`:T.bg3, transition:"all 0.15s" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:5 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                      <span style={{ fontSize:13, fontWeight:900, fontFamily:"'JetBrains Mono',monospace", color:g.c }}>{g.g}</span>
                      <span style={{ fontSize:12, fontWeight:500, color:T.txt0 }}>{m.name}</span>
                    </div>
                    <span style={{ fontSize:11, fontFamily:"'JetBrains Mono',monospace", color:"#4ADE80" }}>{Math.round(m.carbon)} kg</span>
                  </div>
                  <div style={{ height:5, background:T.bg4, borderRadius:3, overflow:"hidden" }}>
                    <div style={{ height:"100%", width:`${(m.carbon/maxCC)*100}%`, background:g.c, borderRadius:3, opacity:0.7, transition:"width 0.4s" }}/>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Member Schedule */}
        <div style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, overflow:"hidden", marginBottom:14 }}>
          <div style={{ padding:"12px 18px", borderBottom:`1px solid ${T.bdr}`, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div style={{ fontSize:13, fontWeight:600, color:T.txt1, display:"flex", alignItems:"center", gap:6 }}><TableProperties size={13}/> Member Schedule — {def.name}</div>
            <div style={{ display:"flex", gap:10, fontSize:10, color:T.txt2 }}>
              <span style={{ display:"flex", alignItems:"center", gap:3 }}><span style={{ width:6, height:6, borderRadius:1, background:T.blue, display:"inline-block" }}/> Tension</span>
              <span style={{ display:"flex", alignItems:"center", gap:3 }}><span style={{ width:6, height:6, borderRadius:1, background:T.red, display:"inline-block" }}/> Compression</span>
              <span style={{ display:"flex", alignItems:"center", gap:3 }}><span style={{ width:6, height:6, borderRadius:1, background:T.zero, display:"inline-block" }}/> Zero</span>
            </div>
          </div>
          <div style={{ overflowX:"auto" }}>
            <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
              <thead>
                <tr style={{ background:T.bg3 }}>
                  {["ID","Member Type","Length (m)","Axial Force (kN)","Type","Weight (kg)","Cost (RM)"].map(h=>(
                    <th key={h} style={{ padding:"9px 14px", textAlign:"left", color:T.txt2, fontWeight:600, fontSize:10, textTransform:"uppercase", letterSpacing:0.6, whiteSpace:"nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {members.map((m,i)=>(
                  <tr key={m.id} style={{ borderTop:`1px solid ${T.bdr}`, background:i%2===0?T.bg2:T.bg3 }}>
                    <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", fontWeight:700, color:T.txt0 }}>{m.id.toUpperCase()}</td>
                    <td style={{ padding:"8px 14px", color:T.txt1 }}>{memberLabel(m.id).split(" ").slice(0,2).join(" ")}</td>
                    <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.txt1 }}>{m.Lm?.toFixed(2)||"—"}</td>
                    <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", fontWeight:700, color:m.type==="tension"?T.blue:m.type==="compression"?T.red:T.zero }}>
                      {m.absF?.toFixed(1)||"0.0"}
                    </td>
                    <td style={{ padding:"8px 14px" }}>
                      <span style={{ fontSize:10, fontWeight:700, padding:"2px 7px", borderRadius:4, textTransform:"uppercase", letterSpacing:0.5,
                        background:m.type==="tension"?`${T.blue}20`:m.type==="compression"?`${T.red}20`:`${T.zero}20`,
                        color:m.type==="tension"?T.blue:m.type==="compression"?T.red:T.zero,
                      }}>{m.type}</span>
                    </td>
                    <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.txt1 }}>{m.wt?.toFixed(1)||"—"}</td>
                    <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.green }}>{m.cost?Math.round(m.cost).toLocaleString():"—"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{ borderTop:`2px solid ${T.bdrH}`, background:T.bg3 }}>
                  <td colSpan={5} style={{ padding:"10px 14px", color:T.txt1, fontWeight:600, textAlign:"right", fontSize:12 }}>Structural Subtotal →</td>
                  <td style={{ padding:"10px 14px", fontFamily:"'JetBrains Mono',monospace", fontWeight:700, color:T.txt0 }}>{Math.round(metrics.sW).toLocaleString()}</td>
                  <td style={{ padding:"10px 14px", fontFamily:"'JetBrains Mono',monospace", fontWeight:700, color:T.green }}>RM {Math.round(metrics.sC).toLocaleString()}</td>
                </tr>
                {cladding!=="none" && (
                  <tr style={{ borderTop:`1px solid ${T.bdr}`, background:T.bg3 }}>
                    <td colSpan={5} style={{ padding:"8px 14px", color:T.txt2, textAlign:"right", fontSize:11 }}>Cladding Subtotal →</td>
                    <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.txt1 }}>{Math.round(metrics.cW).toLocaleString()}</td>
                    <td style={{ padding:"8px 14px", fontFamily:"'JetBrains Mono',monospace", color:T.green }}>RM {Math.round(metrics.cC).toLocaleString()}</td>
                  </tr>
                )}
                <tr style={{ borderTop:`1px solid ${T.bdrH}`, background:`${T.green}10` }}>
                  <td colSpan={5} style={{ padding:"10px 14px", color:T.green, fontWeight:700, textAlign:"right", fontSize:12, textTransform:"uppercase", letterSpacing:0.6 }}>Project Total →</td>
                  <td style={{ padding:"10px 14px", fontFamily:"'JetBrains Mono',monospace", fontWeight:700, color:T.txt0 }}>{Math.round(metrics.totalWeight).toLocaleString()}</td>
                  <td style={{ padding:"10px 14px", fontFamily:"'JetBrains Mono',monospace", fontWeight:800, color:T.green, fontSize:14 }}>RM {Math.round(metrics.totalCost).toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>

        </div>

        {/* Cladding grid */}
        <div style={{ background:T.bg2, border:`1px solid ${T.bdr}`, borderRadius:12, padding:"16px" }}>
          <div style={{ fontSize:12, fontWeight:600, color:T.txt1, marginBottom:12, display:"flex", alignItems:"center", gap:6 }}><Sun size={13} color={T.amber}/>Cladding System Comparison</div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10 }}>
            {cladComps.map(c=>(
              <div key={c.id} onClick={()=>setCladding(c.id)} style={{ borderRadius:10, border:`1px solid ${cladding===c.id?T.amber:T.bdr}`, background:cladding===c.id?`${T.amber}10`:T.bg3, padding:"12px", cursor:"pointer", transition:"all 0.15s" }}>
                <div style={{ fontSize:12, fontWeight:700, color:T.txt0, marginBottom:8 }}>{c.name}</div>
                <div style={{ fontSize:10, color:T.txt2, display:"flex", flexDirection:"column", gap:4 }}>
                  <div style={{ display:"flex", justifyContent:"space-between" }}><span>Weight</span><span style={{ color:T.txt0, fontFamily:"'JetBrains Mono',monospace" }}>{c.weightSqM} kg/m²</span></div>
                  <div style={{ display:"flex", justifyContent:"space-between" }}><span>Cost</span><span style={{ color:T.green, fontFamily:"'JetBrains Mono',monospace" }}>RM {Math.round(c.cost).toLocaleString()}</span></div>
                  <div style={{ display:"flex", justifyContent:"space-between" }}><span>Carbon</span><span style={{ color:"#4ADE80", fontFamily:"'JetBrains Mono',monospace" }}>{Math.round(c.carbon)} kg</span></div>
                </div>
                {c.id==="solar" && <div style={{ marginTop:8, fontSize:10, color:T.amber, display:"flex", alignItems:"center", gap:3 }}><Zap size={10}/>Energy-generating</div>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   AI TUTOR PANEL
───────────────────────────────────────────────────────── */
function AiTutor() {
  const { aiOpen, setAiOpen, def, nodes, material, cladding, load, loadType, page } = useCtx();
  const [msgs,    setMsgs]    = useState([{ role:"ai", text:"Hello! I'm your **AI Structural Engineering Tutor**.\n\nI have live access to your current design — topology, loads, member forces, cost, and carbon data.\n\nTry asking me to *review your design*, *explain why members are red*, or *suggest how to reduce cost*." }]);
  const [input,   setInput]   = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [msgs]);

  if (!aiOpen) return null;

  const send = async (q = null) => {
    const text = q || input; if (!text.trim()) return;
    setMsgs(p => [...p, { role:"user", text }]); setInput(""); setLoading(true);

    try {
      const { members: ms, metrics: mx, stable } = solveTruss(def, nodes, load, loadType, material, cladding);
      const top3 = [...ms].filter(m=>isFinite(m.absF)).sort((a,b)=>b.absF-a.absF).slice(0,3);
      const ctx = `LIVE DESIGN:
- Page: ${page} | Topology: ${def.name} | Material: ${MATERIALS[material].name} (${MATERIALS[material].yield} MPa yield)
- Cladding: ${CLADDING[cladding].name} | Load: ${load} kN (${loadType}) | Status: ${stable?"STABLE":"UNSTABLE"}
- Cost: RM ${Math.round(mx.totalCost).toLocaleString()} | Weight: ${Math.round(mx.totalWeight)} kg | Carbon: ${Math.round(mx.totalCO2)} kg CO2e
- Top 3 members: ${top3.map(m=>`${m.id}(${m.type} ${Math.round(m.absF)}kN)`).join(", ")||"none"}`;

      const history = msgs.map(m => ({ role: m.role==="ai"?"assistant":"user", content: m.text }));
      history.push({ role:"user", content:`[CONTEXT: ${ctx}]\n\nStudent: ${text}` });

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({
          model:"claude-sonnet-4-20250514", max_tokens:900,
          system:`You are a warm, expert AI Structural Engineering Tutor inside StructaLab, a structural STEM learning app by UiTM Malaysia. You have live data about their design. Rules: (1) Be concise with **bold** and bullet points. (2) Reference specific member IDs and force values when relevant. (3) Always be encouraging. (4) Keep responses under 180 words unless depth is clearly needed.`,
          messages: history,
        }),
      });
      const json = await res.json();
      const reply = json.content?.[0]?.text ?? "Sorry, I couldn't connect. Please try again.";
      setMsgs(p => [...p, { role:"ai", text:reply }]);
    } catch {
      setMsgs(p => [...p, { role:"ai", text:"Connection error — please try again." }]);
    } finally { setLoading(false); }
  };

  const md = (t) => t
    .replace(/\*\*(.*?)\*\*/g, `<strong style="color:${T.txt0}">$1</strong>`)
    .replace(/\*(.*?)\*/g, `<em style="color:${T.txt1}">$1</em>`)
    .replace(/^- (.+)$/gm, `<span style="display:block;padding-left:10px;border-left:2px solid ${T.purple}40;margin:3px 0">• $1</span>`)
    .replace(/\n/g, "<br/>");

  return (
    <div style={{
      position:"absolute", right:16, bottom:16,
      width:380, maxWidth:"calc(100vw - 32px)",
      height:580, maxHeight:"calc(100vh - 120px)",
      background:T.bg2, border:`1px solid rgba(167,139,250,0.25)`,
      borderRadius:16, boxShadow:`0 20px 60px rgba(0,0,0,0.5)`,
      zIndex:50, display:"flex", flexDirection:"column", overflow:"hidden",
    }} className="fade-up">

      {/* Header */}
      <div style={{ padding:"12px 16px", borderBottom:`1px solid ${T.bdr}`, background:`linear-gradient(135deg,rgba(167,139,250,0.12),rgba(59,130,246,0.08))`, display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:30, height:30, borderRadius:8, background:`linear-gradient(135deg,${T.purple},${T.blue})`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <Bot size={15} color="#fff"/>
          </div>
          <div>
            <div style={{ fontSize:13, fontWeight:700, color:T.txt0, fontFamily:"'Syne',sans-serif", lineHeight:1 }}>AI Structural Tutor</div>
            <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:2 }}>
              <div style={{ width:5, height:5, borderRadius:"50%", background:T.green }}/>
              <span style={{ fontSize:10, color:T.green }}>Live design context</span>
            </div>
          </div>
        </div>
        <button onClick={()=>setAiOpen(false)} style={{ background:"none", border:"none", cursor:"pointer", color:T.txt2, padding:4, borderRadius:4 }}><X size={15}/></button>
      </div>

      {/* Messages */}
      <div style={{ flex:1, overflowY:"auto", padding:"12px 14px", display:"flex", flexDirection:"column", gap:10 }}>
        {msgs.map((m,i) => (
          <div key={i} style={{ display:"flex", justifyContent:m.role==="user"?"flex-end":"flex-start" }}>
            <div style={{
              maxWidth:"88%", padding:"9px 12px", borderRadius:12, fontSize:12, lineHeight:1.6,
              borderTopRightRadius: m.role==="user" ? 4 : 12,
              borderTopLeftRadius:  m.role==="ai"   ? 4 : 12,
              background: m.role==="user" ? `${T.blue}25` : T.bg3,
              border:`1px solid ${m.role==="user" ? T.blue+"40" : T.bdr}`,
              color: T.txt1,
            }}>
              <div dangerouslySetInnerHTML={{ __html: md(m.text) }}/>
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display:"flex", justifyContent:"flex-start" }}>
            <div style={{ padding:"9px 14px", borderRadius:12, borderTopLeftRadius:4, background:T.bg3, border:`1px solid ${T.bdr}`, display:"flex", alignItems:"center", gap:7 }}>
              <Loader2 size={12} color={T.purple} className="spin"/>
              <span style={{ fontSize:11, color:T.txt2 }}>Analysing structure…</span>
            </div>
          </div>
        )}
        <div ref={bottomRef}/>
      </div>

      {/* Quick prompts */}
      <div style={{ padding:"6px 12px", display:"flex", gap:6, overflowX:"auto" }} className="no-scroll">
        {[["Review Design",T.purple],["Explain Forces",T.blue],["Reduce Carbon",T.green]].map(([l,c])=>(
          <button key={l} onClick={()=>send(`${l === "Review Design" ? "Please review my current design and give specific feedback." : l === "Explain Forces" ? "Why are some members red and others blue?" : "How can I reduce the carbon footprint of this design?"}`)}
            style={{ whiteSpace:"nowrap", background:`${c}12`, border:`1px solid ${c}30`, color:c, borderRadius:20, padding:"4px 12px", fontSize:11, fontWeight:600, cursor:"pointer", flexShrink:0 }}>
            {l}
          </button>
        ))}
      </div>

      {/* Input */}
      <div style={{ padding:"10px 12px", borderTop:`1px solid ${T.bdr}`, background:T.bg3, flexShrink:0 }}>
        <form onSubmit={e=>{e.preventDefault();send();}} style={{ display:"flex", gap:6, alignItems:"center" }}>
          <input value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask about your structure…"
            style={{ flex:1, background:T.bg4, border:`1px solid ${T.bdr}`, borderRadius:8, padding:"7px 12px", fontSize:12, color:T.txt0, outline:"none" }}
          />
          <button type="submit" disabled={!input.trim()||loading} style={{
            width:32, height:32, borderRadius:7, border:"none",
            background: input.trim()&&!loading ? `linear-gradient(135deg,${T.purple},${T.blue})` : T.bg4,
            color: input.trim()&&!loading ? "#fff" : T.txt2,
            display:"flex", alignItems:"center", justifyContent:"center", cursor:input.trim()&&!loading?"pointer":"not-allowed", flexShrink:0,
          }}><Send size={13}/></button>
        </form>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   STATUS BAR
───────────────────────────────────────────────────────── */
function StatusBar() {
  return (
    <div style={{ background:T.bg0, borderTop:`1px solid ${T.bdr}`, padding:"4px 20px", display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0, fontSize:10, color:T.txt2 }}>
      <span>© 2026 Faculty of Civil Engineering, UiTM · StructaLab</span>
      <div style={{ display:"flex", alignItems:"center", gap:12 }}>
        <span style={{ display:"flex", alignItems:"center", gap:3 }}><span style={{ width:4, height:4, borderRadius:"50%", background:T.green, display:"inline-block" }}/>FEM Solver Active</span>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   SHARED SMALL COMPONENTS
───────────────────────────────────────────────────────── */
function PanelHead({ title, icon, children }) {
  return (
    <div style={{ padding:"12px 14px", borderBottom:`1px solid ${T.bdr}`, display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
      <div style={{ display:"flex", alignItems:"center", gap:7, fontSize:13, fontWeight:600, color:T.txt0, fontFamily:"'Syne',sans-serif" }}>{icon}{title}</div>
      {children}
    </div>
  );
}

function Section({ label, children }) {
  return (
    <div>
      <div style={{ fontSize:9, fontWeight:700, color:T.txt2, textTransform:"uppercase", letterSpacing:1, marginBottom:7 }}>{label}</div>
      {children}
    </div>
  );
}

function Divider() {
  return <div style={{ height:1, background:T.bdr, margin:"2px 0" }}/>;
}

function MatCard({ mat, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      padding:"8px", borderRadius:8, border:`1px solid ${active?T.blue:T.bdr}`,
      background: active ? `${T.blue}12` : T.bg3,
      textAlign:"left", cursor:"pointer", transition:"all 0.15s",
    }}>
      <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:3 }}>
        <div style={{ width:7, height:7, borderRadius:"50%", background:mat.dot, flexShrink:0 }}/>
        <div style={{ fontSize:11, fontWeight:700, color:active?T.blue:T.txt0, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{mat.name}</div>
      </div>
      <div style={{ fontSize:10, color:T.txt2 }}>{mat.yield} MPa yield</div>
    </button>
  );
}

function CladCard({ clad, active, onClick }) {
  const ic = clad.id==="solar" ? <Sun size={11}/> : clad.id==="glass" ? <Grid3x3 size={11}/> : <Layers size={11}/>;
  return (
    <button onClick={onClick} style={{
      padding:"8px", borderRadius:8, border:`1px solid ${active?T.green:T.bdr}`,
      background: active ? `${T.green}12` : T.bg3,
      textAlign:"left", cursor:"pointer", transition:"all 0.15s",
      display:"flex", flexDirection:"column", gap:3,
    }}>
      <div style={{ display:"flex", alignItems:"center", gap:5, color:active?T.green:T.txt1 }}>{ic}<span style={{ fontSize:11, fontWeight:700 }}>{clad.name}</span></div>
      <div style={{ fontSize:10, color:T.txt2 }}>{clad.weightSqM} kg/m²</div>
    </button>
  );
}

function ToggleRow({ label, on, set, icon }) {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"5px 0" }}>
      <div style={{ display:"flex", alignItems:"center", gap:6, fontSize:12, color:T.txt1 }}>{icon}{label}</div>
      <button onClick={()=>set(!on)} style={{
        width:36, height:20, borderRadius:10, border:"none", cursor:"pointer",
        background: on ? T.blue : T.bg4, position:"relative", transition:"background 0.2s", flexShrink:0,
      }}>
        <div style={{ width:14, height:14, borderRadius:"50%", background:"#fff", position:"absolute", top:3, left: on ? 19 : 3, transition:"left 0.2s" }}/>
      </button>
    </div>
  );
}

function MiniStat({ label, value, sub, icon, color }) {
  return (
    <div style={{ background:T.bg3, border:`1px solid ${color}25`, borderRadius:8, padding:"10px 12px" }}>
      <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:3 }}>
        {icon}<span style={{ fontSize:10, color:T.txt2, textTransform:"uppercase", letterSpacing:0.7, fontWeight:600 }}>{label}</span>
      </div>
      <div style={{ fontSize:16, fontWeight:700, fontFamily:"'JetBrains Mono',monospace", color:T.txt0 }}>{value}</div>
      <div style={{ fontSize:10, color:T.txt2, marginTop:2 }}>{sub}</div>
    </div>
  );
}

function ForcePill({ m }) {
  const col = m.type==="tension" ? T.blue : T.red;
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:T.bg3, borderRadius:7, padding:"6px 8px", border:`1px solid ${T.bdr}`, marginBottom:5 }}>
      <span style={{ fontSize:11, color:T.txt1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", paddingRight:6 }}>{memberLabel(m.id)}</span>
      <div style={{ display:"flex", alignItems:"center", gap:5, flexShrink:0 }}>
        <span style={{ fontSize:9, fontWeight:700, color:col, textTransform:"uppercase" }}>{m.type[0]}</span>
        <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11, padding:"2px 6px", borderRadius:4, background:`${col}18`, color:col }}>
          {m.absF.toFixed(1)} kN
        </span>
      </div>
    </div>
  );
}

function Info({ size, style: st }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={st}>
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  );
}
