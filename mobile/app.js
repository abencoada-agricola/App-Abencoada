// API HTTPS: preserve os identificadores e as filas offline nas atualizações.
import { navigationSvg } from "../web/navigation-icons.js";
import { LocalAccess } from "./local-access.js";
import { loginFields } from "./login-fields.js";
import { loginRequest } from "./login-request.js";
import { showSaved, loginLoading } from "./feedback.js";
import { reportDelivery, requestDeliveryNotifications } from "./delivery.js";
import { configureSystemBars } from "./system-bars.js";
import { canUseFeature, requireFeature } from "../web/access.js";
import { checklistStatuses, checklistAnswers, checklistEnabled } from "./checklist.js";
import { installUppercaseInputs } from "../web/text-case.js";
import { capacityWarning } from "../web/fuel-utils.js";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { config } from "../web/config.js";
import { createApiV1Client } from "../web/api-v1-client.js";
import { freezeRecord, assertBackendTransition, assertReceipt } from "../web/api-v1-models.js";
import { deliverV1 } from "./api-v1-sync.js";
import { apiErrorMessage } from "../web/api-v1-errors.js";
import { retainSavedFleetReadings } from "../web/api-v1-readings.js";
import { captureOccurrencePhoto } from "./camera.js";
import { parseNumber, formatNumericInput, finishNumericInput, recorderBase, litersFromRecorder, operationDependencies, transferRecorderBase } from "./operations.js";
import { CapacitorBarcodeScanner } from "@capacitor/barcode-scanner";
import { api, signIn, signOut, isConfigured } from "../web/backend.js";
import { readFleetQr, fleetMeters, meterLabels } from "./fleet-qr.js";
import { preparePhoto, isPhoto } from "./photo.js";
import { describeSyncFailure, prepareBackgroundSync, recoverCredentialFailure } from "./sync-errors.js";
configureSystemBars();
const OfflineSync = registerPlugin("OfflineSync"), v1Client = createApiV1Client({ url: config.url || "" });
async function resumeRememberedSession() {
  const restored = await localAccess.resume();
  if (!restored) return false;
  const guard = await guardV1Login();
  guard(restored.user.id);
  if (restored.backendId !== 'api-v1' || restored.apiBase !== v1Client.base) throw Error('A conexão foi alterada. Os dados anteriores foram preservados. Entre novamente para conferir.');
  session = restored; locked = false; needsLogin = false; needsNetworkLogin = restored.syncRequiresLogin === true;
  await load(); screen = 'menu'; render();
  return true;
}
async function inspectV1Transition() {
  const records = await op("queue", "readonly", (s) => s.getAll()), nativeState = Capacitor.isNativePlatform() ? await OfflineSync.inspect() : {};
  return assertBackendTransition(records, nativeState, v1Client.base), { records, nativeState };
}
async function guardV1Login() {
  const state = await inspectV1Transition();
  return (userId) => {
    if (state.records.some((r) => r.userId !== userId) || (state.nativeState.queue?.length || state.nativeState.acks?.length) && state.nativeState.userId !== userId) throw Error("Há registros pendentes de outra conta. Entre na conta original.");
  };
}
let nativeConfigured = !1, mirrorBusy = !1;
installUppercaseInputs();
document.querySelector("#open-observation").innerHTML = navigationSvg("occurrences", "observation-icon");
const app = document.querySelector("#app"), logout = document.querySelector("#logout"), connectionStatus = document.querySelector("#connection-status"), esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]), num = (v) => Number(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 }), today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(/* @__PURE__ */ new Date());
let screen = "menu", context = {}, fixedContext = null, mode = "manual", occurrenceReturn = null, contextReturn = null, contextNext = "methods", db, session, draft = {}, queue = [], selected = null, busy = !1, connected = !1, needsLogin = !1, needsNetworkLogin = !1, editId = null, message = "", syncIssue = null, photoBusy = !1, locked = !0;
async function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("abencoada-diesel-mobile", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("meta", { keyPath: "key" }), req.result.createObjectStore("queue", { keyPath: "id" });
    }, req.onsuccess = () => resolve(req.result), req.onerror = () => reject(req.error);
  });
}
function op(store, mode2, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode2), req = fn(tx.objectStore(store));
    let value;
    req.onsuccess = () => value = req.result, tx.oncomplete = () => resolve(value), tx.onerror = () => reject(tx.error), tx.onabort = () => reject(tx.error);
  });
}
const readMeta = async (key2) => (await op("meta", "readonly", (s) => s.get(key2)))?.value, writeMeta = (values) => new Promise((resolve, reject) => {
  const tx = db.transaction("meta", "readwrite");
  for (const [key2, value] of Object.entries(values)) tx.objectStore("meta").put({ key: key2, value });
  tx.oncomplete = () => resolve(), tx.onerror = () => reject(tx.error), tx.onabort = () => reject(tx.error);
}), localAccess = new LocalAccess({ read: readMeta, write: writeMeta }), get = (key2) => key2 === "last-session" ? localAccess.readSession() : readMeta(key2), put = (key2, value) => key2 === "last-session" ? localAccess.saveSession(value) : writeMeta({ [key2]: value }), key = (name) => session.user.id + ":" + name, fields = (f) => fleetMeters(f);
function previousLabel(f, meter, values) {
  return Object.hasOwn(f, "last_" + meter) || queue.some((r) => r.fleet === f.id && !r.error && r[meter] !== void 0) ? num(values[meter]) : "SEM LEITURA ANTERIOR";
}
function previous(f) {
  const editing = editId ? queue.find((r) => r.id === editId) : null, values = { km: Number(f.last_km || 0), engine: Number(f.last_engine || 0), elevator: Number(f.last_elevator || 0) };
  for (const r of queue) if (r.fleet === f.id && r.id !== editId && !r.error && (!editing || r.createdAt < editing.createdAt)) for (const k of Object.keys(values)) r[k] !== void 0 && (values[k] = Math.max(values[k], r[k]));
  return values;
}
async function load() {
  queue = (await op("queue", "readonly", (s) => s.getAll())).filter((r) => r.userId === session.user.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const record of queue) recoverCredentialFailure(record) && await op("queue", "readwrite", (s) => s.put(record));
  context = await get(key("context")) || {}, fixedContext = context.localCode && context.materialCode ? { ...context } : null, draft = await get(key("draft")) || {}, selected = session.fleets.find((f) => f.id === draft.fleet && f.active) || null;
}
async function saveDraft() {
  await put(key("draft"), draft);
}
function connectionHTML() {
  return `<span>${typeof navigator < "u" && navigator.onLine === !1 ? "SEM CONEXÃO" : needsNetworkLogin ? "VALIDAR ENVIO" : busy && queue.length ? "ENVIANDO…" : syncIssue?.label || (connected ? "CONECTADO" : "SEM CONEXÃO")}</span>`;
}
function statusHTML() {
  if (needsNetworkLogin) return '<div class="status-message" role="status"><p>O ACESSO CONTINUA DISPONÍVEL. VALIDE A CONTA PARA RETOMAR O ENVIO.</p><button class="secondary" id="validate-upload">VALIDAR ENVIO</button></div>';
  return message && !syncIssue && /SALVO NO CELULAR/.test(message) ? '<div class="status-message saved" role="status"><strong>Salvo no aparelho</strong><span>Aguardando envio.</span></div>' : message === "REGISTRO ENVIADO" ? `<div class="status-message" role="status"><strong>Registro enviado</strong><span>Enviado${session?.lastDeliveryAt ? " às " + esc(new Date(session.lastDeliveryAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })) : ""}.</span></div>` : message ? `<p class="${syncIssue ? "error" : "success"}" role="status">${esc(message)}</p>` : "";
}
function pendingHTML() {
  return queue.length ? `<section class="card pending"><div class="row"><b>${queue.length} AGUARDANDO ENVIO</b><button class="secondary" id="retry" ${busy ? "disabled" : ""}>${busy ? "ENVIANDO…" : "ENVIAR"}</button></div><p class="queue-note">Os registros ficam no aparelho até o envio.</p>${queue.filter((r) => r.error || r.lastSendError).map((r) => `<div class="card"><b>${r.kind === "checklist" ? "CHECKLIST · FROTA " + esc(r.fleet) : r.kind === "transfer" ? "TRANSFERÊNCIA" : r.kind === "occurrence" ? "OCORRÊNCIA" : "FROTA " + esc(r.fleet)}</b><p class="error">${esc(apiErrorMessage({ code: r.errorCode, status: r.errorStatus, context: r.errorContext, fields: r.errorFields, message: r.error || r.lastSendError }))}</p>${r.error ? `<button class="secondary" data-correct="${r.id}">CONFERIR E CORRIGIR</button>` : ""}</div>`).join("")}</section>` : "";
}
function bindPending() {
  const validate = document.querySelector('#validate-upload');
  if (validate) validate.onclick = async () => { await saveDraft(); login('Valide sua conta com internet para retomar os envios. Os registros estão salvos.'); };
  const resume = document.querySelector('#return-to-app');
  if (resume) resume.onclick = render;
  const retry = document.querySelector("#retry");
  retry && (retry.onclick = sync), document.querySelectorAll("[data-correct]").forEach((b) => b.onclick = async () => {
    const r = queue.find((r2) => r2.id === b.dataset.correct);
    if (r) {
      if (busy || r.deliveryState !== "needs_review") {
        message = "Aguarde a confirmação do envio antes de corrigir.", updatePanels();
        return;
      }
      if (occurrenceReturn = null, editId = r.id, draft = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v == "number" ? v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v])), r.localCode && r.materialCode && (context = { localCode: r.localCode, materialCode: r.materialCode, workFront: r.workFront ?? "" }), r.kind === "checklist") {
        draft.checklist = { fleet: r.fleet, templateVersion: r.templateVersion, questions: r.questions, answers: Object.fromEntries(r.answers.map((a) => [a.id, a.status])) }, screen = "checklist-form", await saveDraft(), render();
        return;
      }
      mode = r.mode || "manual", screen = r.kind === "occurrence" ? "occurrence" : r.kind === "transfer" ? "transfer" : "refuel", selected = session.fleets.find((f) => f.id === r.fleet), await saveDraft(), render();
    }
  });
}
function updatePanels() {
  session && (connectionStatus.innerHTML = connectionHTML());
  const form = document.querySelector("#refuel");
  if (form && selected) {
    if (form.dataset.meters !== JSON.stringify(fields(selected))) {
      render();
      return;
    }
    const p = previous(selected);
    for (const k of Object.keys(meterLabels)) {
      const label = document.querySelector('[data-previous="' + k + '"]');
      label && (label.textContent = previousLabel(selected, k, p));
    }
  }
  updateCalculated();
  const baseline = document.querySelector("#recorder-base");
  if (baseline) {
    const value = (screen === "transfer" ? transferRecorderBase : recorderBase)(session.locations || [], queue, context.localCode, context.materialCode, editId);
    baseline.textContent = value === null ? "SEM LEITURA INICIAL" : num(value);
  }
  const status = document.querySelector("#status"), pending = document.querySelector("#pending");
  status && (status.innerHTML = statusHTML()), pending && (pending.innerHTML = pendingHTML(), bindPending());
}
function render() {
  return locked || !session || needsLogin ? login() : renderFlow();
}
function decimal(name, label, value = "") {
  const integer = name === "km";
  return `<label>${label}<input name="${name}" type="text" inputmode="${integer ? "numeric" : "decimal"}" ${integer ? "data-integer" : "data-decimal"} required value="${esc(integer ? typeof value == "number" ? Math.trunc(value).toLocaleString("pt-BR") : String(value).split(",")[0] : value)}" placeholder="${integer ? "0" : "0,00"}" autocomplete="off"></label>`;
}
function formHTML() {
  const p = previous(selected), meters = fields(selected), base = recorderBase(session.locations || [], queue, context.localCode, context.materialCode, editId);
  return `<section class="card"><h2>FROTA ${esc(selected.id)}</h2><p>${esc(selected.name)}</p><form id="refuel" data-meters="${esc(JSON.stringify(meters))}">${Object.keys(meterLabels).filter((k) => meters[k]).map((k) => `<div class="row"><span>${meterLabels[k]} ANTERIOR</span><b class="reading" data-previous="${k}">${previousLabel(selected, k, p)}</b></div>${decimal(k, meterLabels[k] + " ATUAL", draft[k] ?? "")}`).join("")}${mode === "recorder" ? `<p>REGISTRADORA ANTERIOR<br><b class="reading" id="recorder-base">${base === null ? "SEM LEITURA INICIAL" : num(base)}</b></p>${decimal("recorderEnd", "FINAL DA REGISTRADORA", draft.recorderEnd ?? "")}<div class="liters-result"><span>LITROS ABASTECIDOS</span><strong id="calculated-liters">—</strong></div>` : decimal("liters", "LITROS ABASTECIDOS", draft.liters ?? "")}${selected.readingScope === "own" ? '<p class="queue-note">Últimos valores dos registros disponíveis para sua conta. O servidor confere as referências no envio.</p>' : ""}${selected.readingRefreshFailed ? '<p class="error">Não foi possível atualizar as leituras anteriores. Confira os valores antes de enviar.</p>' : ""}<p id="capacity-warning" class="capacity-warning" role="status" hidden></p><p id="form-error" class="error" role="alert"></p><button class="primary" id="save" type="submit">${editId ? "CORRIGIR E ENVIAR" : "SALVAR ABASTECIMENTO"}</button></form></section>`;
}
async function choose(id) {
  if (!canUseFeature(session, "refuel")) {
    screen = "menu", message = "ABASTECIMENTO NÃO LIBERADO PARA SEU USUÁRIO.", render();
    return;
  }
  const fleet = session.fleets.find((f) => f.id === String(id).trim().toUpperCase() && f.active);
  if (!fleet) {
    message = "Frota não encontrada no catálogo. Conecte o aplicativo para atualizar.", updatePanels();
    return;
  }
  if (selected?.id !== fleet.id) {
    if (Object.keys(draft).some((k) => k !== "fleet") && !confirm("TROCAR A FROTA E LIMPAR O RASCUNHO ATUAL?")) return;
    draft = { fleet: fleet.id }, editId = null;
  }
  selected = fleet, draft.fleet = fleet.id, screen = "refuel", message = "", await saveDraft(), render();
}
async function scan(onFleet = choose, errorElement = null) {
  if (!Capacitor.isNativePlatform()) {
    errorElement ? document.querySelector("#checklist-manual").click() : manual();
    return;
  }
  try {
    const result = await CapacitorBarcodeScanner.scanBarcode({ hint: 0, scanInstructions: "APONTE PARA O QR CODE DA FROTA", scanText: "LER QR CODE", cameraDirection: 1, scanOrientation: 1, cancelButtonAccessibilityLabel: "Cancelar leitura", torchButtonOnAccessibilityLabel: "Desligar lanterna", torchButtonOffAccessibilityLabel: "Ligar lanterna", android: { scanningLibrary: "zxing" } });
    result.ScanResult && await onFleet(readFleetQr(result.ScanResult));
  } catch (e) {
    const error = e.message?.includes("QR Code") || e.message?.includes("frota") || e.message?.includes("checklist") ? e.message : "Não foi possível ler. Permita o uso da câmera ou digite o código da frota.";
    errorElement ? errorElement.textContent = error : (message = error, updatePanels());
  }
}
function manual() {
  const form = document.querySelector("#fleet-code");
  form.hidden = !1, form.elements.fleet.focus(), form.onsubmit = (event) => {
    event.preventDefault(), choose(form.elements.fleet.value);
  };
}
async function submit(event) {
  event.preventDefault();
  const button = document.querySelector("#save"), error = document.querySelector("#form-error");
  button.disabled = !0, error.textContent = "";
  try {
    requireFeature(session, "refuel");
    const values = Object.fromEntries(new FormData(event.target)), meters = fields(selected), p = previous(selected), old = editId ? queue.find((r) => r.id === editId) : null, record = { id: editId || crypto.randomUUID(), kind: "refuel", mode, userId: session.user.id, operator: session.user.name, fleet: selected.id, localCode: context.localCode, materialCode: context.materialCode, workFront: context.workFront?.trim() || null, measuredFields: meters, date: old?.date || today(), createdAt: old?.createdAt || (/* @__PURE__ */ new Date()).toISOString() };
    for (const k of Object.keys(meterLabels)) if (meters[k]) {
      if (record[k] = parseNumber(values[k]), k === "km" && !Number.isInteger(record[k])) throw Error("Informe o KM sem casas decimais.");
      if (record[k] < p[k]) throw Error(meterLabels[k] + " deve ser no mínimo " + num(p[k]) + ".");
    }
    if (mode === "recorder" ? (record.recorderStart = recorderBase(session.locations || [], queue, context.localCode, context.materialCode, editId), record.recorderEnd = parseNumber(values.recorderEnd), record.liters = litersFromRecorder(record.recorderStart, record.recorderEnd)) : record.liters = parseNumber(values.liters), record.liters <= 0) throw Error("Informe litros maiores que zero.");
    await enqueue(record), draft = {}, selected = null, editId = null, await put(key("draft"), {}), screen = "menu", message = "SALVO NO CELULAR: " + num(record.liters) + " LITROS. AGUARDANDO ENVIO.", render(), sync();
  } catch (e) {
    error.textContent = e.message, button.disabled = !1;
  }
}
async function enqueue(record) {
  {
    const old = queue.find((r) => r.id === record.id);
    if (old && busy) throw Error("Aguarde a conclusão do envio.");
    if (old?.attempted && old.deliveryState !== "needs_review") throw Error("Confirme o recebimento antes de alterar este registro.");
    record = freezeRecord(record, v1Client.base), old && Capacitor.isNativePlatform() && await OfflineSync.revise({ userId: session.user.id, previousCommand: old.command, record });
  }
  localAccess.assertAvailable(), await op("queue", "readwrite", (s) => s.put(record)), showSaved(), queue = (await op("queue", "readonly", (s) => s.getAll())).filter((r) => r.userId === session.user.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)), await mirrorQueue().catch(() => {
  });
}
async function sync() {
  return syncV1();
}
function passwordEye(visible) {
  return visible ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9c2.5 4 5.5 6 9 6s6.5-2 9-6M5 12l-2 3m6-1-1 4m7-4 1 4m3-6 2 3"/></svg>';
}
function login(error = "") {
  document.body.classList.remove("home-screen"), document.body.classList.add("login-screen"), configureSystemBars(), app.classList.remove("menu-screen"), app.scrollTop = 0, document.querySelector("#header-details").hidden = !0, document.querySelector("#header-user").textContent = "", document.querySelector("#login-logo").hidden = !1, document.querySelector("#header-logo").hidden = !0, document.querySelector("#open-observation").hidden = !0, logout.hidden = !0, connectionStatus.hidden = !0, app.innerHTML = `<form id="login">${loginFields("", passwordEye(!1))}<p id="login-error" class="error" role="alert">${esc(error)}</p><button class="primary" type="submit" ${busy ? "disabled" : ""}>${busy ? "FINALIZANDO ENVIO…" : "ENTRAR"}</button></form>`;
  if (session && !locked) {
    document.querySelector('#login').insertAdjacentHTML('beforeend', '<button class="secondary" id="return-to-app" type="button">VOLTAR AO APLICATIVO</button>');
    document.querySelector('#return-to-app').onclick = render;
  }
  const password = document.querySelector('#login [name="password"]'), toggle = document.querySelector("#toggle-password");
  toggle.onclick = () => {
    const visible = password.type === "password";
    password.type = visible ? "text" : "password", toggle.innerHTML = passwordEye(visible), toggle.setAttribute("aria-pressed", String(visible)), toggle.setAttribute("aria-label", visible ? "OCULTAR SENHA" : "MOSTRAR SENHA"), password.focus({ preventScroll: !0 });
  }, document.querySelector("#login").onsubmit = async (event) => {
    event.preventDefault();
    const button = event.target.querySelector('[type="submit"]');
    loginLoading(button, !0, "VALIDANDO…");
    const values = new FormData(event.target), username = String(values.get("username") || "").trim(), secret = String(values.get("password") || "");
    try {
      if (busy) throw Error("Aguarde a conclusão do envio atual.");
      let restored, online = !1;
      if (navigator.onLine !== !1)
        try {
          if (!isConfigured()) throw Error("Aplicativo sem configuração do banco.");
          const guard = await guardV1Login(), auth = await signIn(username, secret, loginRequest);
          try {
            guard(auth.user.id);
          } catch (error2) {
            throw await signOut(), error2;
          }
          if (auth.password_change_required) {
            showV1PasswordChange(secret);
            return;
          }
          if (restored = await api("session"), restored.fleets.some((f) => f.readingRefreshFailed)) {
            let cached = null;
            try {
              cached = await localAccess.unlock({ username, password: secret });
            } catch {
            }
            restored = retainSavedFleetReadings(restored, cached);
          }
          if ((await op("queue", "readonly", (store) => store.getAll())).some((record) => record.userId !== restored.user.id))
            throw await signOut(), Error("Há registros pendentes de outra conta. Entre na conta original para enviá-los.");
          restored = { ...restored, cachedAt: (/* @__PURE__ */ new Date()).toISOString() }, await localAccess.enable({ username, password: secret, session: restored }), online = !0;
        } catch (error2) {
          if (!["NETWORK_ERROR", "REQUEST_ABORTED"].includes(error2.code))
            throw ([401, 403].includes(error2.status) || error2.code === "INVALID_CREDENTIALS") && await localAccess.requireOnline(), error2;
        }
      if (!online && (restored = await localAccess.unlock({ username, password: secret }), assertBackendTransition(await op("queue", "readonly", (s) => s.getAll()), Capacitor.isNativePlatform() ? await OfflineSync.inspect() : {}, v1Client.base), restored.backendId !== "api-v1" || restored.apiBase !== v1Client.base))
        throw Error("Entre com internet para atualizar a conexão. Os registros anteriores foram preservados.");
      session = restored, locked = !1, needsLogin = !1, needsNetworkLogin = !online && restored.syncRequiresLogin === true, nativeConfigured = !1, connected = online, syncIssue = null, message = "", await load(), contextNext = "methods", screen = "menu", render(), requestDeliveryNotifications().catch(() => {
      }), sync();
    } catch (error2) {
      const node = document.querySelector("#login-error");
      node && (node.textContent = error2.message), loginLoading(button, !1, "ENTRAR"), password.value = "";
    }
  };
}
async function finishAppLock() {
  await localAccess.lock(), session = null, selected = null, context = {}, fixedContext = null, draft = {}, queue = [], needsLogin = !1, login();
}
async function lockApp() {
  if (session) {
    if (photoBusy || document.querySelector("#app form button[type=submit]:disabled,#save:disabled")) throw Error("Aguarde o registro atual terminar de ser salvo.");
    await saveDraft(), await localAccess.stopRemembering(), locked = !0, login(), busy || await finishAppLock();
  }
}
async function leaveAccount() {
  await lockApp();
}
logout.textContent = "SAIR";
logout.setAttribute("aria-label", "Sair");
logout.onclick = async () => {
  try {
    await leaveAccount();
  } catch (error) {
    message = error.message, updatePanels();
  }
};
window.addEventListener("online", sync);
window.addEventListener("offline", () => {
  connected = !1, !locked && session && !needsLogin && (connectionStatus.innerHTML = connectionHTML());
});
document.addEventListener("visibilitychange", () => {
  document.hidden || (configureSystemBars(), sync());
});
async function boot() {
  try {
    db = await openDB();
    await localAccess.load();
    locked = true;
    try { if (!await resumeRememberedSession()) login(); }
    catch (error) { locked = true; session = null; login('Não foi possível retomar o acesso. Entre novamente. Seus registros continuam salvos.'); }
    setInterval(sync, 15000);
    sync();
  } catch {
    app.innerHTML = '<p class="error">Não foi possível abrir o armazenamento do aplicativo.</p>';
  }
}
boot();
function v1CanOccurrence() {
  return session?.user?.role === "admin" || session?.user?.permissions?.occurrence === !0;
}
function showV1PasswordChange(currentPassword) {
  app.innerHTML = '<form id="change-api-password"><h2>Crie sua nova senha</h2><p>A senha recebida é temporária. Use de 12 a 128 caracteres.</p><label>Nova senha<input name="newPassword" type="password" autocomplete="new-password" minlength="12" maxlength="128" required style="text-transform:none"></label><label>Confirmar senha<input name="confirmation" type="password" autocomplete="new-password" required style="text-transform:none"></label><p id="password-change-error" class="error" role="alert"></p><button class="primary">SALVAR SENHA</button></form>', document.querySelector("#change-api-password").onsubmit = async (event) => {
    event.preventDefault();
    const form = event.target, button = form.querySelector("button");
    button.disabled = !0;
    try {
      if (form.elements.newPassword.value !== form.elements.confirmation.value) throw Error("As senhas devem ser iguais.");
      await v1Client.changePassword(currentPassword, form.elements.newPassword.value), currentPassword = "", form.reset(), await localAccess.requireOnline(), login("Senha atualizada. Entre com a nova senha.");
    } catch (error) {
      document.querySelector("#password-change-error").textContent = error.message, button.disabled = !1;
    }
  };
}
async function configureNativeV1() {
  if (!Capacitor.isNativePlatform() || nativeConfigured) return;
  await inspectV1Transition();
  let deviceId = await get("device-id");
  deviceId || (deviceId = crypto.randomUUID(), await put("device-id", deviceId));
  const lease = await api("device-register", { method: "POST", body: JSON.stringify({ deviceId }) });
  if (typeof lease?.token != "string" || lease.device_id !== deviceId || !Number.isFinite(Date.parse(lease.expires_at))) throw Error("Credencial do aparelho inválida.");
  await OfflineSync.configure({ backendId: "api-v1", userId: session.user.id, token: lease.token, url: v1Client.base, expiresAt: lease.expires_at }), nativeConfigured = !0, await mirrorQueueV1();
}
async function mirrorQueueV1() {
  if (!(!Capacitor.isNativePlatform() || !session || mirrorBusy)) {
    mirrorBusy = !0;
    try {
      const result = await OfflineSync.mirror({ userId: session.user.id, backendId: "api-v1", url: v1Client.base, queue }), confirmed = [];
      for (const ack of result.acks || []) {
        if (ack.userId !== session.user.id || ack.backendId !== "api-v1" || ack.apiBase !== v1Client.base) continue;
        const record = queue.find((r) => r.id === ack.id);
        if (!record) {
          await readMeta("api-v1-receipt:" + ack.id) && confirmed.push(ack.id);
          continue;
        }
        assertReceipt(ack.receipt, record), await confirmV1Record(record, ack.receipt), confirmed.push(record.id);
      }
      confirmed.length && (await OfflineSync.acknowledge({ userId: session.user.id, ids: confirmed }), session.lastDeliveryAt = (/* @__PURE__ */ new Date()).toISOString(), await put("last-session", session), reportDelivery(session.user.id, confirmed), message = "REGISTRO ENVIADO");
      for (const native of result.queue || []) {
        const record = queue.find((r) => r.id === native.id);
        !record || !sameRecord(record.command, native.command) || ["needs_review", "blocked", "unknown"].includes(native.deliveryState) && (Object.assign(record, { deliveryState: native.deliveryState, retryAt: native.retryAt || 0, lastSendError: native.lastSendError, error: native.error, errorCode: native.errorCode, errorStatus: native.errorStatus, errorContext: native.errorContext, errorFields: native.errorFields }), await op("queue", "readwrite", (s) => s.put(record)));
      }
    } finally {
      mirrorBusy = !1;
    }
  }
}
async function confirmV1Record(record, receipt) {
  await new Promise((resolve, reject) => {
    const tx = db.transaction(["queue", "meta"], "readwrite");
    tx.objectStore("meta").put({ key: "api-v1-receipt:" + record.id, value: { userId: record.userId, apiBase: record.apiBase, receipt } }), tx.objectStore("queue").delete(record.id), tx.oncomplete = resolve, tx.onerror = () => reject(tx.error), tx.onabort = () => reject(tx.error);
  }), queue = queue.filter((r) => r.id !== record.id);
  const fleet = session.fleets.find((f) => f.id === record.fleet);
  if (fleet && record.kind === "refuel") for (const meter of Object.keys(meterLabels)) record[meter] !== void 0 && (fleet["last_" + meter] = Math.max(Number(fleet["last_" + meter] || 0), record[meter]));
  const local = session.locations.find((l) => l.local_code === record.localCode && l.material_code === record.materialCode);
  local && (record.kind === "transfer" || record.kind === "refuel") && (record.kind === "transfer" || record.mode === "recorder" ? local.last_meter = local.last_verified_meter = record.recorderEnd : local.simulated_meter || (local.last_meter = null));
}
async function syncV1() {
  if (busy || locked || !session || needsLogin || navigator.onLine === !1) return;
  if (needsNetworkLogin) { await mirrorQueueV1().catch(() => {}); updatePanels(); return; }
  busy = !0;
  const delivered = [], userId = session.user.id;
  updatePanels();
  try {
    await inspectV1Transition(), await mirrorQueueV1();
    const fresh = await api("session");
    if (fresh.user.id !== userId) throw Error("Entre na conta original para enviar.");
    session = { ...retainSavedFleetReadings(fresh, session), lastDeliveryAt: session.lastDeliveryAt, cachedAt: (/* @__PURE__ */ new Date()).toISOString() }, selected && (selected = session.fleets.find((f) => f.id === selected.id) || selected), await localAccess.refresh(session), await put("last-session", session), await prepareBackgroundSync(mirrorQueueV1, configureNativeV1);
    const blocked = /* @__PURE__ */ new Set();
    for (const record of [...queue]) {
      if (locked) break;
      const dependencies = operationDependencies(record);
      if (record.deliveryState === "blocked" && (record.deliveryState = "unknown", record.retryAt = 0, delete record.error, await op("queue", "readwrite", (s) => s.put(record))), record.error || dependencies.some((d) => blocked.has(d)) || record.retryAt > Date.now()) {
        dependencies.forEach((d) => blocked.add(d));
        continue;
      }
      try {
        const receipt = await deliverV1(record, { request: v1Client.request, persist: (r) => op("queue", "readwrite", (s) => s.put(r)) });
        if (!receipt) {
          dependencies.forEach((d) => blocked.add(d));
          continue;
        }
        await confirmV1Record(record, receipt), delivered.push(record.id);
      } catch (error) {
        if (dependencies.forEach((d) => blocked.add(d)), error.status === 401 || ![403, 409, 422].includes(error.status)) throw error;
      }
    }
    delivered.length && (session.lastDeliveryAt = (/* @__PURE__ */ new Date()).toISOString(), message = "REGISTRO ENVIADO", await put("last-session", session)), connected = !0, syncIssue = null;
  } catch (error) {
    syncIssue = describeSyncFailure(error, connected, queue.length > 0), connected = syncIssue.connected, message = syncIssue.message, error.status === 401 && (needsNetworkLogin = true, nativeConfigured = false,
      session.syncRequiresLogin = true, syncIssue = {connected:true, label:'VALIDAR ENVIO', message:'O acesso ao aplicativo continua disponível. Valide sua conta para retomar os envios. Os registros continuam salvos.'},
      message = syncIssue.message, await put('last-session', session));
  } finally {
    busy = !1, reportDelivery(userId, delivered), await mirrorQueueV1().catch(() => {
    }), locked ? await finishAppLock() : needsLogin ? login(message) : screen === "menu" ? render() : updatePanels();
  }
}
function activeFeature() {
  if (screen === 'context' && contextNext === 'menu') return canUseFeature(session,'refuel') ? 'refuel' : 'transfer';
  return screen.startsWith("checklist") ? "checklist" : ["methods", "scan", "refuel"].includes(screen) ? "refuel" : screen === "transfer" ? "transfer" : screen === "context" ? contextNext === "transfer" ? "transfer" : "refuel" : null;
}
function homeContextHTML() {
  if (!canUseFeature(session,'refuel') && !canUseFeature(session,'transfer')) return '';
  return `<section class="home-context"><h2>LOCAL DE ABASTECIMENTO</h2><dl><div><dt>LOCAL DO MATERIAL</dt><dd>${esc(context.localCode || 'NÃO SELECIONADO')}</dd></div><div><dt>MATERIAL</dt><dd>${esc(context.materialCode || 'NÃO SELECIONADO')}</dd></div><div><dt>FRENTE DE TRABALHO</dt><dd>${esc(context.workFront || 'NÃO INFORMADA')}</dd></div></dl><button class="secondary" id="change-home-context">TROCAR LOCAL / MATERIAL / FRENTE</button></section>`;
}
function renderFlow() {
  const feature = activeFeature();
  feature && !canUseFeature(session, feature) && (screen = "menu", message = "FUNÇÃO NÃO LIBERADA PARA SEU USUÁRIO. CONSULTE O ADMINISTRADOR."), screen.startsWith("checklist") && !checklistEnabled(session) && !queue.some((r) => r.id === editId && r.kind === "checklist") && (screen = "menu", message = "CHECKLIST DESATIVADO PELO GESTOR."), fixedContext && screen === "menu" && (context = { ...fixedContext });
  const leavingLogin = document.body.classList.contains("login-screen");
  document.body.classList.remove("login-screen"), leavingLogin && configureSystemBars(), document.body.classList.toggle("home-screen", screen === "menu"), app.scrollTop = 0, document.querySelector("#login-logo").hidden = !0, document.querySelector("#header-logo").hidden = !1, document.querySelector("#header-details").hidden = !1, document.querySelector("#header-user").textContent = session.user.name;
  const observationAction = document.querySelector("#open-observation");
  observationAction.hidden = !v1CanOccurrence(), observationAction.disabled = !1, logout.hidden = !1, connectionStatus.hidden = !1, connectionStatus.innerHTML = connectionHTML(), app.classList.toggle("menu-screen", screen === "menu");
  const header = `${["context", "transfer", "occurrence"].includes(screen) ? "<h1>" + { context: "LOCAL E MATERIAL", transfer: "TRANSFERÊNCIA", occurrence: "OCORRÊNCIA" }[screen] + "</h1>" : ""}${context.localCode && screen !== "menu" && screen !== "context" && screen !== "occurrence" && !screen.startsWith("checklist") ? `<div class="context context-box"><span>LOCAL DO MATERIAL <b>${esc(context.localCode)}</b></span><span>MATERIAL <b>${esc(context.materialCode)}</b></span>${feature === "refuel" ? `<span>FRENTE DE TRABALHO <b>${esc(context.workFront || "NÃO INFORMADA")}</b></span><button class="secondary" id="edit-context" type="button">ALTERAR LOCAL / FRENTE</button>` : ""}</div>` : ""}<div id="status">${statusHTML()}</div>`;
  let content = "";
  if (screen === "context") content = `<form id="context-form"><label>LOCAL DO MATERIAL<input name="localCode" inputmode="numeric" pattern="[0-9]{1,30}" required maxlength="30" value="${esc((contextNext === "menu" ? context.localCode : draft.context?.localCode ?? context.localCode) ?? "")}" list="locations"></label><datalist id="locations">${[...new Map((session.locations || []).map((l) => [l.local_code, l])).values()].map((l) => `<option value="${esc(l.local_code)}">${esc(l.name)}</option>`).join("")}</datalist><label>CÓDIGO DO MATERIAL<input name="materialCode" inputmode="numeric" pattern="[0-9]{1,30}" required maxlength="30" value="${esc((contextNext === "menu" ? context.materialCode : draft.context?.materialCode ?? context.materialCode) ?? "")}" list="materials"></label><datalist id="materials">${[...new Map((session.materials || session.locations || []).map((l) => [l.material_code, l])).values()].map((l) => `<option value="${esc(l.material_code)}">${esc(l.material_name)}</option>`).join("")}</datalist>${contextNext !== "transfer" ? `<label>FRENTE DE TRABALHO<input name="workFront" type="text" maxlength="120" value="${esc((contextNext === "menu" ? context.workFront : draft.context?.workFront ?? context.workFront) ?? "")}" autocomplete="off"></label>` : ""}<p id="context-error" class="error" role="alert"></p><button class="primary">${contextNext === "menu" ? "SALVAR SELEÇÃO" : "CONTINUAR"}</button></form>`;
  else if (screen === "menu") content = homeContextHTML() + `<div class="menu-actions">${canUseFeature(session, "refuel") ? `<button class="primary" data-workflow="methods">${navigationSvg("history", "menu-icon")}<span>ABASTECIMENTO</span></button>` : ""}${canUseFeature(session, "transfer") ? `<button class="primary" data-workflow="transfer">${navigationSvg("operations", "menu-icon")}<span>TRANSFERÊNCIA</span></button>` : ""}${canUseFeature(session, "checklist") && checklistEnabled(session) ? `<button class="primary" data-screen="checklist-fleet">${navigationSvg("checklists", "menu-icon")}<span>CHECKLIST</span></button>` : ""}${!canUseFeature(session, "refuel") && !canUseFeature(session, "transfer") && (!canUseFeature(session, "checklist") || !checklistEnabled(session)) ? "<p>USE O BOTÃO DE OCORRÊNCIA NO TOPO PARA ENVIAR UMA OBSERVAÇÃO.</p>" : ""}</div>`;
  else if (screen === "checklist-fleet") content = `<button class="primary" id="checklist-qr" type="button">LER QR CODE</button><button class="primary" id="checklist-manual" type="button" aria-expanded="false" aria-controls="checklist-fleet">DIGITE A FROTA</button><p class="error" id="form-error" role="alert"></p><form id="checklist-fleet" hidden><label>CÓDIGO DA FROTA<input name="fleet" inputmode="numeric" pattern="[0-9]{1,30}" required value="${esc(draft.checklist?.fleet || "")}" list="checklist-fleets"></label><datalist id="checklist-fleets">${session.fleets.filter((f) => f.active).map((f) => `<option value="${esc(f.id)}">${esc(f.name)}</option>`).join("")}</datalist><button class="primary">CONTINUAR</button></form>`;
  else if (screen === "checklist-form") content = checklistFormHTML();
  else if (screen === "methods") content = '<button class="primary" id="qr-method">QR CODE</button><button class="primary" id="manual-method">DIGITAR DADOS DO ABASTECIMENTO</button>';
  else if (screen === "scan") content = `${mode === "recorder" ? '<button class="primary" id="scan">ABRIR CÂMERA</button>' : ""}<form id="fleet-code"><label>CÓDIGO DA FROTA<input name="fleet" inputmode="numeric" pattern="[0-9]{1,30}" required></label><button class="secondary">SELECIONAR FROTA</button></form>`;
  else if (screen === "refuel") content = selected ? formHTML() : "";
  else if (screen === "transfer") {
    const d = editId ? draft : draft.transfer || {}, base = transferRecorderBase(session.locations || [], queue, context.localCode, context.materialCode, editId);
    content = `<form id="transfer-form"><p>LOCAL ATUAL: <b>${esc(context.localCode)}</b><br>MATERIAL: <b>${esc(context.materialCode)}</b></p><p>REGISTRADORA ANTERIOR<br><b class="reading" id="recorder-base">${base === null ? "SEM LEITURA INICIAL" : num(base)}</b></p>${decimal("recorderEnd", "FINAL DA REGISTRADORA DO LOCAL ATUAL", d.recorderEnd ?? "")}<div class="liters-result"><span>LITROS DESDE O ÚLTIMO REGISTRO</span><strong id="transfer-liters">—</strong></div><label>NOVO CÓDIGO DO LOCAL<input name="destination" inputmode="numeric" pattern="[0-9]{1,30}" required maxlength="30" value="${esc(d.destination || "")}" list="transfer-locations"></label><datalist id="transfer-locations">${(session.locations || []).filter((l) => l.material_code === context.materialCode && l.local_code !== context.localCode).map((l) => `<option value="${esc(l.local_code)}">${esc(l.name)}</option>`).join("")}</datalist><p>ÚLTIMA LEITURA DO NOVO LOCAL<br><b class="reading" id="destination-base">—</b></p><p class="error" id="form-error" role="alert"></p><button class="primary">CONFIRMAR TRANSFERÊNCIA</button></form>`;
  } else screen === "occurrence" && (content = `<form id="occurrence-form"><label>OBSERVAÇÃO OU OCORRÊNCIA<textarea name="notes" maxlength="2000" rows="5">${esc(draft.notes || "")}</textarea></label><div class="photo-actions"><button type="button" class="photo-button" id="take-photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 10 3h4l2 2h5v16H3V5h5Z"/><circle cx="12" cy="13" r="4"/></svg>ADICIONAR FOTO</button><button type="button" class="photo-button" id="choose-photo">GALERIA</button></div><input type="file" id="camera-photo" accept="image/*" capture="environment" hidden><input type="file" id="gallery-photo" accept="image/*" hidden><div id="photo-preview">${photoHTML()}</div><p id="photo-status" role="status"></p><p class="error" id="form-error" role="alert"></p><button class="primary" id="save-occurrence" type="submit">SALVAR OCORRÊNCIA</button></form>`);
  app.innerHTML = header + content + (screen !== "menu" ? screen === "occurrence" && occurrenceReturn ? '<button class="secondary back-button" id="back-observation">VOLTAR</button>' : '<button class="secondary back-button" data-screen="menu">VOLTAR AO MENU</button>' : "") + `<div id="pending">${pendingHTML()}</div>`, document.querySelectorAll("[data-workflow]").forEach((button) => button.onclick = () => {
    contextNext = button.dataset.workflow, syncIssue || (message = ""), editId = null, screen = fixedContext && (contextNext === "transfer" || Object.hasOwn(fixedContext, "workFront")) ? contextNext : "context", render();
  }), document.querySelectorAll("[data-screen]").forEach((b) => b.onclick = () => {
    screen = b.dataset.screen, contextReturn = null, screen === "checklist-fleet" && !syncIssue && (message = ""), editId = null, render();
  });
  const homeSelection = document.querySelector('#change-home-context');
  if (homeSelection) homeSelection.onclick = () => { contextNext = 'menu'; contextReturn = null; screen = 'context'; render(); };
  const observationButton = document.querySelector("#open-observation");
  observationButton && (observationButton.onclick = () => {
    if (screen === "occurrence") {
      document.querySelector('#occurrence-form [name="notes"]')?.focus();
      return;
    }
    occurrenceReturn = { screen, editId }, editId = null, screen = "occurrence", render();
  });
  const backObservation = document.querySelector("#back-observation");
  backObservation && (backObservation.onclick = () => {
    ({ screen, editId } = occurrenceReturn), occurrenceReturn = null, render();
  });
  const editContext = document.querySelector("#edit-context");
  editContext && (editContext.onclick = () => {
    contextReturn = screen === "refuel" ? { screen, editId, mode, fleet: selected?.id } : null, contextNext = "methods", screen = "context", render();
  });
  const ctx = document.querySelector("#context-form");
  ctx && (ctx.oninput = () => {
    if (contextNext === "menu") return;
    draft.context = Object.fromEntries(new FormData(ctx)), saveDraft().catch(() => {
    });
  }, ctx.onsubmit = async (e) => {
    e.preventDefault();
    const button = ctx.querySelector("button"), error = ctx.querySelector("#context-error");
    button.disabled = !0, error.textContent = "";
    try {
      const next = { ...context, ...Object.fromEntries(new FormData(ctx)) };
      if (contextNext !== "transfer" && (next.workFront = String(next.workFront || "").trim(), next.workFront.length > 120))
        throw Error("Informe a frente de trabalho com até 120 caracteres.");
      if (!/^[0-9]{1,30}$/.test(next.localCode) || !/^[0-9]{1,30}$/.test(next.materialCode)) throw Error("Informe os códigos de local e material usando apenas números.");
      const remaining = { ...draft };
      if (contextNext !== "menu") delete remaining.context;
      await writeMeta({ [key("context")]: next, [key("draft")]: remaining }), context = { ...next }, fixedContext = { ...next }, draft = remaining, screen = contextReturn?.screen || contextNext, contextReturn && (editId = contextReturn.editId, mode = contextReturn.mode, selected = session.fleets.find((f) => f.id === contextReturn.fleet), contextReturn = null), render();
    } catch (failure) {
      error.textContent = failure.message || "Não foi possível salvar os códigos. Tente novamente.", button.disabled = !1;
    }
  }), bindChecklist();
  const qr = document.querySelector("#qr-method");
  qr && (qr.onclick = () => {
    mode = "recorder", editId = null, selected = null, screen = "scan", render();
  });
  const man = document.querySelector("#manual-method");
  man && (man.onclick = () => {
    mode = "manual", editId = null, selected = null, screen = "scan", render();
  });
  const scanButton = document.querySelector("#scan");
  scanButton && (scanButton.onclick = () => scan());
  const fleetCode = document.querySelector("#fleet-code");
  fleetCode && (fleetCode.onsubmit = (e) => {
    e.preventDefault(), choose(fleetCode.elements.fleet.value);
  });
  const refuel = document.querySelector("#refuel");
  refuel && (refuel.onsubmit = submit, refuel.oninput = (e) => {
    (e.target.hasAttribute("data-decimal") || e.target.hasAttribute("data-integer")) && !e.detail?.formatted && formatNumericInput(e.target, e), draft = { ...draft, ...Object.fromEntries(new FormData(refuel)) }, saveDraft().catch(() => {
    }), updateCalculated();
  }, updateCalculated());
  const transfer = document.querySelector("#transfer-form");
  transfer && (transfer.onsubmit = (e) => saveEvent(e, "transfer"), transfer.oninput = (e) => {
    (e.target.hasAttribute("data-decimal") || e.target.hasAttribute("data-integer")) && !e.detail?.formatted ? formatNumericInput(e.target, e) : e.target.name === "fleet" ? e.target.value = e.target.value.toUpperCase() : e.target.hasAttribute("data-decimal") || (e.target.value = e.target.value.replace(/\D/g, "")), draft.transfer = Object.fromEntries(new FormData(transfer)), saveDraft().catch(() => {
    }), updateCalculated();
  }, updateCalculated());
  const occurrence = document.querySelector("#occurrence-form");
  occurrence && (occurrence.onsubmit = (e) => saveEvent(e, "occurrence"), occurrence.oninput = () => {
    draft.notes = occurrence.elements.notes.value, saveDraft().catch(() => {
    });
  }, bindPhotoControls()), document.querySelectorAll("input[data-decimal],input[data-integer]").forEach((input) => input.onblur = () => {
    finishNumericInput(input), input.dispatchEvent(new CustomEvent("input", { bubbles: !0, detail: { formatted: !0 } }));
  }), document.querySelectorAll('input[inputmode="numeric"]:not([data-decimal]):not([data-integer])').forEach((input) => input.oninput = () => {
    input.value = input.value.replace(/\D/g, "");
  }), bindPending();
}
function photoHTML() {
  return isPhoto(draft.photo) ? `<img class="occurrence-photo" src="${esc(draft.photo)}" alt="FOTO ANEXADA À OCORRÊNCIA"><button type="button" class="photo-button" id="remove-photo">REMOVER FOTO</button>` : "";
}
function bindPhotoControls() {
  const camera = document.querySelector("#camera-photo"), gallery = document.querySelector("#gallery-photo");
  document.querySelector("#take-photo").onclick = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      camera.click();
      return;
    }
    try {
      const file = await captureOccurrencePhoto();
      file && await attach(file);
    } catch (error) {
      document.querySelector("#photo-status").textContent = error.message;
    }
  }, document.querySelector("#choose-photo").onclick = () => gallery.click();
  const preview = document.querySelector("#photo-preview"), bindRemove = () => {
    const remove = document.querySelector("#remove-photo");
    remove && (remove.onclick = async () => {
      delete draft.photo, await saveDraft(), preview.innerHTML = "", camera.value = "", gallery.value = "";
    });
  };
  bindRemove();
  async function attach(file) {
    photoBusy = !0;
    const buttons = [...document.querySelectorAll("button")].map((button) => ({ button, disabled: button.disabled }));
    buttons.forEach(({ button }) => button.disabled = !0);
    const status = document.querySelector("#photo-status");
    status.textContent = "PREPARANDO FOTO…";
    try {
      const photo = await preparePhoto(file), previous2 = draft.photo;
      draft.photo = photo;
      try {
        await saveDraft();
      } catch {
        throw draft.photo = previous2, Error("Não foi possível salvar a foto no celular. Libere espaço e tente novamente.");
      }
      preview.innerHTML = photoHTML(), bindRemove(), status.textContent = "FOTO ADICIONADA.";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      photoBusy = !1, buttons.forEach(({ button, disabled }) => button.disabled = disabled);
    }
  }
  for (const input of [camera, gallery]) input.onchange = async () => {
    const file = input.files[0];
    if (file)
      try {
        await attach(file);
      } finally {
        input.value = "";
      }
  };
}
function updateCalculated() {
  const base = recorderBase(session.locations || [], queue, context.localCode, context.materialCode, editId), result = document.querySelector("#calculated-liters");
  let liters = null;
  try {
    selected && screen === "refuel" && (liters = mode === "recorder" ? litersFromRecorder(base, parseNumber(document.querySelector('[name="recorderEnd"]').value)) : parseNumber(document.querySelector('[name="liters"]').value));
  } catch {
  }
  result && (result.textContent = liters === null ? "—" : num(liters) + " L");
  const warning = document.querySelector("#capacity-warning");
  if (warning) {
    const excessive = capacityWarning(selected, liters);
    warning.hidden = !excessive, warning.textContent = excessive ? "CONFIRA: " + num(liters) + " L ULTRAPASSA A CAPACIDADE CADASTRADA DE " + num(excessive.capacity) + " L." : "";
  }
  const transfer = document.querySelector("#transfer-form");
  if (transfer) {
    const closingBase = transferRecorderBase(session.locations || [], queue, context.localCode, context.materialCode, editId), closing = document.querySelector("#transfer-liters");
    try {
      const end = parseNumber(transfer.elements.recorderEnd.value);
      closing.textContent = closingBase !== null && end >= closingBase ? num(Math.round((end - closingBase) * 100) / 100) + " L" : "—";
    } catch {
      closing.textContent = "—";
    }
    const destination = transfer.elements.destination.value, value = destination ? transferRecorderBase(session.locations || [], queue, destination, context.materialCode, editId) : null;
    document.querySelector("#destination-base").textContent = destination ? value === null ? "SEM LEITURA INICIAL" : num(value) : "—";
  }
}
async function saveEvent(e, kind) {
  if (e.preventDefault(), photoBusy) return;
  const button = e.target.querySelector('[type="submit"]') || e.target.querySelector("button");
  button.disabled = !0;
  try {
    if (kind === "transfer" && requireFeature(session, "transfer"), kind === "occurrence" && !v1CanOccurrence()) throw Error("OCORRÊNCIA NÃO LIBERADA PARA SEU USUÁRIO.");
    const values = Object.fromEntries(new FormData(e.target)), old = editId ? queue.find((r) => r.id === editId) : null;
    if (kind === "transfer" && (delete values.fleet, old?.fleet && (values.fleet = old.fleet)), kind === "occurrence") {
      if (values.notes = String(values.notes || "").trim(), !values.notes && !isPhoto(draft.photo)) throw Error("Escreva uma observação ou adicione uma foto.");
      if (values.notes && values.notes.length < 3) throw Error("Escreva uma observação com pelo menos 3 caracteres.");
      values.notes || (values.notes = "FOTO ANEXADA");
    }
    if (kind === "transfer" && values.destination === context.localCode) throw Error("Informe um local diferente do atual.");
    const record = { id: editId || crypto.randomUUID(), kind, userId: session.user.id, operator: session.user.name, localCode: context.localCode, materialCode: context.materialCode, createdAt: old?.createdAt || (/* @__PURE__ */ new Date()).toISOString(), ...values };
    if (kind === "occurrence") {
      delete record.localCode, delete record.materialCode, delete record.fleet;
      for (const k of ["localCode", "materialCode", "fleet"]) old?.[k] && (record[k] = old[k]);
    }
    if (kind === "transfer") {
      if (record.transferVersion = 2, record.recorderStart = transferRecorderBase(session.locations || [], queue, context.localCode, context.materialCode, editId), record.recorderEnd = parseNumber(values.recorderEnd), record.recorderStart === null) throw Error("O local atual precisa de uma leitura inicial conferida pelo gestor.");
      if (record.recorderEnd < record.recorderStart) throw Error("O final da registradora não pode ser menor que a leitura anterior.");
      record.recorderLiters = Math.round((record.recorderEnd - record.recorderStart) * 100) / 100;
    }
    if (kind === "occurrence" && draft.photo) {
      if (!isPhoto(draft.photo)) throw Error("Remova a foto inválida e adicione novamente.");
      record.photo = draft.photo;
    }
    await enqueue(record), kind === "occurrence" && occurrenceReturn ? (delete draft.notes, delete draft.photo, delete draft.occurrenceFleet, delete draft.occurrenceLocalCode, delete draft.occurrenceMaterialCode, { screen, editId } = occurrenceReturn, occurrenceReturn = null) : (editId = null, draft = {}, screen = "menu"), await saveDraft(), message = "SALVO NO CELULAR. AGUARDANDO ENVIO.", render(), sync();
  } catch (error) {
    document.querySelector("#form-error").textContent = error.message, button.disabled = !1;
  }
}
function sameRecord(a, b) {
  if (a === b) return !0;
  if (!a || !b || typeof a != "object" || typeof b != "object") return !1;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => sameRecord(a[k], b[k]));
}
async function mirrorQueue() {
  return mirrorQueueV1();
}
document.addEventListener("click", (e) => {
  e.target.closest("button") && !e.target.closest("button").disabled && navigator.vibrate?.(25);
});
function checklistFormHTML() {
  const checklist = draft.checklist;
  if (!checklist?.questions?.length) return '<p class="error">PERGUNTAS NÃO DISPONÍVEIS.</p>';
  const fleet = session.fleets.find((f) => f.id === checklist.fleet);
  return `<form id="checklist-form"><h2>CHECKLIST · FROTA ${esc(checklist.fleet)}</h2><p>${esc(fleet?.name || "")}</p>${checklist.questions.map((q, index) => `<section class="checklist-question"><h3>${index + 1}. ${esc(q.text)}</h3><div class="checklist-choices">${Object.entries(checklistStatuses).map(([value, label]) => `<button type="button" class="checklist-choice ${value.toLowerCase()} ${checklist.answers?.[q.id] === value ? "selected" : ""}" data-question="${esc(q.id)}" data-answer="${value}" aria-pressed="${checklist.answers?.[q.id] === value}">${label}</button>`).join("")}</div></section>`).join("")}<p class="error" id="form-error" role="alert"></p><button class="primary" type="submit">ENVIAR CHECKLIST</button></form>`;
}
async function chooseChecklist(value) {
  if (requireFeature(session, "checklist"), !checklistEnabled(session)) throw Error("O checklist está desativado pelo gestor.");
  const id = String(value).trim().toUpperCase();
  if (!session.fleets.find((f) => f.id === id && f.active)) throw Error("Informe uma frota cadastrada.");
  if (draft.checklist?.fleet !== id || !draft.checklist?.questions?.length) {
    const template = (session.checklistTemplates || []).find((t) => t.fleet === id);
    if (!template?.questions?.length) throw Error("Esta frota não tem perguntas cadastradas. Peça ao gestor para configurar o checklist e conecte o app para atualizar.");
    draft.checklist = { fleet: id, templateVersion: template.version, questions: template.questions, answers: {} };
  }
  await saveDraft(), syncIssue || (message = ""), screen = "checklist-form", render();
}
function bindChecklist() {
  const fleetForm = document.querySelector("#checklist-fleet");
  if (fleetForm) {
    const error = document.querySelector("#form-error"), manualButton = document.querySelector("#checklist-manual");
    manualButton.onclick = () => {
      fleetForm.hidden = !1, manualButton.setAttribute("aria-expanded", "true"), error.textContent = "", fleetForm.elements.fleet.focus();
    }, fleetForm.onsubmit = async (event) => {
      event.preventDefault(), error.textContent = "";
      try {
        await chooseChecklist(fleetForm.elements.fleet.value);
      } catch (e) {
        error.textContent = e.message;
      }
    }, document.querySelector("#checklist-qr").onclick = async () => {
      error.textContent = "", await scan(async (id) => {
        fleetForm.elements.fleet.value = id, await chooseChecklist(id);
      }, error);
    };
  }
  const form = document.querySelector("#checklist-form");
  form && (form.querySelectorAll("[data-answer]").forEach((button) => button.onclick = async () => {
    document.querySelector("#form-error").textContent = "";
    const question = button.dataset.question;
    draft.checklist.answers[question] = button.dataset.answer, form.querySelectorAll('[data-question="' + question + '"]').forEach((choice) => {
      const selected2 = choice === button;
      choice.classList.toggle("selected", selected2), choice.setAttribute("aria-pressed", String(selected2));
    }), await saveDraft().catch(() => {
      document.querySelector("#form-error").textContent = "NÃO FOI POSSÍVEL SALVAR A RESPOSTA NO CELULAR. TENTE NOVAMENTE.";
    });
  }), form.onsubmit = async (event) => {
    event.preventDefault();
    const button = form.querySelector('[type="submit"]');
    button.disabled = !0;
    try {
      if (requireFeature(session, "checklist"), !checklistEnabled(session) && !queue.some((r) => r.id === editId && r.kind === "checklist")) throw Error("O checklist está desativado pelo gestor.");
      const checklist = draft.checklist, answers = checklistAnswers(checklist.questions, checklist.answers), old = queue.find((r) => r.id === editId);
      await enqueue({ id: editId || crypto.randomUUID(), kind: "checklist", userId: session.user.id, operator: session.user.name, fleet: checklist.fleet, templateVersion: checklist.templateVersion, questions: checklist.questions, answers, createdAt: old?.createdAt || (/* @__PURE__ */ new Date()).toISOString() }), delete draft.checklist, editId = null, await saveDraft(), screen = "menu", message = "CHECKLIST SALVO NO CELULAR. AGUARDANDO ENVIO.", render(), sync();
    } catch (error) {
      document.querySelector("#form-error").textContent = error.message, button.disabled = !1;
    }
  });
}
