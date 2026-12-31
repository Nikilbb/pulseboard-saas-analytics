// PulseBoard — Interactive Client-Side SaaS Revenue & Retention Dashboard (sample dataset)

const ACCOUNTS = [
  { company: "Northbeam Labs", owner: "Maya Patel", plan: "Enterprise", mrr: 6400, seats: 84, status: "Expansion", health: 96 },
  { company: "Kestrel Security", owner: "Liam Brooks", plan: "Enterprise", mrr: 5200, seats: 62, status: "Active", health: 91 },
  { company: "HarborStack", owner: "Elena Novak", plan: "Pro", mrr: 2100, seats: 35, status: "Expansion", health: 89 },
  { company: "RelayFlow AI", owner: "Noah Kim", plan: "Enterprise", mrr: 4800, seats: 54, status: "Active", health: 87 },
  { company: "Cinder Commerce", owner: "Sara Ortiz", plan: "Pro", mrr: 1850, seats: 28, status: "Active", health: 82 },
  { company: "Dockline Ops", owner: "Maya Patel", plan: "Starter", mrr: 650, seats: 9, status: "Trial", health: 74 },
  { company: "MetricPulse", owner: "Liam Brooks", plan: "Pro", mrr: 1650, seats: 22, status: "At-Risk", health: 44 },
  { company: "Helios Robotics", owner: "Elena Novak", plan: "Enterprise", mrr: 7100, seats: 92, status: "Expansion", health: 94 },
  { company: "VectorMail", owner: "Noah Kim", plan: "Starter", mrr: 490, seats: 6, status: "Active", health: 78 },
  { company: "Fieldgrid IoT", owner: "Sara Ortiz", plan: "Pro", mrr: 1950, seats: 31, status: "Active", health: 85 },
];

const SERIES_12M = [
  { label: "Jan", mrr: 21400, newAcc: 3 },
  { label: "Feb", mrr: 22850, newAcc: 4 },
  { label: "Mar", mrr: 23900, newAcc: 2 },
  { label: "Apr", mrr: 25100, newAcc: 5 },
  { label: "May", mrr: 26300, newAcc: 4 },
  { label: "Jun", mrr: 27450, newAcc: 3 },
  { label: "Jul", mrr: 28200, newAcc: 2 },
  { label: "Aug", mrr: 29100, newAcc: 4 },
  { label: "Sep", mrr: 30050, newAcc: 5 },
  { label: "Oct", mrr: 30900, newAcc: 3 },
  { label: "Nov", mrr: 31450, newAcc: 2 },
  { label: "Dec", mrr: 32190, newAcc: 4 },
];

const COHORTS = [
  { name: "Jul 2026", vals: [100, 102, 104, 108, 111, 114] },
  { name: "Aug 2026", vals: [100, 99, 101, 105, 107, null] },
  { name: "Sep 2026", vals: [100, 101, 103, 106, null, null] },
  { name: "Oct 2026", vals: [100, 98, 100, null, null, null] },
  { name: "Nov 2026", vals: [100, 102, null, null, null, null] },
  { name: "Dec 2026", vals: [100, null, null, null, null, null] },
];

const state = {
  range: "12m",
  plan: "all",
  sortKey: "mrr",
  sortDir: -1,
  search: "",
  points: [],
};

const fmtUsd = (n) => "$" + Math.round(n).toLocaleString("en-US");

function filteredAccounts() {
  const q = state.search.trim().toLowerCase();
  return ACCOUNTS.filter((a) => {
    const pOk = state.plan === "all" || a.plan === state.plan;
    const qOk = !q || `${a.company} ${a.owner} ${a.plan} ${a.status}`.toLowerCase().includes(q);
    return pOk && qOk;
  }).sort((a, b) => {
    const va = a[state.sortKey];
    const vb = b[state.sortKey];
    return typeof va === "number" ? (va - vb) * state.sortDir : String(va).localeCompare(String(vb)) * state.sortDir;
  });
}

function getSeries() {
  const factor = state.plan === "all" ? 1 : state.plan === "Enterprise" ? 0.68 : state.plan === "Pro" ? 0.24 : 0.08;
  const slice = state.range === "30d" ? SERIES_12M.slice(-4) : state.range === "90d" ? SERIES_12M.slice(-6) : SERIES_12M;
  return slice.map((d) => ({ ...d, mrr: Math.round(d.mrr * factor) }));
}

