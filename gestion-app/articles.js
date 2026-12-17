/* AD LUXE — Articles du site : ajouter / modifier un article (photos par couleur, tailles, stock)
   et publier sur ad-luxe.ma (dépôt GitHub ADIL0804/AD_LUXE, branche main). */
(() => {
  "use strict";
  const REPO = "ADIL0804/AD_LUXE";
  const BRANCH = "main";
  const CATALOG_PATH = "assets/products/nouvelle-collection/catalog.json";
  const API = "https://api.github.com/repos/" + REPO;
  const TOKEN_KEY = "adluxe-site-token";
  const MAX_W = 1200, MAX_H = 1800;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const e = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const slug = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "article";
  const rand = () => Math.random().toString(36).slice(2, 7);

  const state = {
    items: [],          // catalogue tel qu'enregistré dans catalog.json
    remoteSha: null,    // version du catalogue sur GitHub au chargement
    pending: new Map(), // chemin -> Blob (photos pas encore publiées)
    previews: new Map(),// chemin -> URL blob: pour l'aperçu
    dirty: false,
    editing: null,      // index de l'article modifié, ou -1 pour un nouveau
    draft: null
  };

  /* ---------- brouillon gardé sur l'appareil ----------
     Tout ce qui n'est pas encore publié (articles, photos, fiche ouverte) est gardé dans
     IndexedDB : on peut quitter l'app et revenir sans rien perdre. */
  const DRAFT_DB = "adluxe-articles", DRAFT_KEY = "draft";
  let draftDB = null, saveTimer = null;
  const openDraftDB = () => draftDB || (draftDB = new Promise((res, rej) => {
    if (!("indexedDB" in window)) return rej(new Error("no idb"));
    const r = indexedDB.open(DRAFT_DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  async function idb(mode, fn) {
    const d = await openDraftDB();
    return new Promise((res, rej) => {
      const tx = d.transaction("kv", mode), st = tx.objectStore("kv");
      let out; const q = fn(st); if (q) q.onsuccess = () => { out = q.result; };
      tx.oncomplete = () => res(out); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    });
  }
  function editSnapshot() {
    if ($("#view-edit").hidden || !state.draft) return null;
    return { editing: state.editing, draft: state.draft, fields: { name: $("#f-name").value, price: $("#f-price").value, old: $("#f-old").value, cat: $("#f-cat").value, desc: $("#f-desc").value, details: $("#f-details").value, sizes: $("#f-sizes").value, active: $("#f-active").checked } };
  }
  async function saveLocal() {
    clearTimeout(saveTimer); saveTimer = null;
    const edit = editSnapshot();
    try {
      if (!state.dirty && !edit) { await idb("readwrite", (st) => st.delete(DRAFT_KEY)); return true; }
      await idb("readwrite", (st) => st.put({ savedAt: Date.now(), dirty: state.dirty, items: state.items, remoteSha: state.remoteSha, pending: [...state.pending], edit: edit ? JSON.parse(JSON.stringify(edit)) : null }, DRAFT_KEY));
      return true;
    } catch (err) {
      toast("Attention : le brouillon n’a pas pu être gardé sur cet appareil.");
      return false;
    }
  }
  const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveLocal, 400); };
  const readLocal = () => idb("readonly", (st) => st.get(DRAFT_KEY)).catch(() => null);

  /* ---------- clé ---------- */
  let sessionToken = "";
  const token = () => sessionToken || (() => { try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; } })();
  const setToken = (t, remember) => {
    sessionToken = t;
    try { if (remember && t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch {}
  };

  async function gh(path, opts = {}) {
    const r = await fetch(path.startsWith("http") ? path : API + path, {
      ...opts,
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token(), "X-GitHub-Api-Version": "2022-11-28", ...(opts.body ? { "Content-Type": "application/json" } : {}) }
    });
    if (!r.ok) {
      let msg = r.status + "";
      try { msg = (await r.json()).message || msg; } catch {}
      const err = new Error(msg); err.status = r.status; throw err;
    }
    return r.status === 204 ? null : r.json();
  }

  const b64ToText = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  const textToB64 = (txt) => { const bytes = new TextEncoder().encode(txt); let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(bin); };
  const blobToB64 = (blob) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1]); fr.onerror = rej; fr.readAsDataURL(blob); });

  /* ---------- chargement ---------- */
  async function load() {
    status("Chargement…");
    const saved = await readLocal();
    if (saved && (saved.dirty || saved.edit)) {
      state.items = Array.isArray(saved.items) ? saved.items : [];
      state.remoteSha = saved.remoteSha || null;
      state.pending = new Map(saved.pending || []);
      state.previews = new Map([...state.pending].map(([p, b]) => [p, URL.createObjectURL(b)]));
      state.dirty = !!saved.dirty;
      renderList();
      status(`${state.items.length} article(s) · brouillon récupéré, pas encore publié`);
      if (saved.edit) restoreEdit(saved.edit);
      return;
    }
    try {
      if (token()) {
        const f = await gh(`/contents/${CATALOG_PATH}?ref=${BRANCH}`);
        state.remoteSha = f.sha;
        state.items = JSON.parse(b64ToText(f.content) || "[]");
      } else {
        const r = await fetch("../" + CATALOG_PATH, { cache: "no-cache" });
        state.items = r.ok ? await r.json() : [];
      }
      if (!Array.isArray(state.items)) state.items = [];
      status(token() ? `${state.items.length} article(s) · connecté au site` : `${state.items.length} article(s) · lecture seule : ajoutez la clé ⚙︎ pour publier`);
    } catch (err) {
      status("Impossible de lire le catalogue : " + (err.status === 401 ? "clé refusée par GitHub" : err.message));
    }
    renderList();
  }

  function status(t) { $("#status-line").textContent = t; }
  function toast(t) { const n = $("#toast"); n.textContent = t; n.classList.add("on"); clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove("on"), 2600); }
  const imgSrc = (path) => state.previews.get(path) || ".." + path;

  /* ---------- liste ---------- */
  function renderList() {
    const box = $("#list");
    if (!state.items.length) {
      box.innerHTML = `<div class="empty"><p>Aucun article sur le site pour l’instant.</p></div>`;
    } else {
      box.innerHTML = state.items.map((p, i) => {
        const vs = p.variants || [];
        const first = vs[0]?.images?.[0] || vs[0]?.image || "";
        const sizes = p.sizes || [];
        const outCount = vs.reduce((n, v) => n + (sizes.length ? sizes : ["Unique"]).filter((s) => !(Number(v.stock?.[s]) > 0)).length, 0);
        return `<article class="item${p.active === false ? " off" : ""}">
          ${first ? `<img src="${e(imgSrc(first))}" alt="">` : `<div class="noimg">?</div>`}
          <div class="info">
            <strong>${e(p.name)}</strong>
            <span>${p.price ? e(p.price) + " DH" : "Sans prix"} · ${vs.length} couleur(s)${sizes.length ? " · " + e(sizes.join(" ")) : ""}</span>
            <span class="${outCount ? "warn" : "ok"}">${p.active === false ? "Masqué du site" : outCount ? `❌ ${outCount} taille(s)/couleur épuisée(s)` : "✓ Tout en stock"}</span>
          </div>
          <div class="btns">
            <button type="button" class="ghost" data-stock="${i}">Stock</button>
            <button type="button" class="ghost" data-edit="${i}">Modifier</button>
          </div>
          <div class="stockgrid" id="sg-${i}" hidden></div>
        </article>`;
      }).join("");
    }
    $$("[data-edit]").forEach((b) => b.addEventListener("click", () => openEdit(Number(b.dataset.edit))));
    $$("[data-stock]").forEach((b) => b.addEventListener("click", () => toggleStock(Number(b.dataset.stock))));
    $("#publish-bar").hidden = !state.dirty;
    $("#pending-text").textContent = state.pending.size ? `Modifications non publiées · ${state.pending.size} photo(s)` : "Modifications non publiées";
  }

  /* stock rapide : ✓ / ❌ par couleur et taille */
  function toggleStock(i) {
    const grid = $("#sg-" + i);
    if (!grid.hidden) { grid.hidden = true; return; }
    const p = state.items[i];
    const sizes = p.sizes?.length ? p.sizes : ["Unique"];
    grid.innerHTML = `<table><thead><tr><th></th>${sizes.map((s) => `<th>${e(s)}</th>`).join("")}</tr></thead><tbody>${(p.variants || []).map((v, vi) => `<tr><th>${e(v.color)}</th>${sizes.map((s) => {
      const q = Number(v.stock?.[s]) || 0;
      return `<td><input type="number" min="0" inputmode="numeric" value="${q}" data-v="${vi}" data-s="${e(s)}" aria-label="${e(v.color)} ${e(s)}" class="${q > 0 ? "" : "out"}"></td>`;
    }).join("")}</tr>`).join("")}</tbody></table><p class="muted">0 = épuisé (❌ sur le site).</p>`;
    grid.hidden = false;
    $$("input", grid).forEach((inp) => inp.addEventListener("change", () => {
      const v = p.variants[Number(inp.dataset.v)];
      v.stock = v.stock || {};
      v.stock[inp.dataset.s] = Math.max(0, parseInt(inp.value, 10) || 0);
      inp.classList.toggle("out", !(v.stock[inp.dataset.s] > 0));
      markDirty();
    }));
  }

  function markDirty() { state.dirty = true; saveSoon(); $("#publish-bar").hidden = false; $("#pending-text").textContent = state.pending.size ? `Modifications non publiées · ${state.pending.size} photo(s)` : "Modifications non publiées"; }

  function restoreEdit(snap) {
    openEdit(snap.editing, snap.draft);
    const f = snap.fields || {};
    $("#f-name").value = f.name ?? ""; $("#f-price").value = f.price ?? ""; $("#f-old").value = f.old ?? "";
    if (f.cat) $("#f-cat").value = f.cat;
    $("#f-desc").value = f.desc ?? ""; $("#f-details").value = f.details ?? ""; $("#f-sizes").value = f.sizes ?? "";
    $("#f-active").checked = f.active !== false;
    renderColors();
    toast("Fiche en cours récupérée.");
  }

  async function discardDraft() {
    if (!confirm("Effacer les modifications non publiées et revenir au catalogue du site ?")) return;
    state.pending.clear(); state.previews.clear(); state.dirty = false; state.draft = null;
    $("#view-edit").hidden = true; $("#view-list").hidden = false;
    try { await idb("readwrite", (st) => st.delete(DRAFT_KEY)); } catch {}
    load();
  }

  /* ---------- édition ---------- */
  function openEdit(i, keepDraft) {
    state.editing = i;
    const src = i >= 0 ? state.items[i] : { name: "", price: "", category: "vestes", description: "", details: [], sizes: ["S", "M", "L", "XL"], variants: [], active: true };
    state.draft = keepDraft || JSON.parse(JSON.stringify(src));
    if (!state.draft.variants.length) state.draft.variants.push({ color: "", hex: "#cccccc", images: [], stock: {} });
    state.draft.variants.forEach((v) => { if (!v.images?.length && v.image) v.images = [v.image]; v.images = v.images || []; });
    $("#edit-title").textContent = i >= 0 ? "Modifier l’article" : "Nouvel article";
    $("#f-name").value = src.name || "";
    $("#f-price").value = src.price || "";
    $("#f-old").value = src.oldPrice || "";
    $("#f-cat").value = src.category || "vestes";
    $("#f-desc").value = src.description || "";
    $("#f-details").value = (src.details || []).join("\n");
    $("#f-sizes").value = (src.sizes || []).join(" ");
    $("#f-active").checked = src.active !== false;
    $("#btn-delete").hidden = i < 0;
    renderColors();
    $("#view-list").hidden = true;
    $("#view-edit").hidden = false;
    scrollTo(0, 0);
  }

  const draftSizes = () => $("#f-sizes").value.split(/[\s,;/]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);

  function renderColors() {
    const sizes = draftSizes();
    const list = sizes.length ? sizes : ["Unique"];
    $("#colors").innerHTML = state.draft.variants.map((v, vi) => `<div class="card color" data-vi="${vi}">
      <div class="color-head">
        <input type="color" value="${e(v.hex || "#cccccc")}" data-hex aria-label="Teinte de la couleur">
        <input data-cname value="${e(v.color)}" placeholder="Nom de la couleur (ex. Noir)" aria-label="Nom de la couleur">
        <button type="button" class="ghost danger" data-del-color aria-label="Retirer cette couleur">×</button>
      </div>
      <div class="photos">
        ${v.images.map((src, ii) => `<figure><img src="${e(imgSrc(src))}" alt="Photo ${ii + 1}">
          <div class="ph-btns"><button type="button" data-left="${ii}" aria-label="Avancer">‹</button><button type="button" data-rm="${ii}" aria-label="Retirer">×</button><button type="button" data-right="${ii}" aria-label="Reculer">›</button></div>
          ${ii === 0 ? '<span class="main">Principale</span>' : ""}</figure>`).join("")}
        <label class="add-photo">+ Photos<input type="file" accept="image/*" multiple data-files hidden></label>
      </div>
      <div class="stockrow">${list.map((s) => {
        const q = v.stock?.[s] ?? 5;
        return `<label class="${Number(q) > 0 ? "" : "out"}"><span>${e(s)}</span><input type="number" min="0" inputmode="numeric" value="${e(q)}" data-size="${e(s)}"></label>`;
      }).join("")}</div>
    </div>`).join("");

    $$(".color").forEach((box) => {
      const v = state.draft.variants[Number(box.dataset.vi)];
      $("[data-hex]", box).addEventListener("input", (ev) => { v.hex = ev.target.value; });
      $("[data-cname]", box).addEventListener("input", (ev) => { v.color = ev.target.value.trim(); });
      $("[data-del-color]", box).addEventListener("click", () => { if (state.draft.variants.length > 1 || confirm("Retirer la dernière couleur ?")) { state.draft.variants.splice(Number(box.dataset.vi), 1); renderColors(); } });
      $$("[data-size]", box).forEach((inp) => inp.addEventListener("input", () => { v.stock = v.stock || {}; v.stock[inp.dataset.size] = Math.max(0, parseInt(inp.value, 10) || 0); inp.parentElement.classList.toggle("out", !(v.stock[inp.dataset.size] > 0)); }));
      $$("[data-left]", box).forEach((b) => b.addEventListener("click", () => { const i = Number(b.dataset.left); if (i > 0) { [v.images[i - 1], v.images[i]] = [v.images[i], v.images[i - 1]]; renderColors(); } }));
      $$("[data-right]", box).forEach((b) => b.addEventListener("click", () => { const i = Number(b.dataset.right); if (i < v.images.length - 1) { [v.images[i + 1], v.images[i]] = [v.images[i], v.images[i + 1]]; renderColors(); } }));
      $$("[data-rm]", box).forEach((b) => b.addEventListener("click", () => { v.images.splice(Number(b.dataset.rm), 1); renderColors(); }));
      $("[data-files]", box).addEventListener("change", async (ev) => {
        const files = [...ev.target.files];
        if (!files.length) return;
        toast("Préparation des photos…");
        const id = slug($("#f-name").value || "article");
        for (const f of files) {
          try {
            const { blob, ext } = await shrink(f);
            const path = `/assets/products/articles/${id}/${slug(v.color || "couleur")}-${rand()}.${ext}`;
            state.pending.set(path, blob);
            state.previews.set(path, URL.createObjectURL(blob));
            v.images.push(path);
          } catch { toast("Une photo n’a pas pu être lue : " + f.name); }
        }
        renderColors();
        saveSoon();
      });
    });
  }

  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, MAX_W / bmp.width, MAX_H / bmp.height);
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    let blob = await new Promise((r) => c.toBlob(r, "image/webp", 0.85));
    if (blob && blob.type === "image/webp") return { blob, ext: "webp" };
    blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.88));
    return { blob, ext: "jpg" };
  }

  function saveDraft(ev) {
    ev.preventDefault();
    const name = $("#f-name").value.trim();
    if (!name) { toast("Écrivez le nom de l’article."); $("#f-name").focus(); return; }
    const sizes = draftSizes();
    const variants = state.draft.variants.map((v) => {
      const stock = {};
      (sizes.length ? sizes : ["Unique"]).forEach((s) => { stock[s] = Math.max(0, parseInt(v.stock?.[s] ?? 5, 10) || 0); });
      return { color: v.color || "Unique", hex: v.hex || "", image: v.images[0] || "", images: v.images, stock };
    }).filter((v) => v.images.length);
    if (!variants.length) { toast("Ajoutez au moins une photo."); return; }
    const old = state.editing >= 0 ? state.items[state.editing] : null;
    let id = old?.id || slug(name);
    if (!old) { const base = id; let n = 2; while (state.items.some((p) => p.id === id)) id = `${base}-${n++}`; }
    const item = {
      id, name,
      price: Number($("#f-price").value) || 0,
      ...(Number($("#f-old").value) > 0 ? { oldPrice: Number($("#f-old").value) } : {}),
      category: $("#f-cat").value,
      description: $("#f-desc").value.trim(),
      details: $("#f-details").value.split("\n").map((s) => s.trim()).filter(Boolean),
      sizes, variants,
      ...($("#f-active").checked ? {} : { active: false })
    };
    if (old) state.items[state.editing] = item; else state.items.unshift(item);
    state.dirty = true;
    closeEdit();
    saveLocal();
    toast("Gardé sur cet appareil. Appuyez sur « Publier sur le site » pour le mettre en ligne.");
  }

  function closeEdit() { $("#view-edit").hidden = true; $("#view-list").hidden = false; state.draft = null; renderList(); saveSoon(); }

  /* ---------- publication (un seul envoi sur GitHub) ---------- */
  async function publish() {
    if (!token()) { openSettings(); toast("Ajoutez d’abord la clé GitHub."); return; }
    const btn = $("#btn-publish");
    btn.disabled = true;
    try {
      btn.textContent = "Vérification…";
      if (state.remoteSha) {
        const now = await gh(`/contents/${CATALOG_PATH}?ref=${BRANCH}`);
        if (now.sha !== state.remoteSha && !confirm("Le catalogue a changé sur le site depuis l’ouverture de l’app. Publier quand même vos changements par-dessus ?")) throw new Error("Publication annulée");
      }
      // ne garder que les photos encore utilisées
      const used = new Set(state.items.flatMap((p) => (p.variants || []).flatMap((v) => v.images || [v.image])));
      const ref = await gh(`/git/ref/heads/${BRANCH}`);
      const head = await gh(`/git/commits/${ref.object.sha}`);
      const tree = [];
      let n = 0;
      for (const [path, blob] of state.pending) {
        if (!used.has(path)) continue;
        btn.textContent = `Envoi des photos ${++n}…`;
        const b = await gh("/git/blobs", { method: "POST", body: JSON.stringify({ content: await blobToB64(blob), encoding: "base64" }) });
        tree.push({ path: path.replace(/^\//, ""), mode: "100644", type: "blob", sha: b.sha });
      }
      btn.textContent = "Mise à jour du catalogue…";
      const cat = await gh("/git/blobs", { method: "POST", body: JSON.stringify({ content: textToB64(JSON.stringify(state.items, null, 2) + "\n"), encoding: "base64" }) });
      tree.push({ path: CATALOG_PATH, mode: "100644", type: "blob", sha: cat.sha });
      const t = await gh("/git/trees", { method: "POST", body: JSON.stringify({ base_tree: head.tree.sha, tree }) });
      const c = await gh("/git/commits", { method: "POST", body: JSON.stringify({ message: "Articles : mise à jour depuis l’app de gestion", tree: t.sha, parents: [ref.object.sha] }) });
      await gh(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: c.sha }) });
      state.pending.clear();
      state.dirty = false;
      await saveLocal();
      const f = await gh(`/contents/${CATALOG_PATH}?ref=${BRANCH}`).catch(() => null);
      state.remoteSha = f?.sha || null;
      renderList();
      toast("Publié ✓ Le site se met à jour dans quelques minutes.");
      status(`${state.items.length} article(s) · publié à ${new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`);
    } catch (err) {
      toast(err.status === 401 || err.status === 403 ? "GitHub a refusé la clé (droits « Contents » manquants ?)" : "Échec : " + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "Publier sur le site";
    }
  }

  /* ---------- réglages ---------- */
  function openSettings() {
    $("#s-token").value = token();
    $("#s-state").textContent = token() ? "Une clé est enregistrée." : "Aucune clé : lecture seule.";
    $("#dlg-settings").showModal();
  }

  function init() {
    $("#btn-new").addEventListener("click", () => openEdit(-1));
    $("#btn-cancel").addEventListener("click", closeEdit);
    $("#form").addEventListener("submit", saveDraft);
    $("#f-sizes").addEventListener("change", renderColors);
    $("#btn-add-color").addEventListener("click", () => { state.draft.variants.push({ color: "", hex: "#cccccc", images: [], stock: {} }); renderColors(); });
    $("#btn-delete").addEventListener("click", () => {
      if (!confirm("Supprimer cet article du site ?")) return;
      state.items.splice(state.editing, 1); markDirty(); closeEdit();
    });
    $("#btn-publish").addEventListener("click", publish);
    $("#btn-settings").addEventListener("click", openSettings);
    $("#s-save").addEventListener("click", () => { setToken($("#s-token").value.trim(), $("#s-remember").checked); $("#dlg-settings").close(); if (!state.dirty) load(); else toast("Clé enregistrée."); });
    $("#s-clear").addEventListener("click", () => { setToken("", false); $("#s-token").value = ""; $("#s-state").textContent = "Clé oubliée sur cet appareil."; });
    $("#btn-discard").addEventListener("click", discardDraft);
    $("#form").addEventListener("input", saveSoon);
    $("#form").addEventListener("change", saveSoon);
    $("#colors").addEventListener("click", () => setTimeout(saveSoon, 0));
    // iPhone : l'app installée ne prévient pas quand on la quitte, on garde tout dès qu'elle passe en arrière-plan
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveLocal(); });
    addEventListener("pagehide", () => saveLocal());
    addEventListener("beforeunload", (ev) => { saveLocal(); if (state.dirty) { ev.preventDefault(); ev.returnValue = ""; } });
    load();
  }

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init, { once: true }) : init();
})();
