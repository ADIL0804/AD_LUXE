/* AD_LUXE — fiche produit : galerie par couleur, tailles, stock (❌ épuisé). */
(() => {
  "use strict";
  const WA = "https://wa.me/212644162453?text=";
  const CART_KEY = "adluxe_cart";
  const SITE = "https://ad-luxe.ma";
  const e = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const params = new URLSearchParams(location.search);
  const C = () => window.ADLUXE_CATALOG;

  let p = null;
  let variant = null;
  let size = "";
  let index = 0;

  const main = () => document.getElementById("contenu");
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const hasSizes = () => p.sizes.length > 0;
  const sizeKey = () => (hasSizes() ? size : "Unique");
  const canOrder = () => variant && C().colorAvailable(variant) && (!hasSizes() || (size && C().sizeAvailable(variant, size)));

  function track(name, extra = {}) {
    window.gtag?.("event", name, {
      currency: "MAD", value: p.price,
      items: [{ item_id: p.id, item_name: p.name, item_brand: "AD_LUXE", item_category: p.category, item_variant: [variant?.color, size].filter(Boolean).join(" · "), price: p.price, quantity: 1 }],
      ...extra
    });
  }

  function notFound() {
    document.title = "Article introuvable | AD_LUXE";
    main().innerHTML = `<div class="container fp-empty"><span>✦</span><h1>Article introuvable</h1><p>Cet article n’est plus en ligne ou le lien est incomplet.</p><a class="btn" href="/#produit">Voir la boutique</a></div>`;
  }

  /* ---------- galerie ---------- */
  function galleryHTML() {
    const imgs = variant.images;
    return `
      <div class="fp-gallery" aria-roledescription="carrousel" aria-label="Photos ${e(p.name)}">
        <div class="fp-track" data-track tabindex="0">
          ${imgs.map((src, i) => `<figure class="fp-slide"><img src="${e(src)}" alt="${e(p.name)} — ${e(variant.color)} — photo ${i + 1}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" data-zoom="${i}"></figure>`).join("")}
        </div>
        ${imgs.length > 1 ? `
          <button class="fp-arrow fp-prev" type="button" data-step="-1" aria-label="Photo précédente">‹</button>
          <button class="fp-arrow fp-next" type="button" data-step="1" aria-label="Photo suivante">›</button>
          <p class="fp-counter" aria-live="polite"><span data-counter>1</span> / ${imgs.length}</p>` : ""}
        ${C().colorAvailable(variant) ? "" : `<p class="fp-soldout-ribbon">Épuisé</p>`}
      </div>
      ${imgs.length > 1 ? `<div class="fp-thumbs" role="tablist" aria-label="Choisir une photo">
        ${imgs.map((src, i) => `<button class="fp-thumb${i === 0 ? " is-active" : ""}" type="button" role="tab" aria-selected="${i === 0}" data-goto="${i}" aria-label="Photo ${i + 1}"><img src="${e(src)}" alt="" loading="lazy" decoding="async"></button>`).join("")}
      </div>` : ""}`;
  }

  function goTo(i, smooth = true) {
    const track = $("[data-track]");
    if (!track) return;
    const n = variant.images.length;
    index = Math.max(0, Math.min(n - 1, i));
    track.scrollTo({ left: index * track.clientWidth, behavior: smooth ? "smooth" : "auto" });
    syncDots();
  }

  function syncDots() {
    const counter = $("[data-counter]");
    if (counter) counter.textContent = String(index + 1);
    $$(".fp-thumb").forEach((b, i) => { b.classList.toggle("is-active", i === index); b.setAttribute("aria-selected", String(i === index)); });
    $(".fp-thumb.is-active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function bindGallery() {
    const track = $("[data-track]");
    if (!track) return;
    let raf = 0;
    track.addEventListener("scroll", () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
        if (i !== index) { index = i; syncDots(); }
      });
    }, { passive: true });
    track.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight") { ev.preventDefault(); goTo(index + 1); }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); goTo(index - 1); }
    });
    $$("[data-step]").forEach((b) => b.addEventListener("click", () => goTo(index + Number(b.dataset.step))));
    $$("[data-goto]").forEach((b) => b.addEventListener("click", () => goTo(Number(b.dataset.goto))));
    $$("[data-zoom]").forEach((img) => img.addEventListener("click", () => openZoom(Number(img.dataset.zoom))));
  }

  function renderGallery() {
    const media = $(".fp-media");
    if (!media) return;
    index = 0;
    media.innerHTML = galleryHTML();
    bindGallery();
  }

  /* ---------- zoom plein écran ---------- */
  function openZoom(start) {
    const box = document.createElement("div");
    box.className = "fp-zoom";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Photo en grand");
    box.innerHTML = `<button class="fp-zoom-close" type="button" aria-label="Fermer">×</button>
      <div class="fp-zoom-track" tabindex="0">${variant.images.map((src, i) => `<figure><img src="${e(src)}" alt="${e(p.name)} — ${e(variant.color)} — photo ${i + 1}" decoding="async"></figure>`).join("")}</div>`;
    const back = document.activeElement;
    document.body.append(box);
    document.body.classList.add("fp-noscroll");
    const zt = $(".fp-zoom-track", box);
    requestAnimationFrame(() => { zt.scrollLeft = start * zt.clientWidth; zt.focus(); });
    const close = () => { box.remove(); document.body.classList.remove("fp-noscroll"); document.removeEventListener("keydown", onKey); back?.focus?.(); };
    const onKey = (ev) => {
      if (ev.key === "Escape") close();
      if (ev.key === "ArrowRight") zt.scrollBy({ left: zt.clientWidth, behavior: "smooth" });
      if (ev.key === "ArrowLeft") zt.scrollBy({ left: -zt.clientWidth, behavior: "smooth" });
    };
    $(".fp-zoom-close", box).addEventListener("click", close);
    document.addEventListener("keydown", onKey);
  }

  /* ---------- couleurs & tailles ---------- */
  function colorsHTML() {
    return p.variants.map((v) => {
      const out = !C().colorAvailable(v);
      const active = v === variant;
      return `<button class="fp-swatch${active ? " is-active" : ""}${out ? " is-out" : ""}" type="button" data-color="${e(v.color)}" aria-pressed="${active}" ${out ? 'disabled aria-disabled="true"' : ""} aria-label="${e(v.color)}${out ? " — épuisée" : ""}" title="${e(v.color)}${out ? " (épuisée)" : ""}">
        <span class="fp-swatch-dot" data-hex="${e(v.hex)}">${v.hex ? "" : `<img src="${e(v.image)}" alt="" loading="lazy">`}</span>
        ${out ? '<span class="fp-x" aria-hidden="true">❌</span>' : ""}
      </button>`;
    }).join("");
  }

  function sizesHTML() {
    return p.sizes.map((s) => {
      const out = !C().sizeAvailable(variant, s);
      const active = s === size;
      return `<button class="fp-size${active ? " is-active" : ""}${out ? " is-out" : ""}" type="button" data-size="${e(s)}" aria-pressed="${active}" ${out ? 'disabled aria-disabled="true"' : ""} aria-label="Taille ${e(s)}${out ? " — épuisée" : ""}">
        <span>${e(s)}</span>${out ? '<span class="fp-x" aria-hidden="true">❌</span>' : ""}
      </button>`;
    }).join("");
  }

  function paintHex() {
    $$(".fp-swatch-dot[data-hex]").forEach((dot) => { if (dot.dataset.hex) dot.style.background = dot.dataset.hex; });
  }

  function stockLine() {
    if (!C().colorAvailable(variant)) return { text: `❌ ${variant.color} épuisée`, tone: "out" };
    if (hasSizes() && !size) {
      const left = p.sizes.filter((s) => C().sizeAvailable(variant, s));
      return { text: `✓ Disponible en ${left.join(", ")}`, tone: "ok" };
    }
    const q = variant.stock[sizeKey()] || 0;
    if (q <= 0) return { text: `❌ Taille ${size} épuisée dans cette couleur`, tone: "out" };
    if (q <= 2) return { text: `Plus que ${q} pièce${q > 1 ? "s" : ""}${hasSizes() ? " en " + size : ""}`, tone: "low" };
    return { text: "✓ En stock", tone: "ok" };
  }

  function syncChoices() {
    const colors = $("[data-colors]");
    if (colors) { colors.innerHTML = colorsHTML(); paintHex(); }
    const sizes = $("[data-sizes]");
    if (sizes) sizes.innerHTML = sizesHTML();
    $$("[data-color]").forEach((b) => b.addEventListener("click", () => selectColor(b.dataset.color)));
    $$("[data-size]").forEach((b) => b.addEventListener("click", () => selectSize(b.dataset.size)));
    $("[data-color-name]")?.replaceChildren(variant.color);
    $("[data-size-name]")?.replaceChildren(size || "à choisir");
    const line = stockLine();
    const st = $("[data-stock]");
    if (st) { st.textContent = line.text; st.dataset.tone = line.tone; }
    const ok = canOrder();
    const soldOut = !C().colorAvailable(variant) || (hasSizes() && size && !C().sizeAvailable(variant, size));
    $$("[data-add]").forEach((b) => { b.textContent = soldOut ? "Épuisé" : "Ajouter au panier"; b.classList.toggle("is-disabled", soldOut); b.setAttribute("aria-disabled", String(soldOut)); });
    const wa = $("[data-wa]");
    if (wa) {
      wa.href = WA + encodeURIComponent(waMessage());
      wa.textContent = soldOut ? "Me prévenir sur WhatsApp" : "Commander sur WhatsApp";
    }
    $("[data-hint]")?.toggleAttribute("hidden", ok || soldOut || !hasSizes());
    const url = new URL(location.href);
    url.searchParams.set("couleur", variant.color);
    if (size) url.searchParams.set("taille", size); else url.searchParams.delete("taille");
    try { history.replaceState(null, "", url); } catch {}
  }

  function waMessage() {
    const out = !C().colorAvailable(variant) || (hasSizes() && size && !C().sizeAvailable(variant, size));
    const lines = [!out ? `Bonjour AD_LUXE, je souhaite commander : ${p.name}.` : `Bonjour AD_LUXE, prévenez-moi quand cet article revient : ${p.name}.`, "", `Couleur : ${variant.color}`];
    if (hasSizes()) lines.push(`Taille : ${size || "À préciser"}`);
    lines.push(`Prix : ${p.price} DH`, `Lien : ${SITE}/produit.html?id=${encodeURIComponent(p.id)}`, "", "Nom : ", "Ville : ", "Adresse : ", "Téléphone : ");
    return lines.join("\n");
  }

  function selectColor(color) {
    const v = p.variants.find((x) => x.color === color);
    if (!v || v === variant) return;
    variant = v;
    if (size && !C().sizeAvailable(variant, size)) size = "";
    renderGallery();
    syncChoices();
    window.gtag?.("event", "select_item", { item_id: p.id, item_name: p.name, item_variant: color });
  }

  function selectSize(s) {
    if (!C().sizeAvailable(variant, s)) return;
    size = s;
    syncChoices();
  }

  function addToCart(ev) {
    if (!canOrder()) {
      ev?.preventDefault();
      if (hasSizes() && !size && C().colorAvailable(variant)) {
        const hint = $("[data-hint]");
        hint?.removeAttribute("hidden");
        $("[data-sizes]")?.classList.add("fp-shake");
        setTimeout(() => $("[data-sizes]")?.classList.remove("fp-shake"), 500);
        $("[data-sizes]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }
    let cart = [];
    try { const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); if (Array.isArray(saved)) cart = saved; } catch {}
    const found = cart.find((i) => i?.id === p.id && (i.color || "") === variant.color && (i.size || "") === size);
    const max = variant.stock[sizeKey()] || 99;
    if (found) found.qty = Math.min(max, (parseInt(found.qty, 10) || 1) + 1);
    else cart.push({ id: p.id, name: p.name, price: p.price, image: variant.image, color: variant.color, size, qty: 1 });
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
    track("add_to_cart");
    window.dispatchEvent(new Event("adluxe:cart-changed"));
    $$("[data-add]").forEach((b) => { b.textContent = "✓ Ajouté"; setTimeout(() => syncChoices(), 1300); });
    window.ADLUXE_CART?.open?.();
  }

  /* ---------- page ---------- */
  function seo() {
    const url = `${SITE}/produit.html?id=${encodeURIComponent(p.id)}`;
    document.title = `${p.name} | AD_LUXE`;
    const set = (sel, attr, val) => { const n = $(sel); if (n) n.setAttribute(attr, val); };
    set('meta[name="description"]', "content", (p.description || `${p.name} — AD_LUXE, mode femme au Maroc.`).slice(0, 160));
    set('meta[property="og:title"]', "content", `${p.name} | AD_LUXE`);
    set('meta[property="og:image"]', "content", SITE + p.image);
    const canon = document.createElement("link"); canon.rel = "canonical"; canon.href = url; document.head.append(canon);
    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.id, brand: { "@type": "Brand", name: "AD_LUXE" },
      category: p.category, description: p.description, image: [...new Set(p.variants.flatMap((v) => v.images))].map((src) => SITE + src),
      offers: { "@type": "Offer", url, priceCurrency: "MAD", price: p.price, itemCondition: "https://schema.org/NewCondition", availability: C().productAvailable(p) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" }
    });
    document.head.append(ld);
  }

  function render() {
    const cat = p.category ? p.category.charAt(0).toUpperCase() + p.category.slice(1) : "Collection";
    main().innerHTML = `<div class="container">
      <nav class="fp-crumbs" aria-label="Fil d’Ariane"><a href="/">Accueil</a><span>/</span><a href="/#produit">Boutique</a><span>/</span><span>${e(p.name)}</span></nav>
      <article class="fp-shell">
        <div class="fp-media"></div>
        <div class="fp-info">
          <p class="fp-kicker">${e(cat)} · AD_LUXE</p>
          <h1 class="fp-title">${e(p.name)}</h1>
          <p class="fp-price">${p.price ? `${p.price} DH` : "Prix sur demande"}${p.oldPrice > p.price ? ` <s>${p.oldPrice} DH</s>` : ""}</p>
          <p class="fp-stock" data-stock role="status"></p>

          <section class="fp-block" aria-labelledby="fp-color-title">
            <h2 id="fp-color-title">Couleur : <span data-color-name></span></h2>
            <div class="fp-swatches" data-colors></div>
          </section>

          ${hasSizes() ? `<section class="fp-block" aria-labelledby="fp-size-title">
            <h2 id="fp-size-title">Taille : <span data-size-name></span></h2>
            <div class="fp-sizes" data-sizes></div>
            <p class="fp-hint" data-hint hidden>Choisissez votre taille pour continuer.</p>
          </section>` : ""}

          <div class="fp-cta">
            <button class="btn fp-add" type="button" data-add>Ajouter au panier</button>
            <a class="btn btn-outline fp-wa" data-wa target="_blank" rel="noopener noreferrer">Commander sur WhatsApp</a>
          </div>

          ${p.description ? `<section class="fp-block"><h2>Description</h2><p class="fp-desc">${e(p.description)}</p>${p.details.length ? `<ul class="fp-details">${p.details.map((d) => `<li>${e(d)}</li>`).join("")}</ul>` : ""}</section>` : ""}

          <div class="fp-facts">
            <div><strong>Casablanca</strong><span>20 DH · 24h</span></div>
            <div><strong>Autres villes</strong><span>35 DH · 48–72h</span></div>
            <div><strong>Paiement</strong><span>À la réception</span></div>
            <div><strong>Échange</strong><span>Sous 48h</span></div>
          </div>
        </div>
      </article>
    </div>
    <div class="fp-sticky" aria-hidden="false">
      <div><strong>${e(p.name)}</strong><span>${p.price ? p.price + " DH" : ""}</span></div>
      <button class="btn" type="button" data-add>Ajouter au panier</button>
    </div>`;
    renderGallery();
    syncChoices();
    $$("[data-add]").forEach((b) => b.addEventListener("click", addToCart));
    $("[data-wa]")?.addEventListener("click", (ev) => {
      if (hasSizes() && !size && C().colorAvailable(variant)) { addToCart(ev); return; }
      track("begin_checkout", { checkout_type: "product_page" });
    });
    const sticky = $(".fp-sticky");
    const cta = $(".fp-cta");
    if (sticky && cta && "IntersectionObserver" in window) {
      new IntersectionObserver(([en]) => sticky.classList.toggle("is-shown", !en.isIntersecting && en.boundingClientRect.top < 0)).observe(cta);
    }
  }

  async function init() {
    await C().load();
    p = C().byId.get(params.get("id") || document.body.dataset.defaultId || "") || null;
    if (!p) return notFound();
    const wanted = params.get("couleur");
    variant = p.variants.find((v) => v.color === wanted) || p.variants.find((v) => C().colorAvailable(v)) || p.variants[0];
    const wantedSize = params.get("taille");
    if (wantedSize && C().sizeAvailable(variant, wantedSize)) size = wantedSize;
    const avail = p.sizes.filter((s) => C().sizeAvailable(variant, s));
    if (!size && avail.length === 1) size = avail[0];
    seo();
    render();
    track("view_item");
  }

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init, { once: true }) : init();
})();