function renderKpis(rows) {
  const totalMrr = rows.reduce((s, r) => s + r.mrr, 0);
  const avgHealth = rows.length ? Math.round(rows.reduce((s, r) => s + r.health, 0) / rows.length) : 0;
  const atRisk = rows.filter((r) => r.status === "At-Risk").length;
  const kpis = [
    { label: "Active MRR", val: fmtUsd(totalMrr), delta: "+14.2% vs prior", up: true },
    { label: "Accounts", val: String(rows.length), delta: `${rows.filter((r) => r.status === "Expansion").length} expanding`, up: true },
    { label: "Net Retention", val: "112%", delta: "+3.1 pts", up: true },
    { label: "Health Score", val: `${avgHealth}/100`, delta: `${atRisk} at risk`, up: atRisk === 0 },
  ];
  document.getElementById("kpiGrid").innerHTML = kpis
    .map(
      (k) => `
      <div class="kpi">
        <div class="kpi-label">${k.label}</div>
        <div class="kpi-val">${k.val}</div>
        <span class="delta ${k.up ? "up" : "down"}">${k.delta}</span>
      </div>`
    )
    .join("");
}

function renderPlanBars() {
  const total = ACCOUNTS.reduce((s, a) => s + a.mrr, 0);
  const plans = ["Enterprise", "Pro", "Starter"];
  document.getElementById("planBars").innerHTML = plans
    .map((p) => {
      const mrr = ACCOUNTS.filter((a) => a.plan === p).reduce((s, a) => s + a.mrr, 0);
      const pct = Math.round((mrr / total) * 100);
      return `
        <div>
          <div class="bar-row-head"><strong>${p}</strong><span>${fmtUsd(mrr)} (${pct}%)</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>`;
    })
    .join("");
}

