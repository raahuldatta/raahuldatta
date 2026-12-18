// Builds the "Ledger of Mischief" cards from the GitHub GraphQL API.
// Usage: GITHUB_TOKEN=... LOGIN=raahuldatta OUT=dist node .github/scripts/ledger.mjs
// For a local preview without the API: MOCK=path/to/data.json
import fs from "node:fs";
const LOGIN = process.env.LOGIN || "raahuldatta";
const OUT = process.env.OUT || "dist";

const QUERY = `query($login:String!){ user(login:$login){
  followers{totalCount}
  pullRequests{totalCount}
  issues{totalCount}
  repositories(ownerAffiliations:OWNER,isFork:false,first:100){
    totalCount
    nodes{ stargazerCount languages(first:10,orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name color } } } }
  }
  contributionsCollection{
    totalCommitContributions restrictedContributionsCount
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
  }
}}`;

async function load() {
  if (process.env.MOCK) return JSON.parse(fs.readFileSync(process.env.MOCK, "utf8"));
  const r = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json", "User-Agent": "ledger-cards" },
    body: JSON.stringify({ query: QUERY, variables: { login: LOGIN } }),
  });
  const j = await r.json();
  if (!r.ok || j.errors || !j.data?.user) throw new Error("GraphQL failed: " + JSON.stringify(j.errors || j).slice(0, 500));
  return j.data.user;
}

const C = { bg: "#0a0f0a", border: "#1f6b3a", gold: "#d4af37", goldL: "#e8d27a", green: "#3fa564", text: "#d8e6d0", muted: "#8fa08a", dim: "#1a2a1c" };
const SERIF = `font-family="Georgia,'Times New Roman',serif"`;
const SANS = `font-family="'Segoe UI',Ubuntu,'Helvetica Neue',Arial,sans-serif"`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : n.toLocaleString("en-US"));
const fmtDate = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function frame(w, h, title, body, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<style>.in{opacity:0;animation:in .6s ease-out forwards}@keyframes in{to{opacity:1}}
.glow{animation:gl 3s ease-in-out infinite}@keyframes gl{50%{opacity:.55}}</style>
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="10" fill="${C.bg}" stroke="${C.border}" stroke-width="2"/>
<rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="7" fill="none" stroke="${C.dim}" stroke-width="1" stroke-dasharray="3 3"/>
<text x="24" y="38" ${SERIF} font-size="19" font-weight="700" fill="${C.gold}" letter-spacing="1.5">${esc(title)}</text>
${body}
</svg>`;
}

// simple line icons (24x24 grid)
const ICON = {
  star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z",
  commit: "M3 12h5m8 0h5M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8",
  pr: "M6 4v16M18 10v10M6 4a2 2 0 1 0 0 .1M18 20a2 2 0 1 0 0 .1M18 10c0-4-3-5-7-5h-2l2-2m-2 2l2 2",
  issue: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8v5M12 16v.5",
  repo: "M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11",
  people: "M9 11a3 3 0 1 0 0-6a3 3 0 1 0 0 6M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5.5a3 3 0 0 1 0 5.5M18 14c2 .8 3 2.8 3 6",
};
const icon = (k, x, y, col) => `<g transform="translate(${x},${y}) scale(.75)"><path d="${ICON[k]}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`;

function statsCard(u) {
  const stars = u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0);
  const cc = u.contributionsCollection;
  const rows = [
    ["star", "Stars earned", stars],
    ["commit", "Commits (past year)", cc.totalCommitContributions + cc.restrictedContributionsCount],
    ["pr", "Pull requests", u.pullRequests.totalCount],
    ["issue", "Issues opened", u.issues.totalCount],
    ["repo", "Public repositories", u.repositories.totalCount],
    ["people", "Followers", u.followers.totalCount],
  ];
  const body = rows.map(([k, label, v], i) => {
    const y = 72 + i * 21;
    return `<g class="in" style="animation-delay:${i * 0.12}s">${icon(k, 26, y - 13, C.green)}
<text x="52" y="${y}" ${SANS} font-size="13" fill="${C.text}">${label}</text>
<text x="300" y="${y}" ${SANS} font-size="13" font-weight="700" fill="${C.goldL}" text-anchor="end">${fmt(v)}</text></g>`;
  }).join("\n");
  // emblem: rune-ringed seal on the right
  const seal = `<g class="glow"><circle cx="390" cy="118" r="52" fill="none" stroke="${C.gold}" stroke-width="2"/>
<circle cx="390" cy="118" r="44" fill="none" stroke="${C.border}" stroke-width="1.5" stroke-dasharray="4 3"/></g>
<text x="390" y="114" ${SERIF} font-size="26" font-weight="700" fill="${C.gold}" text-anchor="middle">${fmt(cc.contributionCalendar.totalContributions)}</text>
<text x="390" y="133" ${SANS} font-size="9" fill="${C.muted}" text-anchor="middle" letter-spacing="1.5">DEEDS</text>
<text x="390" y="145" ${SANS} font-size="9" fill="${C.muted}" text-anchor="middle" letter-spacing="1.5">THIS YEAR</text>`;
  return frame(467, 205, "Schemes Executed", body + seal, "GitHub stats for " + LOGIN);
}

