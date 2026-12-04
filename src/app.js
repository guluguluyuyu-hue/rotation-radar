/* Rotation Radar — CoinGecko API (public, no key) with optional Analyst key.
   If a key is provided via src/config.js (git-ignored, see config.example.js),
   it is sent as a header. Never commit a real key — leaked keys disqualify an entry. */
const CG = "https://api.coingecko.com/api/v3";
const GT = "https://api.geckoterminal.com/api/v2";
const API_KEY = window.ROTATION_RADAR_CG_KEY || "";

function cgHeaders() {
  if (!API_KEY) return {};
  return API_KEY.startsWith("CG-")
    ? { "x-cg-demo-api-key": API_KEY }
    : { "x-cg-pro-api-key": API_KEY };
}
async function getJSON(url, headers = {}) {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(url + " -> " + r.status);
  return r.json();
}
const fmtUSD = (n, dp = 0) => n == null ? "—" : "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: dp, minimumFractionDigits: dp });
const fmtBig = (n) => {
  if (n == null) return "—";
  if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
  return fmtUSD(n, 2);
};
const fmtPct = (n) => n == null ? "—" : (n >= 0 ? "+" : "") + Number(n).toFixed(2) + "%";
const cls = (n) => n >= 0 ? "up" : "down";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const state = { live: true, categories: [], markets: [], pools: [] };

const NARRATIVE_KEYS = ["solana", "artificial intelligence", "depin", "real world", "meme", "decentralized finance", "payment", "liquid staking", "gaming", "non-fungible", "oracle", "perpetual", "launchpad", "stablecoin"];

function renderKPIs() {
  const mcap = state.markets.reduce((a, c) => a + (c.market_cap || 0), 0);
  const vol = state.markets.reduce((a, c) => a + (c.total_volume || 0), 0);
  document.getElementById("kpiMcap").textContent = fmtBig(mcap);
  document.getElementById("kpiMcapSub").textContent = "tracked top " + state.markets.length + " ecosystem tokens";
  document.getElementById("kpiVol").textContent = fmtBig(vol);
  document.getElementById("kpiVolSub").textContent = "across the same tracked set";
  const leader = [...state.categories].sort((a, b) => (b.market_cap_change_24h || 0) - (a.market_cap_change_24h || 0))[0];
  if (leader) {
    document.getElementById("kpiLeader").textContent = leader.name;
    document.getElementById("kpiLeaderSub").textContent = fmtPct(leader.market_cap_change_24h) + " market cap in 24h";
  }
  const pool = [...state.pools].sort((a, b) => txns(b) - txns(a))[0];
  if (pool) {
    document.getElementById("kpiPool").textContent = pool.attributes.name;
    document.getElementById("kpiPoolSub").textContent = txns(pool).toLocaleString() + " transactions in 24h";
  }
}
const txns = (p) => { const t = p.attributes.transactions?.h24; return t ? (t.buys || 0) + (t.sells || 0) : 0; };

function renderRotation() {
  const rows = state.categories.map(c => {
    const turnover = c.volume_24h && c.market_cap ? c.volume_24h / c.market_cap : 0;
    const score = (c.market_cap_change_24h || 0) * 0.7 + Math.min(turnover * 100, 10) * 0.3;
    return { ...c, turnover, score };
  }).sort((a, b) => b.score - a.score).slice(0, 10);
  const max = Math.max(...rows.map(r => Math.abs(r.score)), 1);
  document.querySelector("#rotationTable tbody").innerHTML = rows.map((c, i) => `
    <tr><td>${i + 1}</td><td><strong>${esc(c.name)}</strong></td>
    <td class="num">${fmtBig(c.market_cap)}</td>
    <td class="num"><span class="pill ${cls(c.market_cap_change_24h)}">${fmtPct(c.market_cap_change_24h)}</span></td>
    <td class="num">${fmtBig(c.volume_24h)}</td>
    <td class="num">${(c.turnover * 100).toFixed(1)}%</td>
    <td><div class="bar"><i style="width:${Math.max(6, Math.abs(c.score) / max * 100)}%"></i></div></td></tr>`).join("");
  state.rotation = rows;
}

function coinRow(c, why) {
  return `<li><div><span class="name">${esc(c.name)}</span> <span class="sym">${esc(c.symbol)}</span><span class="why">${esc(why)}</span></div>
  <div style="text-align:right"><div>${fmtUSD(c.current_price, c.current_price < 1 ? 6 : 2)}</div><span class="pill ${cls(c.price_change_percentage_24h)}">${fmtPct(c.price_change_percentage_24h)} 24h</span></div></li>`;
}
function renderMarkets() {
  const liquid = state.markets.filter(c => (c.total_volume || 0) >= 100000 && c.price_change_percentage_24h != null);
  const gainers = [...liquid].sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h).slice(0, 5);
  const losers = [...liquid].sort((a, b) => a.price_change_percentage_24h - b.price_change_percentage_24h).slice(0, 5);
  document.getElementById("gainersList").innerHTML = gainers.map(c => coinRow(c, "Vol " + fmtBig(c.total_volume))).join("") || '<li class="muted">No data</li>';
  document.getElementById("losersList").innerHTML = losers.map(c => coinRow(c, "Vol " + fmtBig(c.total_volume))).join("") || '<li class="muted">No data</li>';
  const radar = state.markets
    .map((c, idx) => ({ ...c, idx, turnover: c.market_cap ? (c.total_volume || 0) / c.market_cap : 0 }))
    .filter(c => c.idx >= 25 && c.turnover > 0.3 && (c.total_volume || 0) > 250000)
    .sort((a, b) => b.turnover - a.turnover).slice(0, 6);
  document.getElementById("radarList").innerHTML = radar.map(c => coinRow(c, `Turnover ${(c.turnover * 100).toFixed(0)}% of market cap in 24h · rank #${c.idx + 1} in ecosystem`)).join("") || '<li class="muted">No token is trading hot versus its size right now.</li>';
  state.gainers = gainers; state.losers = losers; state.radar = radar;
}

