import { config } from "./config.js";
import { createApiV1Client } from "./api-v1-client.js";
import { navigationSvg } from "./navigation-icons.js";
import { reportHeaderHTML, reportHeaderStyles, finishReportPrint } from "./report-header.js";
import { featureLabels, memberPermissions } from "./access.js";
import { checklistPage, loadChecklists, showChecklist, updateChecklistRecords, checklistOpenItems, checklistStatuses } from "./checklists.js";
import { installUppercaseInputs } from "./text-case.js";
import { consumptionSummary, dashboardPeriods, dashboardRange, dashboardVolumes } from "./fuel-utils.js";
import { makeFleetQr, fleetMeters, canUseElevator, meterLabels } from "./qr.js";
import { api, signIn, signOut, getAuthUserId, isConfigured } from "./backend.js";
const v1Auth = createApiV1Client({ url: config.url || "" }), paths = { grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z", fuel: "M4 3h10v18H4z M6 6h6v5H6z M14 8l4 3v6a2 2 0 0 0 4 0V8l-3-3 M2 21h14", tractor: "M4 16h9l3-7h4v7h-3 M3 7h8v9 M7 7V3 M5 3h5 M2 13h3 M9 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M19 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4", sync: "M20 8a8 8 0 0 0-14-4L3 7 M3 2v5h5 M4 16a8 8 0 0 0 14 4l3-3 M21 22v-5h-5", bell: "M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10 M10 21h4", plus: "M12 5v14 M5 12h14", download: "M12 3v12 M7 10l5 5 5-5 M5 17v4h14v-4", search: "M21 21l-6-6 M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0", check: "M5 12l4 4L19 6", clock: "M12 8v5l3 2 M22 12a10 10 0 1 0-20 0 10 10 0 0 0 20 0", settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 4 4 1 1 5-4 3-1 5H9l-1-4-4-1-1-5 4-3z", leaf: "M20 3C8 2 1 8 5 16s16 1 15-13 M5 20L16 9", arrow: "M5 12h14 M14 7l5 5-5 5", x: "M6 6l12 12 M18 6L6 18", users: "M16 21v-3a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v3 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M18 5a4 4 0 0 1 0 7 M18 15a4 4 0 0 1 4 4v2", file: "M6 3h9l4 4v14H6z M14 3v5h5 M9 12h7 M9 16h7", shield: "M12 2l9 4v7q-2 6-9 9-7-3-9-9V6z M7 12l3 3 6-6" }, icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[n] || paths.file}"/></svg>`, navigationIcon = (id) => `<span class="nav-icon-wrap">${navigationSvg(id)}</span>`, esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), num = (v, dec = 1) => Number(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: dec }), today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(/* @__PURE__ */ new Date()), date = (v) => v ? (/* @__PURE__ */ new Date(v + "T12:00:00")).toLocaleDateString("pt-BR") : "—", accessLabels = { ...featureLabels, occurrence: "OCORRÊNCIA" };
let checklistRecords = [], checklistLoading = null;
let serverOperations = [], fleetSearch = "", dashboardDays = 30;
const operationFilters = { transfer: { fleet: "", operator: "", from: "", to: "" }, occurrence: { fleet: "", operator: "", from: "", to: "" } }, viewTitles = { dashboard: "VISÃO GERAL", history: "ABASTECIMENTOS", operations: "TRANSFERÊNCIA", occurrences: "OCORRÊNCIAS", fleets: "FROTAS", settings: "CONFIGURAÇÕES", checklists: "CHECKLIST", pending: "PENDÊNCIAS" };
let db, session = null, serverRecords = [], queue = [], view = "dashboard", busy = !1, connected = !1, ready = !1, installPrompt = null, search = "", fleetFilter = "", statusFilter = "", periodFilter = "month", lastChecked = null, draft = {}, editId = null;
installUppercaseInputs();
const app = document.querySelector("#app"), modal = document.querySelector("#modal");
function toast(message) {
  const t = document.querySelector("#toast");
  t.textContent = message, t.style.display = "block", clearTimeout(toast.timer), toast.timer = setTimeout(() => t.style.display = "none", 6e3);
}
async function openDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("abencoada-diesel", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("queue", { keyPath: "id" }), r.result.createObjectStore("meta", { keyPath: "key" });
    }, r.onsuccess = () => resolve(r.result), r.onerror = () => reject(r.error);
  });
}
async function storeOp(store, mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode), r = fn(tx.objectStore(store));
    let value;
    r.onsuccess = () => value = r.result, tx.oncomplete = () => resolve(value), tx.onerror = () => reject(tx.error), tx.onabort = () => reject(tx.error);
  });
}
const meta = async (key) => (await storeOp("meta", "readonly", (s) => s.get(key)) || {}).value, putMeta = (key, value) => storeOp("meta", "readwrite", (s) => s.put({ key, value })), userKey = (x) => `${session.user.id}:${x}`;
async function loadLocal() {
  const savedDays = Number(await meta(userKey("dashboard-days")));
  dashboardPeriods.includes(savedDays) && (dashboardDays = savedDays), serverRecords = await meta(userKey("records")) || [], serverOperations = await meta(userKey("operations")) || [], checklistRecords = await meta(userKey("checklists")) || [], queue = (await storeOp("queue", "readonly", (s) => s.getAll())).filter((r) => r.userId === session.user.id || r.submissionKey).sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || "")), draft = await meta(userKey("draft")) || {}, lastChecked = await meta(userKey("seen")), lastChecked || (lastChecked = (/* @__PURE__ */ new Date()).toISOString(), await putMeta(userKey("seen"), lastChecked));
}
async function refreshSession() {
  const s = await api("session");
  session && s.user.id !== session.user.id ? (session = s, await loadLocal(), editId = null, view = admin() ? "dashboard" : "denied", shell()) : session = s, await putMeta("session", s), connected = !0;
}
function admin() {
  return session?.user.role === "admin";
}
function allRecords() {
  const map = new Map(serverRecords.map((r) => [r.id, { ...r, status: "synced" }]));
  for (const r of queue) map.set(r.id, { ...r, status: r.error ? "error" : "pending" });
  return [...map.values()].sort((a, b) => (b.received_at || b.createdAt || "").localeCompare(a.received_at || a.createdAt || ""));
}
function filtered() {
  return allRecords().filter((r) => (!fleetFilter || r.fleet === fleetFilter) && (!search || `${r.fleet} ${r.operator} ${r.date}`.toLowerCase().includes(search.toLowerCase())) && (!statusFilter || r.status === statusFilter) && (periodFilter === "all" || (periodFilter === "today" ? r.date === today() : r.date.slice(0, 7) === today().slice(0, 7))));
}
function unread() {
  return [...serverRecords, ...serverOperations, ...checklistRecords].filter((r) => r.received_at > lastChecked);
}
function readings(fleet, except) {
  const f = session.fleets.find((f2) => f2.id === fleet) || {}, max = { engine: Number(f.last_engine || 0), elevator: Number(f.last_elevator || 0), km: Number(f.last_km || 0) };
  for (const r of allRecords()) if (r.fleet === fleet && r.id !== except) for (const k of Object.keys(max)) max[k] = Math.max(max[k], Number(r[k] || 0));
  return max;
}
function fleetOptions(selected = "", all = !1) {
  return (all ? '<option value="">Todas as frotas</option>' : '<option value="">Selecione a máquina</option>') + session.fleets.filter((f) => f.active).map((f) => `<option value="${esc(f.id)}" ${f.id === selected ? "selected" : ""}>${esc(f.id)} · ${esc(f.name)}</option>`).join("");
}
function statusPill(r) {
  return `<span class="pill ${r.status === "synced" ? "" : r.status === "error" ? "error" : "pending"}">${icon(r.status === "synced" ? "check" : r.status === "error" ? "shield" : "clock").replace("<svg", '<svg width="10" height="10"')} ${r.status === "synced" ? "Sincronizado" : r.status === "error" ? "Conferir leitura" : "Pendente"}</span>`;
}
function connectionHTML() {
  return `<span class="status ${connected ? "" : "offline"}"><span class="dot"></span>${connected ? "Conectado" : "Sem conexão"}</span>`;
}
function navItem(id, title) {
  return `<button data-view="${id}" class="${view === id ? "active" : ""}" ${view === id ? 'aria-current="page"' : ""}>${navigationIcon(id)}<span>${title}</span></button>`;
}
function shell() {
  if (!admin()) {
    app.innerHTML = '<section class="card boot-login"><h1>Acesso restrito ao gestor</h1><p>Use o aplicativo Android para registrar abastecimentos.</p></section>';
    return;
  }
  app.innerHTML = `<div class="layout"><aside class="sidebar"><div class="brand"><img src="./logo-abencoada.png" alt="Abençoada Agrícolas"></div><nav class="nav">${admin() ? navItem("dashboard", "Visão geral") : ""}${navItem("history", "Abastecimentos")}${navItem("operations", "Transferências")}${navItem("occurrences", "Ocorrências")}${admin() ? navItem("fleets", "Frotas") : ""}${navItem("checklists", "Checklist")}${admin() ? navItem("settings", "Configurações") : ""}</nav><div class="side-bottom"><div class="profile"><span class="avatar">${esc(session.user.name.slice(0, 2).toUpperCase())}</span><div><strong>${esc(session.user.name.slice(0, 23))}</strong><small>${admin() ? "" : "Operador de campo · "}<a href="#" data-signout>Sair</a></small></div></div></div></aside><div class="main"><header class="topbar"><h1 class="topbar-title">${viewTitles[view] || "CONTROLE DE COMBUSTÍVEL"}</h1><div class="top-actions"><span id="connection">${connectionHTML()}</span><button class="icon-btn" id="notifications" aria-label="Notificações">${icon("bell")}${unread().length ? `<span class="badge">${unread().length}</span>` : ""}</button></div></header><main class="content" id="content"></main></div></div>`, bindSignOut(), document.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => navigate(b.dataset.view)), document.querySelector("#notifications").onclick = showNotifications, renderContent();
}
async function navigate(v) {
  view = v, search = "", fleetFilter = "", statusFilter = "", shell();
}
function heading(title, subtitle, actions = "") {
  return viewTitles[view] ? actions ? `<div class="page-heading page-tools"><div class="heading-actions">${actions}</div></div>` : "" : `<div class="page-heading"><div><h1>${title}</h1></div><div class="heading-actions">${actions}</div></div>`;
}
const newButton = () => "";
function offlineBanner() {
  return queue.length ? `<div class="banner"><b>${queue.length} registro${queue.length > 1 ? "s" : ""} de versão anterior preservado${queue.length > 1 ? "s" : ""} neste navegador</b><button class="link-btn" id="sync-banner">Ver pendências →</button></div>` : "";
}
function renderContent() {
  const c = document.querySelector("#content");
  view === "dashboard" ? c.innerHTML = dashboard() : view === "history" ? c.innerHTML = historyHTML() : view === "fleets" ? c.innerHTML = fleetsHTML() : view === "operations" || view === "occurrences" ? (c.innerHTML = heading(view === "occurrences" ? "Ocorrências" : "Transferências", "", '<button class="btn" id="removed-records">Excluídos</button>') + '<section class="card" id="operations-list">Carregando…</section>', loadOperationsList()) : view === "checklists" ? (c.innerHTML = checklistPage(session.fleets), checklistLoading = loadChecklists({ api, fleets: session.fleets, dialog, toast, refreshSession, onRecords: cacheChecklists })) : view === "pending" ? c.innerHTML = pendingHTML() : c.innerHTML = settingsHTML(), bindContent();
  const period = document.querySelector("#dashboard-period");
  period && (period.onchange = async () => {
    dashboardDays = Number(period.value), renderContent(), await putMeta(userKey("dashboard-days"), dashboardDays).catch(() => {
    });
  });
  const removed = document.querySelector("#removed-records");
  removed && (removed.onclick = showRemovedRecords), view === "settings" && loadMembers();
}
function isTestRecord(r) {
  return r.is_test === !0 || session.fleets.some((f) => f.id === r.fleet && f.is_test);
}
function operationalRecords() {
  return allRecords();
}
function dashboardRecords() {
  const range = dashboardRange(today(), dashboardDays);
  return operationalRecords().filter((r) => r.date >= range.start && r.date <= range.end);
}
function dashboard() {
  const rs = dashboardRecords(), synced = rs.filter((r) => r.status === "synced"), total = synced.reduce((s, r) => s + r.liters, 0), active = new Set(synced.map((r) => r.fleet)).size, sums = session.fleets.map((f) => ({ ...f, total: synced.filter((r) => r.fleet === f.id).reduce((s, r) => s + r.liters, 0), count: synced.filter((r) => r.fleet === f.id).length })).sort((a, b) => b.total - a.total);
  return offlineBanner() + checklistAlertHTML() + `<div class="metrics">${metric("Combustível abastecido", `${num(total)} <small>L</small>`, "Últimos " + dashboardDays + " dias", "fuel")}${metric("Abastecimentos", synced.length, "", "file")}${metric("Frotas abastecidas", active, `${session.fleets.length} frotas cadastradas`, "tractor")}${metric("Aguardando envio", queue.length, queue.some((r) => r.error) ? "Há leituras para conferir" : "", "sync")}</div><div class="two-col"><section class="card"><div class="card-head"><div><h2>Volume de combustível</h2></div><span class="period">${dashboardDays} DIAS${dashboardDays > 7 ? " · A CADA 7 DIAS" : ""}</span></div>${chart()}</section><section class="card"><div class="card-head"><div><h2>Abastecimento por frota</h2></div><button class="link-btn" id="view-fleets">Ver todas →</button></div><div class="fleet-summary">${sums.length ? sums.slice(0, 4).map((f) => `<div class="fleet-row"><div class="machine-icon">${icon("tractor")}</div><div><b>Frota ${esc(f.id)}</b><small>${esc(f.name)}</small></div><span class="amount">${num(f.total)} <small>L</small></span></div>`).join("") : '<div class="empty">Cadastre sua primeira frota<br>para começar a operação.</div>'}</div></section></div>${averagesHTML()}<section class="card"><div class="card-head"><div><h2>Últimos abastecimentos</h2></div><button class="link-btn" id="view-history">Ver todos →</button></div>${table(rs.slice(0, 5))}<div class="table-footer"><span>${(/* @__PURE__ */ new Date()).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}</span></div></section><div class="dashboard-footer"><label class="dashboard-period">PERÍODO<select id="dashboard-period" aria-label="Período da visão geral">${dashboardPeriods.map((days) => `<option value="${days}" ${dashboardDays === days ? "selected" : ""}>ÚLTIMOS ${days} DIAS</option>`).join("")}</select></label><button class="btn" id="export">${icon("download")} Exportar</button></div>`;
}
function metric(title, value, foot, i) {
  return `<div class="metric"><div class="metric-label">${title}<span class="metric-icon">${icon(i)}</span></div><strong>${value}</strong>${foot ? `<div class="metric-foot">${foot}</div>` : ""}</div>`;
}
function chart() {
  const buckets = dashboardVolumes(serverRecords, today(), dashboardDays), label = (v) => v.slice(8, 10) + "/" + v.slice(5, 7), max = Math.max(100, ...buckets.map((b) => b.total));
  return `<div class="chart"><div class="chart-y"><span>${num(max, 0)} L</span><span>${num(max * 0.75, 0)}</span><span>${num(max * 0.5, 0)}</span><span>${num(max * 0.25, 0)}</span><span>0</span></div><div class="bars" style="min-width:${buckets.length * 30}px">${buckets.map((b) => `<div class="bar-wrap"><div class="bar" style="height:${b.total / max * 100}%" title="${label(b.start)}${b.start === b.end ? "" : " a " + label(b.end)}: ${num(b.total)} L"></div><span class="bar-label">${label(b.start)}</span></div>`).join("")}</div></div>`;
}
function table(rs, detail = !0) {
  return rs.length ? `<div class="table-wrap"><table><thead><tr><th>DATA</th><th>FROTA</th><th>OPERADOR</th><th>LITROS</th><th>SITUAÇÃO</th>${detail ? "<th></th>" : ""}</tr></thead><tbody>${rs.map((r) => `<tr><td>${date(r.date)}</td><td><strong>${esc(r.fleet)}</strong></td><td>${esc(r.operator)}</td><td><strong>${num(r.liters)} L</strong>${r.capacity_warning_confirmed ? '<br><span class="pill pending">Acima da capacidade</span>' : ""}</td><td>${statusPill(r)}</td>${detail ? `<td><button class="link-btn" data-detail="${r.id}">${r.status === "error" ? "Conferir" : "Detalhes"} →</button></td>` : ""}</tr>`).join("")}</tbody></table></div>` : `<div class="empty">${icon("fuel")}<br><strong>Nenhum abastecimento por aqui ainda.</strong></div>`;
}
function filtersHTML() {
  return `<div class="table-tools"><div class="search">${icon("search")}<input id="search" placeholder="Buscar frota ou trabalhador" aria-label="Buscar" value="${esc(search)}"></div><select class="filter" id="fleet-filter" aria-label="Filtrar por frota">${fleetOptions(fleetFilter, !0)}</select><select class="filter" id="period-filter" aria-label="Período"><option value="month" ${periodFilter === "month" ? "selected" : ""}>Este mês</option><option value="today" ${periodFilter === "today" ? "selected" : ""}>Hoje</option><option value="all" ${periodFilter === "all" ? "selected" : ""}>Todo o período</option></select><select class="filter" id="status-filter" aria-label="Situação"><option value="">Todas as situações</option><option value="synced" ${statusFilter === "synced" ? "selected" : ""}>Sincronizados</option><option value="pending" ${statusFilter === "pending" ? "selected" : ""}>Pendentes</option><option value="error" ${statusFilter === "error" ? "selected" : ""}>Conferir leitura</option></select></div>`;
}
function historyHTML() {
  return heading("Abastecimentos", "Histórico organizado por frota e trabalhador.", `<button class="btn" id="print">${icon("file")} Imprimir</button><button class="btn" id="export">${icon("download")} Exportar</button>${newButton()}<button class="btn" id="removed-records">Excluídos</button>`) + `<section class="card"><div class="card-head"><h2>Todos os registros</h2><span class="subtitle">${filtered().length} registros</span></div>${filtersHTML()}<div id="rows">${table(filtered())}</div></section>`;
}
function fleetsHTML() {
  return heading("Frotas", "Cadastros e configurações fornecidos pelo GMAIS.", '<button class="btn" id="print-fleet-qr">Imprimir QR Codes</button>') + `<section class="card fleet-search"><label for="fleet-search">Pesquisar frota ou modelo</label><input id="fleet-search" type="search" placeholder="Código, nome, modelo ou tipo" value="${esc(fleetSearch)}"></section><div id="fleet-list">${fleetCardsHTML()}</div>`;
}
function fleetCardsHTML() {
  const term = fleetSearch.trim().toLocaleLowerCase("pt-BR"), fleets = session.fleets.filter((f) => !term || [f.id, f.name, f.model, f.type].join(" ").toLocaleLowerCase("pt-BR").includes(term));
  return fleets.length ? `<div class="cards-grid">${fleets.map((f) => {
    const rs = serverRecords.filter((r) => r.fleet === f.id), m = readings(f.id);
    return `<article class="card fleet-card"><div class="fleet-card-title"><div class="machine-icon">${icon("tractor")}</div><span class="pill">${esc(f.type)}${f.active ? "" : " · Inativa"}</span></div><h3>${esc(f.name)}</h3><span class="code">FROTA ${esc(f.id)}</span>${f.model ? `<p>MODELO: ${esc(f.model)}</p>` : ""}<p>${f.tank_capacity ? "CAPACIDADE: " + num(f.tank_capacity, 2) + " L" : "CAPACIDADE NÃO CADASTRADA"}</p><p>Motor: ${num(m.engine)} h${canUseElevator(f) && fleetMeters(f).elevator ? ` · Elevador: ${num(m.elevator)} h` : ""}<br>KM: ${num(m.km)}</p><div class="fleet-stats"><span>${rs.length} abastecimentos</span><strong>${num(rs.reduce((s, r) => s + r.liters, 0))} L</strong></div><button class="btn" data-fleet-qr="${esc(f.id)}">Gerar QR Code</button><button class="link-btn" data-fleet="${esc(f.id)}">Ver abastecimentos →</button></article>`;
  }).join("")}</div>` : '<section class="card empty">Nenhuma frota encontrada.</section>';
}
function bindFleetActions() {
  document.querySelectorAll("[data-fleet-qr]").forEach((b) => b.onclick = () => fleetQrDialog(b.dataset.fleetQr)), document.querySelectorAll("[data-fleet]").forEach((b) => b.onclick = () => {
    view = "history", fleetFilter = b.dataset.fleet, periodFilter = "all", shell();
  });
}
function averagesHTML() {
  const summaries = consumptionSummary(serverRecords.filter((r) => r.date <= today()), dashboardRange(today(), dashboardDays).start).sort((a, b) => b.liters - a.liters), total = summaries.reduce((n, f) => n + f.liters, 0), count = summaries.reduce((n, f) => n + f.count, 0);
  return `<section class="card consumption-card"><div class="card-head"><h2>Médias · ${dashboardDays} dias</h2><span class="subtitle">${count ? num(total / count, 2) + " L / abastecimento" : "Sem registros"}</span></div>${summaries.length ? `<div class="table-wrap"><table><thead><tr><th>FROTA</th><th>MÉDIA L / ABAST.</th><th>KM / L ESTIMADO</th><th>L / H ESTIMADO</th></tr></thead><tbody>${summaries.map((f) => `<tr><td><strong>${esc(f.fleet)}</strong></td><td>${num(f.averageLiters, 2)}</td><td>${f.kmPerLiter === null ? "—" : num(f.kmPerLiter, 2)}</td><td>${f.litersPerHour === null ? "—" : num(f.litersPerHour, 2)}</td></tr>`).join("")}</tbody></table></div><div class="table-footer">Consumo estimado pelas leituras disponíveis.</div>` : '<p class="empty">Sem abastecimentos neste período.</p>'}</section>`;
}
function pendingHTML() {
  return heading("Sincronização", "Acompanhe o que já foi enviado e o que continua neste aparelho.", `<button class="btn primary" id="sync-now" ${busy ? "disabled" : ""}>${icon("sync")} ${busy ? "Sincronizando…" : "Sincronizar agora"}</button>`) + offlineBanner() + `<div class="metrics" style="grid-template-columns:repeat(3,1fr)">${metric("Pendentes", queue.filter((r) => !r.error).length, "Prontos para envio", "clock")}${metric("Conferir informações", queue.filter((r) => r.error).length, "Leituras bloqueadas pelo servidor", "shield")}${metric("Enviados", serverRecords.length, "Confirmados no servidor", "check")}</div><section class="card"><div class="card-head"><h2>Registros neste aparelho</h2></div>${queue.length ? table(queue.map((r) => ({ ...r, status: r.error ? "error" : "pending" }))) : '<div class="empty">' + icon("check") + "<br><strong>Tudo em dia.</strong><br>Não há abastecimentos aguardando envio.</div>"}</section>`;
}
function settingsHTML() {
  return heading("Configurações", "Gerencie a equipe e as regras da operação.") + `<div class="settings-grid"><section class="card"><div class="card-head"><h2>Regras</h2>${icon("shield").replace("<svg", '<svg width="19" height="19"')}</div><label class="setting-row"><input id="rule-match" type="checkbox" disabled ${session.rules.matchMeter ? "checked" : ""}><div><b>Conferir diferença do medidor</b><p>Litros = final − início. Tolerância: 0,02 L.</p></div></label><label class="setting-row"><input id="rule-future" type="checkbox" ${session.rules.futureDate ? "checked" : ""}><div><b>Permitir datas futuras</b></div></label><div class="form-footer"><button class="btn primary" id="save-rules">Salvar regras</button></div></section><section class="card"><div class="card-head"><div><h2>Equipe e acessos</h2></div></div><p class="subtitle" style="margin:16px 22px">Cadastros fornecidos pelo GMAIS. As permissões desta tela são específicas do aplicativo.</p><div id="members"><p class="empty">Carregando equipe…</p></div></section><section class="card help-card"><h3>Avisos de novos registros</h3><button class="btn" id="enable-notifications">${icon("bell")} Ativar aviso do navegador</button></section></div>`;
}
function bindContent() {
  const bind = (id, fn) => {
    const e = document.getElementById(id);
    e && (e.onclick = fn);
  };
  bind("sync-banner", () => navigate("pending")), bind("view-fleets", () => navigate("fleets")), bind("view-history", () => navigate("history")), bind("view-checklist-alerts", () => navigate("checklists")), bind("sync-now", () => sync()), bind("export", exportCSV), bind("print", printRecords), bind("print-fleet-qr", () => printFleetQrs(session.fleets.filter((f) => f.active))), document.querySelectorAll("[data-fleet-qr]").forEach((b) => b.onclick = () => fleetQrDialog(b.dataset.fleetQr)), bind("save-rules", saveRules), bind("install", install), bind("enable-notifications", async () => {
    if (!("Notification" in window)) return toast("Este navegador não oferece avisos. Use o sino no painel.");
    const permission = await Notification.requestPermission();
    toast(permission === "granted" ? "Avisos ativados enquanto o painel estiver aberto." : "Os avisos continuam disponíveis no sino.");
  }), bindDetails(), bindFleetActions();
  const fs = document.querySelector("#fleet-search");
  fs && (fs.oninput = () => {
    fleetSearch = fs.value, document.querySelector("#fleet-list").innerHTML = fleetCardsHTML(), bindFleetActions();
  }), document.querySelectorAll("[data-fleet]").forEach((b) => b.onclick = () => {
    view = "history", fleetFilter = b.dataset.fleet, periodFilter = "all", shell();
  });
  const s = document.querySelector("#search");
  s && (s.oninput = () => {
    search = s.value, renderRows();
  });
  for (const id of ["fleet-filter", "period-filter", "status-filter"]) {
    const e = document.getElementById(id);
    e && (e.onchange = () => {
      fleetFilter = document.getElementById("fleet-filter").value, periodFilter = document.getElementById("period-filter").value, statusFilter = document.getElementById("status-filter").value, renderRows();
    });
  }
}
function renderRows() {
  document.querySelector("#rows").innerHTML = table(filtered()), bindDetails();
}
function bindDetails() {
  document.querySelectorAll("[data-detail]").forEach((b) => b.onclick = () => details(b.dataset.detail));
}
async function fetchRecords() {
  if (admin()) {
    await refreshChecklists();
    const operations = await api("operations-admin"), previous = new Set(serverOperations.map((o) => o.id)), freshOperations = operations.operations.filter((o) => !previous.has(o.id) && o.received_at > lastChecked);
    if (serverOperations = operations.operations, await putMeta(userKey("operations"), serverOperations), freshOperations.length) {
      const occurrences = freshOperations.filter((o) => o.kind === "occurrence");
      if (toast(occurrences.length ? occurrences.length + " nova(s) ocorrência(s) recebida(s)." : freshOperations.length + " nova(s) transferência(s) recebida(s)."), "Notification" in window && Notification.permission === "granted" && document.hidden) {
        const operation = occurrences[0] || freshOperations[0], reg = await navigator.serviceWorker?.getRegistration();
        reg && await reg.showNotification(operation.kind === "occurrence" ? "NOVA OCORRÊNCIA" : "NOVA TRANSFERÊNCIA", { body: operation.operator + " · LOCAL " + operation.local_code, icon: "./icon-192.png", tag: "operation-" + operation.id });
      }
    }
  }
  const data = await api("records"), ids = new Set(serverRecords.map((r) => r.id)), fresh = data.records.filter((r) => !ids.has(r.id) && r.received_at > lastChecked);
  if (serverRecords = data.records, await putMeta(userKey("records"), serverRecords), fresh.length && (toast(`${fresh.length} novo${fresh.length > 1 ? "s" : ""} abastecimento${fresh.length > 1 ? "s" : ""} recebido${fresh.length > 1 ? "s" : ""}.`), "Notification" in window && Notification.permission === "granted" && document.hidden)) {
    const reg = await navigator.serviceWorker?.getRegistration();
    reg && await reg.showNotification("NOVO ABASTECIMENTO", { body: `Frota ${fresh[0].fleet} · ${num(fresh[0].liters)} L`, icon: "./icon-192.png", tag: "diesel-" + fresh[0].id });
  }
}
async function sync() {
  if (!(busy || !session)) {
    busy = !0, updateConnection();
    try {
      await refreshSession(), await fetchRecords(), connected = !0;
    } catch (error) {
      connected = !1, (error.status === 401 || error.status === 403) && toast("Entre novamente com sua conta para sincronizar. Os registros continuam neste aparelho.");
    } finally {
      if (busy = !1, updateConnection(), view !== "new")
        if (!admin()) shell();
        else if (view === "fleets" && document.activeElement?.id === "fleet-search")
          document.querySelector("#fleet-list").innerHTML = fleetCardsHTML(), bindFleetActions();
        else if (view === "operations" || view === "occurrences") {
          renderOperationRows();
          const notices = document.querySelector("#notifications");
          notices && (notices.innerHTML = icon("bell") + (unread().length ? `<span class="badge">${unread().length}</span>` : ""));
        } else if (view === "checklists") {
          updateChecklistRecords(checklistRecords);
          const notices = document.querySelector("#notifications");
          notices && (notices.innerHTML = icon("bell") + (unread().length ? `<span class="badge">${unread().length}</span>` : ""));
        } else shell();
    }
  }
}
function updateConnection() {
  const e = document.getElementById("connection");
  e && (e.innerHTML = connectionHTML());
  const b = document.getElementById("sync-now");
  b && (b.disabled = busy, b.innerHTML = icon("sync") + (busy ? " Sincronizando…" : " Sincronizar agora"));
}
function dialog(title, body) {
  modal.innerHTML = `<div class="dialog-head"><h2>${title}</h2><button class="icon-btn" id="close-modal" aria-label="Fechar">${icon("x")}</button></div><div class="dialog-body">${body}</div>`, modal.showModal(), document.querySelector("#close-modal").onclick = () => modal.close();
}
async function details(id) {
  let r = allRecords().find((r2) => r2.id === id);
  if (!r) return;
  if (r.status === "synced") try {
    r = { ...r, ...await api("records?id=" + encodeURIComponent(id)) };
  } catch {
    toast("Detalhes locais exibidos. A assinatura é confirmada no servidor.");
  }
  dialog("Abastecimento · Frota " + esc(r.fleet), `${r.error ? `<div class="notice">${esc(r.error)}</div>` : ""}<dl class="detail-grid">${[["Data e hora", new Date(r.created_at || r.createdAt).toLocaleString("pt-BR")], ["Frota", r.fleet], ...recordReadingDetails(r), ...r.local_code ? [["Local do Material", r.local_code], ["Material", r.material_code], ["Início da registradora", r.recorder_start == null ? "—" : num(r.recorder_start, 2)], ["Final da registradora", r.recorder_end == null ? "—" : num(r.recorder_end, 2)]] : [], ["Frente de Trabalho", r.work_front ?? r.workFront ?? "—"], ["Litros", num(r.liters) + " L"], ...r.tank_capacity_at_record ? [["Capacidade cadastrada", num(r.tank_capacity_at_record, 2) + " L"], ["Acima da capacidade", r.capacity_warning_confirmed ? "Sim" : "Não"]] : [], ...r.capture_mode === "quick" ? [] : [["Início reg.", num(r.start)], ["Final reg.", num(r.end)]], [r.apiV1 ? "Operador autenticado" : r.signature_source === "declared" || r.submissionKey ? "Nome informado" : "Assinatura da conta", r.signature || r.operator], ["Recebido no servidor", r.received_at ? new Date(r.received_at).toLocaleString("pt-BR") : "Aguardando confirmação"]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${r.notes ? `<p class="subtitle">Observações: ${esc(r.notes)}</p>` : ""}${admin() && r.status === "synced" ? '<button class="btn danger" id="remove-record">Excluir registro</button>' : ""}${r.status === "error" ? '<button class="btn primary" id="correct-record">Conferir e reenviar</button>' : ""}`);
  const remove = document.querySelector("#remove-record");
  remove && (remove.onclick = () => removeRecordDialog(r.id, "refuel", "FROTA " + r.fleet + " · " + num(r.liters) + " L"));
  const c = document.querySelector("#correct-record");
  c && (c.onclick = async () => {
    toast("Este registro pertence a uma versão anterior. Os dados continuam preservados neste navegador.");
  });
}
async function showNotifications() {
  const rs = unread();
  dialog("Notificações", rs.length ? rs.map((r) => `<button class="notice-entry" data-notice="${r.id}"><b>${r.kind === "checklist" ? "CHECKLIST · FROTA " + esc(r.fleet) + " · " + checklistStatuses[r.grade] : r.kind ? (r.kind === "transfer" ? "TRANSFERÊNCIA" : "OCORRÊNCIA") + " · LOCAL " + esc(r.local_code) : "Frota " + esc(r.fleet) + " · " + num(r.liters) + " L"}</b><small>${esc(r.operator)} · ${new Date(r.received_at).toLocaleString("pt-BR")}</small></button>`).join("") : '<p class="empty">Nenhum novo aviso.</p>'), lastChecked = (/* @__PURE__ */ new Date()).toISOString(), await putMeta(userKey("seen"), lastChecked), document.querySelectorAll("[data-notice]").forEach((b) => b.onclick = () => {
    modal.close();
    const checklist = checklistRecords.find((r) => r.id === b.dataset.notice);
    if (checklist) {
      navigate("checklists").then(() => checklistLoading).then(() => showChecklist(checklist.id));
      return;
    }
    const operation = serverOperations.find((o) => o.id === b.dataset.notice);
    operation ? navigate(operation.kind === "occurrence" ? "occurrences" : "operations").then(() => showOperationDetails(operation.id)) : details(b.dataset.notice);
  });
  const badge = document.querySelector("#notifications .badge");
  badge && badge.remove();
}
function accessOptions(member) {
  const permissions = memberPermissions(member);
  return Object.entries(accessLabels).map(([feature, label]) => `<label><input type="checkbox" name="permission-${feature}" ${permissions[feature] ? "checked" : ""}>${label}</label>`).join("");
}
function readAccessOptions(form) {
  return Object.fromEntries(Object.keys(accessLabels).map((feature) => [feature, form.elements["permission-" + feature].checked]));
}
function editMemberAccess(member) {
  member && (dialog("PERMISSÕES · " + esc(member.name), `<form id="member-access-form"><p>${esc(member.username)}</p><label>PERFIL<select name="role"><option value="operator" ${member.role === "operator" ? "selected" : ""}>OPERADOR</option><option value="admin" ${member.role === "admin" ? "selected" : ""}>ADMINISTRADOR</option></select></label><fieldset class="access-options"><legend>FUNÇÕES NO APLICATIVO</legend>${accessOptions(member)}</fieldset><p class="error-message" id="dialog-error" role="alert"></p><button class="btn primary" type="submit">SALVAR PERMISSÕES</button></form>`), document.querySelector("#member-access-form").onsubmit = async (e) => {
    e.preventDefault();
    const button = e.target.querySelector("button");
    button.disabled = !0, await adminSave({ action: "member-access", email: member.email, role: e.target.elements.role.value, permissions: readAccessOptions(e.target) }), button.disabled = !1;
  });
}
async function adminSave(data) {
  try {
    const result = await api("admin", { method: "POST", body: JSON.stringify(data) });
    await refreshSession(), modal.close(), shell(), toast("Cadastro salvo.");
  } catch (e) {
    document.querySelector("#dialog-error").textContent = e.message;
  }
}
async function loadMembers() {
  try {
    const { members } = await api("admin"), el = document.querySelector("#members");
    el && (el.innerHTML = members.map((m) => `<div class="fleet-row team-row" style="margin:0 22px"><span class="avatar">${esc(m.name.slice(0, 1))}</span><div><b>${esc(m.name)}</b><small>${esc(m.username)}</small></div><span class="pill" style="margin-left:auto">${m.role === "admin" ? "Administrador" : "Operador"}</span><span class="team-functions">${Object.entries(memberPermissions(m)).filter(([, enabled]) => enabled).map(([feature]) => accessLabels[feature]).join(" · ") || "SEM FUNÇÕES LIBERADAS"}</span><button class="link-btn" data-member-access="${esc(m.email)}">PERMISSÕES</button></div>`).join("") + ""), el && el.querySelectorAll("[data-member-access]").forEach((b) => b.onclick = () => editMemberAccess(members.find((m) => m.email === b.dataset.memberAccess)));
  } catch (e) {
    const el = document.querySelector("#members");
    el && (el.innerHTML = `<div class="empty">${esc(e.message)}</div>`);
  }
}
async function saveRules() {
  try {
    await api("admin", { method: "POST", body: JSON.stringify({ action: "rules", rules: { ...session.rules, matchMeter: document.querySelector("#rule-match").checked, futureDate: document.querySelector("#rule-future").checked } }) }), await refreshSession(), toast("Regras salvas. A conferência de KM e horímetros continua obrigatória.");
  } catch (e) {
    toast(e.message);
  }
}
function exportCSV() {
  const rs = view === "dashboard" ? dashboardRecords() : filtered(), cell = (v) => (v = String(v ?? "").toLocaleUpperCase("pt-BR"), /^[=+@\-]/.test(v) && (v = "'" + v), '"' + v.replace(/"/g, '""') + '"'), fields = ["date", "fleet", "previous_engine", "engine", "previous_elevator", "elevator", "previous_km", "km", "local_code", "material_code", "work_front", "recorder_start", "recorder_end", "start", "end", "liters", "operator", "status", "tank_capacity_at_record", "capacity_warning_confirmed", "is_test"], csv = "\uFEFF" + ["DATA;FROTA;MOTOR ANTERIOR;MOTOR ATUAL;ELEVADOR ANTERIOR;ELEVADOR ATUAL;KM ANTERIOR;KM ATUAL;LOCAL DO MATERIAL;MATERIAL;FRENTE DE TRABALHO;REGISTRADORA INICIAL;REGISTRADORA FINAL;INÍCIO REG.;FINAL REG.;LITROS;ASSINATURA;SITUAÇÃO;CAPACIDADE L;ACIMA DA CAPACIDADE;TESTE", ...rs.map((r) => fields.map((k) => {
    const value = k === "is_test" ? isTestRecord(r) ? "SIM" : "NÃO" : exportReading(r, k);
    return cell(typeof value == "number" ? String(value).replace(".", ",") : value);
  }).join(";"))].join(`\r
`), u = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })), a = document.createElement("a");
  a.href = u, a.download = `abastecimentos-${today()}.csv`, a.click(), setTimeout(() => URL.revokeObjectURL(u), 1e3), toast("Arquivo CSV exportado para abrir no Excel.");
}
async function printRecords() {
  const rs = filtered(), w = window.open("", "_blank");
  if (!w) return toast("Permita abrir a janela de impressão no navegador.");
  w.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Controle de combustível de frotas</title><style>@page{size:A4 landscape;margin:12mm}body{font:11px Arial;color:#111;text-transform:uppercase}h1{font-size:18px;text-align:center;margin:24px}p{font-size:10px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #555;padding:9px 6px}th{font-size:10px;background:#eee}small{color:#666}${reportHeaderStyles}</style></head><body><table><thead><tr><td class="report-heading-cell" colspan="11">${reportHeaderHTML("CONTROLE DE ABASTECIMENTO FROTAS")}<p>${rs.length} REGISTROS</p></td></tr><tr>${["DATA", "FROTA", "MOTOR (ANTERIOR / ATUAL)", "ELEVADOR (ANTERIOR / ATUAL)", "KM (ANTERIOR / ATUAL)", "FRENTE DE TRABALHO", "INÍCIO REG.", "FINAL REG.", "LITROS", "ASSINATURA", "SITUAÇÃO"].map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rs.map((r) => `<tr>${[date(r.date), r.fleet, printReading(r, "engine"), printReading(r, "elevator"), printReading(r, "km"), r.work_front ?? r.workFront ?? "—", r.start == null ? "—" : num(r.start), r.end == null ? "—" : num(r.end), num(r.liters), r.operator, r.status === "synced" ? "Confirmado" : "Pendente"].map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table><p><small>Assinatura conforme o nome informado no campo ou a conta autenticada em registros anteriores. Registros pendentes aguardam confirmação do servidor.</small></p></body></html>`);
  try {
    await finishReportPrint(w);
  } catch {
    w.close(), toast("Não foi possível carregar a logo para imprimir. Tente novamente.");
  }
}
async function install() {
  installPrompt ? (await installPrompt.prompt(), installPrompt = null) : toast("No Chrome do Android, abra o menu ⋮ e escolha “Adicionar à tela inicial” ou “Instalar aplicativo”.");
}
async function prepareOffline() {
  if (!("serviceWorker" in navigator)) return;
  const checkCache = async () => {
    const cache = await caches.open("diesel-pages-v1"), required = ["./index.html", "./app.js", "./backend.js", "./config.js", "./style.css", "./theme.js", "./fuel-utils.js", "./text-case.js"];
    return (await Promise.all(required.map((p) => cache.match(new URL(p, location.href).href)))).every(Boolean);
  };
  try {
    if (ready = await checkCache(), document.body.dataset.offlineReady = String(ready), ready && !navigator.onLine) return;
    const reg = await navigator.serviceWorker.register("./sw.js");
    navigator.onLine && await reg.update();
    const worker = reg.installing || reg.waiting;
    if (worker && !["installed", "activated"].includes(worker.state) && await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error("Preparo offline demorou.")), 3e4), check = () => {
        ["installed", "activated"].includes(worker.state) ? (clearTimeout(timer), resolve()) : worker.state === "redundant" && (clearTimeout(timer), reject(Error("Arquivos offline indisponíveis.")));
      };
      worker.addEventListener("statechange", check), check();
    }), await navigator.serviceWorker.ready, ready = await checkCache(), navigator.storage?.persist) try {
      await navigator.storage.persist();
    } catch {
    }
  } catch {
    ready = await checkCache(), ready || toast("Não foi possível preparar o modo offline neste navegador.");
  }
  document.body.dataset.offlineReady = String(ready), updateConnection();
}
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(), installPrompt = e;
});
navigator.serviceWorker?.addEventListener("message", (e) => {
  e.data?.type === "sync" && sync();
});
window.addEventListener("online", () => sync());
window.addEventListener("offline", () => {
  connected = !1, updateConnection();
});
function bindSignOut() {
  document.querySelectorAll("[data-signout]").forEach((a) => a.onclick = async (e) => {
    e.preventDefault(), await signOut(), await putMeta("session", null), location.href = "./";
  });
}
function loginScreen(message = "") {
  app.innerHTML = `<section class="card boot-login"><img src="./logo-abencoada.png" alt="Abençoada"><h1>Entrar</h1><form id="login-form"><label>Usuário<input name="username" type="text" autocomplete="username" autocapitalize="characters" spellcheck="false" required maxlength="254" placeholder="Digite seu usuário"></label><label>Senha<input name="password" type="password" autocomplete="current-password" required style="text-transform:none"></label><p class="error-message" id="login-error" role="alert">${esc(message)}</p><button class="btn primary" type="submit">Entrar</button></form></section>`, document.querySelector("#login-form").onsubmit = async (e) => {
    e.preventDefault();
    const b = e.target.querySelector("button");
    b.disabled = !0;
    try {
      const values = new FormData(e.target);
      if ((await signIn(values.get("username"), values.get("password")))?.password_change_required) {
        showWebPasswordChange(values.get("password"));
        return;
      }
      await boot();
    } catch (error) {
      document.querySelector("#login-error").textContent = error.message;
    } finally {
      b.disabled = !1;
    }
  };
}
async function boot() {
  try {
    if (db || (db = await openDB()), v1Auth.session()?.password_change_required) {
      loginScreen("Entre com sua senha temporária para criar uma nova senha.");
      return;
    }
    if (prepareOffline(), !isConfigured()) {
      app.innerHTML = '<section class="card boot-login"><img src="./logo-abencoada.png" alt="Abençoada"><h1>Sistema em configuração</h1><p>O gestor precisa conectar o banco para liberar o acesso.</p></section>';
      return;
    }
    const authId = await getAuthUserId();
    if (!authId) {
      session = null, loginScreen();
      return;
    }
    session = await meta("session"), (session?.user.id !== authId || session?.backendId !== "api-v1" || session?.apiBase !== v1Auth.base) && (session = null);
    try {
      await refreshSession();
    } catch (e) {
      if (e.status === 401 || e.status === 403 || !session) {
        session = null, loginScreen(e.message);
        return;
      }
      connected = !1;
    }
    await loadLocal(), view = admin() ? "dashboard" : "denied", shell(), sync(), clearInterval(boot.interval), boot.interval = setInterval(() => sync(), 15e3);
  } catch (e) {
    app.innerHTML = `<section class="card boot-login"><h1>Armazenamento indisponível</h1><p>${esc(e.message)}</p></section>`;
  }
}
boot();
function showWebPasswordChange(currentPassword) {
  app.innerHTML = '<section class="card boot-login"><h1>Crie sua nova senha</h1><form id="web-change-password"><label>Nova senha<input name="newPassword" type="password" minlength="12" maxlength="128" autocomplete="new-password" required style="text-transform:none"></label><label>Confirmar senha<input name="confirmation" type="password" autocomplete="new-password" required style="text-transform:none"></label><p class="error-message" id="web-password-error"></p><button class="btn primary">SALVAR SENHA</button></form></section>', document.querySelector("#web-change-password").onsubmit = async (event) => {
    event.preventDefault();
    const form = event.target, b = form.querySelector("button");
    b.disabled = !0;
    try {
      if (form.elements.newPassword.value !== form.elements.confirmation.value) throw Error("As senhas devem ser iguais.");
      await v1Auth.changePassword(currentPassword, form.elements.newPassword.value), currentPassword = "", form.reset(), loginScreen("Senha atualizada. Entre com a nova senha.");
    } catch (error) {
      document.querySelector("#web-password-error").textContent = error.message, b.disabled = !1;
    }
  };
}
async function fleetQrDialog(id) {
  const fleet = session.fleets.find((f) => f.id === id);
  if (fleet)
    try {
      const image = await makeFleetQr(fleet);
      dialog("QR Code · Frota " + esc(id), `<div style="text-align:center"><img src="${image}" alt="QR Code da frota ${esc(id)}" style="width:min(100%,300px);background:white;border:12px solid white;border-radius:8px"><h3>Frota ${esc(id)}</h3><p>${esc(fleet.name)}</p><button class="btn primary" id="print-one-qr">Imprimir etiqueta</button><a class="btn" download="frota-${esc(id)}.png" href="${image}">Baixar QR Code</a></div>`), document.querySelector("#print-one-qr").onclick = () => printFleetQrs([fleet]);
    } catch {
      toast("Não foi possível gerar o QR Code.");
    }
}
async function printFleetQrs(fleets) {
  if (!fleets.length) return toast("Não há frotas para imprimir.");
  const win = window.open("", "_blank");
  if (!win) return toast("Permita abrir a janela de impressão.");
  const issuedAt = /* @__PURE__ */ new Date();
  try {
    const labels = await Promise.all(fleets.map(async (f) => `<article><h1>FROTA ${esc(f.id)}</h1><img src="${await makeFleetQr(f)}" alt="QR Code da frota ${esc(f.id)}"><p>${esc(f.name)}</p><small>ABENÇOADA AGRÍCOLA</small></article>`)), rows = [];
    for (let i = 0; i < labels.length; i += 2) rows.push(`<tr><td><div class="labels-grid">${labels.slice(i, i + 2).join("")}</div></td></tr>`);
    win.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>QR Codes das frotas</title><style>@page{size:A4;margin:12mm}body{font-family:Arial;color:#111;text-transform:uppercase;margin:0}table{width:100%;border-collapse:collapse}td{padding:0}tbody tr{break-inside:avoid}.labels-grid{display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-bottom:8mm}article{border:1px solid #555;text-align:center;padding:8mm;break-inside:avoid}h1{font-size:22px;margin:0}article img{display:block;width:55mm;height:55mm;margin:3mm auto}p{font-size:13px;margin:5px}small{font-size:11px}${reportHeaderStyles}</style></head><body><table><thead><tr><td class="report-heading-cell">${reportHeaderHTML("QR CODES DAS FROTAS", issuedAt)}</td></tr></thead><tbody>${rows.join("")}</tbody></table></body></html>`), await finishReportPrint(win);
  } catch {
    win.close(), toast("Não foi possível preparar as etiquetas.");
  }
}
function recordReadingDetails(r) {
  return r.apiV1 ? Object.keys(meterLabels).filter((k) => r.measured_fields?.[k]).map((k) => [meterLabels[k] + " atual", num(r[k])]) : r.capture_mode !== "quick" ? [["Horímetro motor", num(r.engine) + " h"], ["Horímetro elevador", num(r.elevator) + " h"], ["KM", num(r.km)]] : Object.keys(meterLabels).filter((k) => r.measured_fields?.[k]).flatMap((k) => [[meterLabels[k] + " anterior", num(r.previous_readings?.[k])], [meterLabels[k] + " atual", num(r[k])]]).concat([["Registro anterior", r.previous_readings?.recordedAt ? new Date(r.previous_readings.recordedAt).toLocaleString("pt-BR") : "Primeiro registro"]]);
}
function exportReading(r, k) {
  if (k.startsWith("previous_")) {
    const meter = k.slice(9);
    return r.capture_mode === "quick" && r.measured_fields?.[meter] ? r.previous_readings?.[meter] : "";
  }
  return ["km", "engine", "elevator"].includes(k) && r.capture_mode === "quick" && !r.measured_fields?.[k] ? "" : r[k];
}
function printReading(r, k) {
  return r.apiV1 ? r.measured_fields?.[k] ? num(r[k]) : "—" : r.capture_mode !== "quick" ? num(r[k]) : r.measured_fields?.[k] ? num(r.previous_readings?.[k]) + " / " + num(r[k]) : "—";
}
function operationFiltersHTML(kind) {
  const f = operationFilters[kind];
  return `<div class="table-tools operation-filters"><label>FROTA<input id="operation-fleet" value="${esc(f.fleet)}" placeholder="DIGITE A FROTA" inputmode="numeric" maxlength="30" autocomplete="off"></label><label>FUNCIONÁRIO<input id="operation-operator" value="${esc(f.operator)}" placeholder="NOME DO FUNCIONÁRIO" autocomplete="off"></label><label>DE<input id="operation-from" type="date" value="${esc(f.from)}"></label><label>ATÉ<input id="operation-to" type="date" value="${esc(f.to)}"></label><button class="btn" id="clear-operation-filters">LIMPAR FILTROS</button></div><div id="operation-rows"></div>`;
}
function operationsListHTML(operations, kind) {
  const f = operationFilters[kind], normalize = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase(), items = operations.filter((o) => {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(o.created_at));
    return o.kind === kind && (!f.fleet || normalize(o.fleet).includes(normalize(f.fleet.trim()))) && (!f.operator || normalize(o.operator).includes(normalize(f.operator.trim()))) && (!f.from || day >= f.from) && (!f.to || day <= f.to);
  });
  return items.length ? items.map((o) => `<div class="fleet-row operation-entry"><div><b>${esc(o.operator)}</b>${o.fleet ? `<p>FROTA ${esc(o.fleet)}</p>` : ""}<small>${esc(new Date(o.created_at).toLocaleString("pt-BR"))}${o.local_code ? ` · LOCAL ${esc(o.local_code)}` : ""}${o.material_code ? ` · MATERIAL ${esc(o.material_code)}` : ""}</small><p class="operation-notes">${kind === "transfer" ? "NOVO LOCAL: " + esc(o.destination) : esc(o.notes)}</p>${kind === "transfer" && o.recorder_start != null ? `<p>REGISTRADORA: ${num(o.recorder_start, 2)} → ${num(o.recorder_end, 2)}<br>DESDE O ÚLTIMO REGISTRO: ${num(o.recorder_liters, 2)} L</p>` : ""}<div class="operation-actions"><button class="btn" data-operation-detail="${esc(o.id)}">${o.has_photo ? "VER FOTO E DETALHES" : "VER DETALHES"}</button><button class="btn danger" data-remove-operation="${esc(o.id)}">EXCLUIR</button></div></div></div>`).join("") : '<p class="empty">NENHUM REGISTRO NESTE FILTRO.</p>';
}
function renderOperationRows() {
  const kind = view === "occurrences" ? "occurrence" : view === "operations" ? "transfer" : null, el = document.querySelector("#operation-rows");
  !kind || !el || (el.innerHTML = operationsListHTML(serverOperations, kind), el.querySelectorAll("[data-operation-detail]").forEach((b) => b.onclick = () => showOperationDetails(b.dataset.operationDetail)), el.querySelectorAll("[data-remove-operation]").forEach((b) => b.onclick = () => requestOperationRemoval(b.dataset.removeOperation)));
}
function bindOperationFilters(kind) {
  for (const key of ["fleet", "operator", "from", "to"]) {
    const input = document.querySelector("#operation-" + key);
    input[["fleet", "operator"].includes(key) ? "oninput" : "onchange"] = () => {
      operationFilters[kind][key] = input.value, renderOperationRows();
    };
  }
  document.querySelector("#clear-operation-filters").onclick = () => {
    operationFilters[kind] = { fleet: "", operator: "", from: "", to: "" };
    const el = document.querySelector("#operations-list");
    el.innerHTML = operationFiltersHTML(kind), bindOperationFilters(kind), renderOperationRows();
  };
}
async function loadOperationsList() {
  const kind = view === "occurrences" ? "occurrence" : "transfer";
  try {
    serverOperations = (await api("operations-admin")).operations, await putMeta(userKey("operations"), serverOperations);
    const el = document.querySelector("#operations-list");
    if (!el || (view === "occurrences" ? "occurrence" : view === "operations" ? "transfer" : null) !== kind) return;
    el.innerHTML = operationFiltersHTML(kind), bindOperationFilters(kind), renderOperationRows();
  } catch (e) {
    const el = document.querySelector("#operations-list");
    el && (el.textContent = e.message);
  }
}
async function showOperationDetails(id) {
  const operation = serverOperations.find((o) => o.id === id);
  operation && (dialog(operation.kind === "occurrence" ? "Ocorrência" : "Transferência", `<dl class="detail-grid">${operation.fleet ? `<div><dt>FROTA</dt><dd>${esc(operation.fleet)}</dd></div>` : ""}<div><dt>OPERADOR</dt><dd>${esc(operation.operator)}</dd></div><div><dt>DATA E HORA</dt><dd>${esc(new Date(operation.created_at).toLocaleString("pt-BR"))}</dd></div>${operation.local_code ? `<div><dt>LOCAL</dt><dd>${esc(operation.local_code)}</dd></div>` : ""}${operation.material_code ? `<div><dt>MATERIAL</dt><dd>${esc(operation.material_code)}</dd></div>` : ""}</dl><p class="operation-notes">${operation.kind === "occurrence" ? esc(operation.notes) : "NOVO LOCAL: " + esc(operation.destination)}</p><button class="btn danger" id="remove-operation">Excluir registro</button>${operation.has_photo ? '<div id="operation-photo-content" role="status">CARREGANDO FOTO…</div>' : ""}`), document.querySelector("#remove-operation").onclick = () => requestOperationRemoval(id), operation.has_photo && await loadOperationPhoto(id));
}
async function loadOperationPhoto(id) {
  const content = document.querySelector("#operation-photo-content");
  try {
    const data = await api("occurrence-photo?id=" + encodeURIComponent(id));
    if (typeof data.photo != "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data.photo)) throw Error("Foto indisponível.");
    content.innerHTML = `<img class="operation-photo" src="${esc(data.photo)}" alt="Foto da ocorrência">`;
  } catch (error) {
    content.textContent = error.message;
  }
}
async function removeRecordDialog(id, kind, label) {
  dialog("Excluir registro", `<p><b>${esc(label)}</b></p><form id="remove-record-form"><label>Motivo<textarea name="reason" required minlength="3" maxlength="500" rows="3"></textarea></label><p>O registro sai das listas e dos totais. Você pode restaurá-lo em EXCLUÍDOS. ${kind === "occurrence" ? "" : "A leitura física da registradora permanece; ajuste-a nas configurações se estiver errada."}</p><p class="error" id="remove-error"></p><button class="btn danger">Confirmar exclusão</button></form>`), document.querySelector("#remove-record-form").onsubmit = async (event) => {
    event.preventDefault();
    const button = event.target.querySelector("button");
    button.disabled = !0;
    try {
      await api("record-controls", { method: "POST", body: JSON.stringify({ action: "remove", id, kind, reason: event.target.elements.reason.value }) }), await refreshAfterRecordChange(), modal.close(), toast("Registro excluído.");
    } catch (error) {
      document.querySelector("#remove-error").textContent = error.message, button.disabled = !1;
    }
  };
}
async function refreshAfterRecordChange() {
  await refreshSession(), await fetchRecords(), serverOperations = (await api("operations-admin")).operations, await putMeta(userKey("operations"), serverOperations), shell();
}
async function showRemovedRecords() {
  try {
    const data = await api("record-controls");
    dialog("Registros excluídos", data.records.length ? data.records.map((r) => `<div class="removed-entry"><b>${r.kind === "refuel" ? "FROTA " + esc(r.fleet) + " · " + num(r.liters) + " L" : r.kind === "transfer" ? "TRANSFERÊNCIA" : "OCORRÊNCIA"}</b><p>${esc(r.operator)} · ${esc(new Date(r.created_at).toLocaleString("pt-BR"))}</p><p>${esc(r.removal_reason)}</p><small>EXCLUÍDO POR ${esc(r.removed_by_name)} · ${esc(new Date(r.removed_at).toLocaleString("pt-BR"))}</small><button class="btn" data-restore="${esc(r.id)}" data-kind="${esc(r.kind)}">Restaurar</button></div>`).join("") : '<p class="empty">Nenhum registro excluído.</p>'), document.querySelectorAll("[data-restore]").forEach((button) => button.onclick = async () => {
      button.disabled = !0;
      try {
        await api("record-controls", { method: "POST", body: JSON.stringify({ action: "restore", id: button.dataset.restore, kind: button.dataset.kind }) }), await refreshAfterRecordChange(), await showRemovedRecords(), toast("Registro restaurado.");
      } catch (error) {
        toast(error.message), button.disabled = !1;
      }
    });
  } catch (error) {
    toast(error.message);
  }
}
function requestOperationRemoval(id) {
  const operation = serverOperations.find((o) => o.id === id);
  operation && removeRecordDialog(id, operation.kind, (operation.kind === "occurrence" ? "OCORRÊNCIA" : "TRANSFERÊNCIA") + " · " + operation.operator + " · " + new Date(operation.created_at).toLocaleString("pt-BR"));
}
function cacheChecklists(records) {
  checklistRecords = records.map((r) => ({ ...r, kind: "checklist" })), putMeta(userKey("checklists"), checklistRecords).catch(() => {
  });
}
async function refreshChecklists() {
  const data = await api("checklists-admin"), known = new Set(checklistRecords.map((r) => r.id)), fresh = data.records.filter((r) => !known.has(r.id) && r.received_at > lastChecked);
  if (cacheChecklists(data.records), fresh.length) {
    const issues = checklistOpenItems(fresh);
    if (toast(fresh.length + " NOVO(S) CHECKLIST(S)" + (issues.length ? " · " + issues.length + " ITENS PARA CONFERIR." : ".")), "Notification" in window && Notification.permission === "granted" && document.hidden) {
      const reg = await navigator.serviceWorker?.getRegistration();
      reg && await reg.showNotification("NOVO CHECKLIST · " + checklistStatuses[fresh[0].grade], { body: "FROTA " + fresh[0].fleet + " · " + fresh[0].operator, icon: "./icon-192.png", tag: "checklist-" + fresh[0].id });
    }
  }
}
function checklistAlertHTML() {
  const open = checklistOpenItems(checklistRecords);
  return open.length ? `<div class="banner checklist-alert-banner"><b>CHECKLIST: ${open.filter((a) => a.status === "CRITICO").length} ITENS CRÍTICOS · ${open.filter((a) => a.status === "ATENCAO").length} ATENÇÃO</b><button class="btn" id="view-checklist-alerts">VER ITENS EM ABERTO</button></div>` : "";
}