function streaks(u) {
  const days = u.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
  let longest = 0, lStart = null, lEnd = null, run = 0, rStart = null;
  for (const d of days) {
    if (d.contributionCount > 0) { if (run === 0) rStart = d.date; run++; if (run > longest) { longest = run; lStart = rStart; lEnd = d.date; } }
    else run = 0;
  }
  // current streak: count back from today; today with no contributions yet doesn't break it
  let i = days.length - 1, cur = 0, cEnd = null, cStart = null;
  if (i >= 0 && days[i].contributionCount === 0) i--;
  for (; i >= 0 && days[i].contributionCount > 0; i--) { cur++; cStart = days[i].date; cEnd ??= days[i].date; }
  return { cur, cStart, cEnd, longest, lStart, lEnd, total: u.contributionsCollection.contributionCalendar.totalContributions, first: days[0]?.date };
}

function streakCard(u) {
  const s = streaks(u);
  const col = (x, big, label, sub, color) => `
<text x="${x}" y="112" ${SERIF} font-size="30" font-weight="700" fill="${color}" text-anchor="middle">${big}</text>
<text x="${x}" y="152" ${SANS} font-size="12" fill="${C.text}" text-anchor="middle">${label}</text>
<text x="${x}" y="170" ${SANS} font-size="10" fill="${C.muted}" text-anchor="middle">${sub}</text>`;
  const range = (a, b) => (a ? `${fmtDate(a)} – ${fmtDate(b)}` : "No streak yet");
  const ring = `<g class="glow"><circle cx="233" cy="101" r="33" fill="none" stroke="${C.gold}" stroke-width="3.5"/></g>
<circle cx="233" cy="101" r="39" fill="none" stroke="${C.border}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
  const body = `<line x1="155" y1="66" x2="155" y2="165" stroke="${C.dim}" stroke-width="1.5"/><line x1="312" y1="66" x2="312" y2="165" stroke="${C.dim}" stroke-width="1.5"/>
${col(80, fmt(s.total), "Contributions", "past year", C.goldL)}
${ring}${col(233, s.cur, "Current streak", range(s.cStart, s.cEnd), C.gold)}
${col(388, s.longest, "Longest streak", range(s.lStart, s.lEnd), C.goldL)}`;
  return frame(467, 205, "Unbroken Oaths", body, "Contribution streaks for " + LOGIN);
}

function langCard(u) {
  const tot = {};
  for (const r of u.repositories.nodes) for (const e of r.languages.edges) {
    tot[e.node.name] ??= { size: 0, color: e.node.color || C.green };
    tot[e.node.name].size += e.size;
  }
  const list = Object.entries(tot).sort((a, b) => b[1].size - a[1].size).slice(0, 8);
  const sum = list.reduce((a, [, v]) => a + v.size, 0) || 1;
  let x = 24; const W = 419;
  const bar = list.map(([n, v]) => { const w = Math.max(2, (v.size / sum) * W); const s = `<rect x="${x.toFixed(1)}" y="56" width="${w.toFixed(1)}" height="10" fill="${v.color}"/>`; x += w; return s; }).join("");
  const items = list.map(([n, v], i) => {
    const cx = 24 + (i % 2) * 215, cy = 94 + Math.floor(i / 2) * 26;
    return `<g class="in" style="animation-delay:${i * 0.1}s"><circle cx="${cx + 6}" cy="${cy - 4}" r="6" fill="${v.color}"/>
<text x="${cx + 20}" y="${cy}" ${SANS} font-size="13" fill="${C.text}">${esc(n)}</text>
<text x="${cx + 195}" y="${cy}" ${SANS} font-size="12" fill="${C.muted}" text-anchor="end">${((v.size / sum) * 100).toFixed(1)}%</text></g>`;
  }).join("\n");
  const body = `<clipPath id="bc"><rect x="24" y="56" width="${W}" height="10" rx="5"/></clipPath><g clip-path="url(#bc)">${bar}</g>${items}`;
  return frame(467, 205, "Silver Tongues", body, "Top languages for " + LOGIN);
}

const RANKS = ["UNRANKED", "THRALL", "KARL", "JARL", "KING", "GOD"];
const RANK_COL = ["#4a554c", "#a8703a", "#b8c0c8", "#d4af37", "#3fa564", "#9b7be0"];
function crownsCard(u) {
  const stars = u.repositories.nodes.reduce((a, r) => a + r.stargazerCount, 0);
  const cc = u.contributionsCollection;
  const s = streaks(u);
  const cats = [
    ["Commits", cc.totalCommitContributions + cc.restrictedContributionsCount, [1, 50, 200, 500, 1000]],
    ["Stars", stars, [1, 10, 50, 200, 1000]],
    ["Repositories", u.repositories.totalCount, [1, 5, 10, 25, 50]],
    ["Pull requests", u.pullRequests.totalCount, [1, 5, 20, 50, 100]],
    ["Followers", u.followers.totalCount, [1, 5, 20, 50, 100]],
    ["Longest streak", s.longest, [1, 7, 30, 100, 365]],
  ];
  const W = 960, H = 190, cw = (W - 48) / 6;
  const items = cats.map(([name, v, th], i) => {
    const r = th.filter((t) => v >= t).length, col = RANK_COL[r], cx = 24 + cw * i + cw / 2;
    const crown = `M${cx - 30} 92 L${cx - 34} 56 L${cx - 16} 72 L${cx} 46 L${cx + 16} 72 L${cx + 34} 56 L${cx + 30} 92 Z`;
    return `<g class="in" style="animation-delay:${i * 0.15}s">
<rect x="${24 + cw * i + 6}" y="30" width="${cw - 12}" height="${H - 50}" rx="8" fill="#0e160f" stroke="${r ? col : C.dim}" stroke-width="1.5"/>
<path d="${crown}" fill="${r ? col : "none"}" fill-opacity="${r ? 0.9 : 0}" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>
<rect x="${cx - 30}" y="92" width="60" height="7" rx="2" fill="${col}"/>
${[cx - 34, cx, cx + 34].map((x, k) => `<circle cx="${x}" cy="${[56, 46, 56][k]}" r="3.5" fill="${r ? C.bg : col}" stroke="${col}" stroke-width="1.5"/>`).join("")}
<text x="${cx}" y="122" ${SERIF} font-size="14" font-weight="700" fill="${col}" text-anchor="middle" letter-spacing="2">${RANKS[r]}</text>
<text x="${cx}" y="141" ${SANS} font-size="12" fill="${C.text}" text-anchor="middle">${name}</text>
<text x="${cx}" y="158" ${SANS} font-size="11" fill="${C.muted}" text-anchor="middle">${fmt(v)}</text></g>`;
  }).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Crowns earned by ${LOGIN}">
<style>.in{opacity:0;animation:in .6s ease-out forwards}@keyframes in{to{opacity:1}}</style>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="${C.bg}" stroke="${C.border}" stroke-width="2"/>
<text x="${W / 2}" y="22" ${SANS} font-size="10" fill="${C.muted}" text-anchor="middle" letter-spacing="2">RANKS: THRALL · KARL · JARL · KING · GOD</text>
${items}
</svg>`;
}

const u = await load();
fs.mkdirSync(OUT, { recursive: true });
const files = { "ledger-stats.svg": statsCard(u), "ledger-streak.svg": streakCard(u), "ledger-langs.svg": langCard(u), "ledger-crowns.svg": crownsCard(u) };
for (const [f, svg] of Object.entries(files)) fs.writeFileSync(`${OUT}/${f}`, svg);
console.log("Wrote", Object.keys(files).join(", "));