function renderTable(tbodyId, rows, includeOwner) {
  document.getElementById(tbodyId).innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td><strong>${r.company}</strong></td>
        ${includeOwner ? `<td>${r.owner}</td>` : ""}
        <td>${r.plan}</td>
        <td><strong>${fmtUsd(r.mrr)}</strong></td>
        <td>${r.seats}</td>
        <td><span class="status ${r.status}">${r.status}</span></td>
        <td><span class="health-bar"><span class="health-track"><span class="health-fill" style="width:${r.health}%"></span></span>${r.health}</span></td>
      </tr>`
    )
    .join("");
}

function drawChart() {
  const canvas = document.getElementById("mrrChart");
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight || 250;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);

  const series = getSeries();
  document.getElementById("chartBadge").textContent = `${state.range.toUpperCase()} · ${state.plan === "all" ? "ALL PLANS" : state.plan.toUpperCase()}`;

  const styles = getComputedStyle(document.documentElement);
  const accent = styles.getPropertyValue("--accent").trim();
  const muted = styles.getPropertyValue("--subtle").trim();
  const border = styles.getPropertyValue("--border").trim();

  const pad = { l: 58, r: 18, t: 16, b: 30 };
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const max = Math.max(...series.map((d) => d.mrr)) * 1.12;
  const min = Math.min(...series.map((d) => d.mrr)) * 0.82;

  ctx.clearRect(0, 0, w, h);
  ctx.font = "11px 'JetBrains Mono', monospace";
  ctx.strokeStyle = border;
  ctx.fillStyle = muted;

  for (let i = 0; i <= 4; i++) {
    const y = pad.t + (ih / 4) * i;
    const val = max - ((max - min) / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(w - pad.r, y);
    ctx.stroke();
    ctx.fillText(`$${Math.round(val / 1000)}k`, 8, y + 4);
  }

  state.points = series.map((d, i) => ({
    ...d,
    x: pad.l + (iw / Math.max(1, series.length - 1)) * i,
    y: pad.t + ih - ((d.mrr - min) / Math.max(1, max - min)) * ih,
  }));

  const grad = ctx.createLinearGradient(0, pad.t, 0, h - pad.b);
  grad.addColorStop(0, accent + "40");
  grad.addColorStop(1, accent + "00");

  ctx.beginPath();
  state.points.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.lineTo(state.points[state.points.length - 1].x, h - pad.b);
  ctx.lineTo(state.points[0].x, h - pad.b);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  state.points.forEach((pt, i) => (i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  state.points.forEach((pt) => {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = muted;
    ctx.fillText(pt.label, pt.x - 10, h - 10);
  });
}

function renderCohorts() {
  const head = `<thead><tr><th>Cohort</th><th>M0</th><th>M1</th><th>M2</th><th>M3</th><th>M4</th><th>M5</th></tr></thead>`;
  const body = COHORTS.map((c) => {
    const cells = c.vals
      .map((v) => {
        if (v === null) return `<td style="color:var(--subtle)">—</td>`;
        const alpha = Math.min(0.45, Math.max(0.08, (v - 94) * 0.025));
        return `<td style="background:rgba(37,99,235,${alpha.toFixed(2)});font-weight:600">${v}%</td>`;
      })
      .join("");
    return `<tr><td>${c.name}</td>${cells}</tr>`;
  }).join("");
  document.getElementById("cohortTable").innerHTML = head + `<tbody>${body}</tbody>`;
}

function renderAll() {
  const rows = filteredAccounts();
  renderKpis(rows);
  renderPlanBars();
  renderTable("overviewRows", rows.slice(0, 6), false);
  renderTable("customerRows", rows, true);
  document.getElementById("customerCount").textContent = `Showing ${rows.length} of ${ACCOUNTS.length} accounts`;
  drawChart();
}

function exportCsv() {
  const rows = filteredAccounts();
  const header = "Account,Owner,Plan,MRR,Seats,Status,Health";
  const lines = rows.map((r) => [r.company, r.owner, r.plan, r.mrr, r.seats, r.status, r.health].join(","));
  const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "pulseboard-accounts.csv";
  a.click();
}

function init() {
  renderCohorts();
  renderAll();

  document.getElementById("sideNav").addEventListener("click", (e) => {
    const btn = e.target.closest(".side-item");
    if (!btn) return;
    document.querySelectorAll(".side-item").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${btn.dataset.view}`));
    const titles = { overview: "Revenue Overview", customers: "Subscription Accounts", cohorts: "Retention Cohorts" };
    document.getElementById("pageTitle").textContent = titles[btn.dataset.view];
    if (btn.dataset.view === "overview") drawChart();
  });

  document.getElementById("rangeSeg").addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    state.range = btn.dataset.range;
    document.querySelectorAll("#rangeSeg button").forEach((b) => b.classList.toggle("active", b === btn));
    drawChart();
  });

  document.getElementById("planFilter").addEventListener("change", (e) => { state.plan = e.target.value; renderAll(); });
  document.getElementById("quickSearch").addEventListener("input", (e) => { state.search = e.target.value; renderAll(); });
  document.getElementById("custSearch").addEventListener("input", (e) => { state.search = e.target.value; renderAll(); });
  document.getElementById("exportCsv").addEventListener("click", exportCsv);

  document.querySelectorAll("th[data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const k = th.dataset.sort;
      state.sortDir = state.sortKey === k ? -state.sortDir : -1;
      state.sortKey = k;
      renderAll();
    });
  });

  const canvas = document.getElementById("mrrChart");
  const tip = document.getElementById("chartTip");
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const hit = state.points.reduce((best, p) => (Math.abs(p.x - mx) < Math.abs(best.x - mx) ? p : best), state.points[0]);
    if (!hit) return;
    tip.hidden = false;
    tip.style.left = `${hit.x}px`;
    tip.style.top = `${hit.y}px`;
    tip.textContent = `${hit.label}: ${fmtUsd(hit.mrr)} · +${hit.newAcc} new`;
  });
  canvas.addEventListener("mouseleave", () => { tip.hidden = true; });
  window.addEventListener("resize", drawChart);

  const themeBtn = document.getElementById("themeBtn");
  themeBtn.addEventListener("click", () => {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    if (dark) { document.documentElement.removeAttribute("data-theme"); themeBtn.textContent = "Dark"; }
    else { document.documentElement.setAttribute("data-theme", "dark"); themeBtn.textContent = "Light"; }
    drawChart();
  });
}

document.addEventListener("DOMContentLoaded", init);