function renderPools() {
  document.querySelector("#poolTable tbody").innerHTML = state.pools.slice(0, 10).map((p, i) => {
    const a = p.attributes, chg = a.price_change_percentage?.h24;
    return `<tr><td>${i + 1}</td><td><strong>${esc(a.name)}</strong></td>
    <td class="num">${fmtUSD(Number(a.base_token_price_usd), Number(a.base_token_price_usd) < 1 ? 6 : 2)}</td>
    <td class="num"><span class="pill ${cls(Number(chg))}">${fmtPct(Number(chg))}</span></td>
    <td class="num">${fmtBig(Number(a.volume_usd?.h24))}</td>
    <td class="num">${txns(p).toLocaleString()}</td>
    <td class="num">${fmtBig(Number(a.reserve_in_usd))}</td></tr>`;
  }).join("");
}

function renderNote() {
  const r = state.rotation?.[0], r2 = state.rotation?.[1];
  const g = state.gainers?.[0], hot = state.radar?.[0];
  const pool = [...state.pools].sort((a, b) => txns(b) - txns(a))[0];
  const lines = [
    "🧭 Solana Rotation Radar — today's briefing",
    "",
    r ? `• Narrative leading: ${r.name} (${fmtPct(r.market_cap_change_24h)} mcap, ${fmtBig(r.volume_24h)} vol in 24h)` : "",
    r2 ? `• Next in line: ${r2.name} (${fmtPct(r2.market_cap_change_24h)})` : "",
    g ? `• Long-tail mover: ${g.name} (${g.symbol.toUpperCase()}) ${fmtPct(g.price_change_percentage_24h)} on ${fmtBig(g.total_volume)} volume` : "",
    hot ? `• Under the radar: ${hot.name} (${hot.symbol.toUpperCase()}) traded ${(hot.turnover * 100).toFixed(0)}% of its market cap in 24h — liquidity before attention` : "",
    pool ? `• Onchain heat: ${pool.attributes.name} pool did ${txns(pool).toLocaleString()} txns in 24h` : "",
    "",
    "Full live dashboard 👇 Data by @coingecko / CoinGecko API · Not financial advice",
  ].filter(Boolean);
  document.getElementById("insightNote").textContent = lines.join("\n");
}

function setMode(live) {
  const b = document.getElementById("dataMode");
  b.textContent = live ? "● Live data" : "● Snapshot fallback (API rate-limited)";
  b.className = "badge " + (live ? "badge-live" : "badge-snapshot");
  document.getElementById("updatedAt").textContent = "Updated " + new Date().toLocaleString();
}

async function load() {
  state.live = true;
  const jobs = await Promise.allSettled([
    getJSON(`${CG}/coins/categories`, cgHeaders()),
    getJSON(`${CG}/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=100&page=1&sparkline=false&price_change_percentage=24h,7d`, cgHeaders()),
    getJSON(`${GT}/networks/solana/trending_pools`),
  ]);
  let fb = null;
  const needFallback = jobs.some(j => j.status === "rejected");
  if (needFallback) {
    state.live = false;
    try { fb = await getJSON("data/fallback.json"); } catch { fb = { categories: [], markets: [], pools: [] }; }
  }
  const cats = jobs[0].status === "fulfilled" ? jobs[0].value : fb.categories;
  state.categories = cats.filter(c => NARRATIVE_KEYS.some(k => (c.name || "").toLowerCase().includes(k))).slice(0, 40);
  if (!state.categories.length) state.categories = cats.slice(0, 10);
  state.markets = jobs[1].status === "fulfilled" ? jobs[1].value : fb.markets;
  state.pools = jobs[2].status === "fulfilled" ? (jobs[2].value.data || []) : fb.pools;
  renderKPIs(); renderRotation(); renderMarkets(); renderPools(); renderNote(); setMode(state.live && !needFallback);
}

document.getElementById("refreshBtn").addEventListener("click", load);
document.getElementById("copyNote").addEventListener("click", async () => {
  const el = document.getElementById("copyState");
  try { await navigator.clipboard.writeText(document.getElementById("insightNote").textContent); el.textContent = "Copied — ready to paste into X."; }
  catch { el.textContent = "Copy failed in this browser — select the note text manually."; }
});
load();
