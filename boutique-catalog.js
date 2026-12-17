/* AD_LUXE — cartes articles sur l'accueil et le catalogue, lues depuis catalog.json */
(() => {
  "use strict";
  const e = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

  function card(p, C) {
    const first = p.variants.find((v) => C.colorAvailable(v)) || p.variants[0];
    const out = !C.productAvailable(p);
    const url = `/produit.html?id=${encodeURIComponent(p.id)}`;
    const sizes = p.sizes.map((s) => (p.variants.some((v) => C.sizeAvailable(v, s)) ? e(s) : `<s>${e(s)}</s>`)).join(" · ");
    return `<article class="adl-card" data-product-id="${e(p.id)}" data-name="${e(p.name)}" data-price="${p.price}" data-category="${e(p.category)}">
      <a class="adl-card-media" href="${url}" tabindex="-1" aria-hidden="true">
        <img src="${e(first.images[0])}" alt="" loading="lazy" decoding="async">
        ${first.images[1] ? `<img src="${e(first.images[1])}" alt="" loading="lazy" decoding="async">` : ""}
        ${out ? '<span class="adl-card-badge">Épuisé</span>' : ""}
      </a>
      <div class="adl-card-body">
        <h3 class="adl-card-name"><a href="${url}">${e(p.name)}</a></h3>
        <p class="adl-card-price">${p.price ? p.price + " DH" : "Prix sur demande"}</p>
        ${p.variants.length > 1 ? `<ul class="adl-card-dots" aria-label="${p.variants.length} couleurs">${p.variants.map((v) => `<li data-hex="${e(v.hex)}" class="${C.colorAvailable(v) ? "" : "is-out"}" title="${e(v.color)}${C.colorAvailable(v) ? "" : " (épuisée)"}"></li>`).join("")}</ul>` : ""}
        ${sizes ? `<p class="adl-card-sizes">${sizes}</p>` : ""}
      </div>
    </article>`;
  }

  async function init() {
    const C = window.ADLUXE_CATALOG;
    if (!C) return;
    const home = document.querySelector("#produit .product-list");
    const catalog = document.querySelector(".adluxe-seo-catalog");
    if (!home && !catalog) return;
    const items = await C.load();
    if (!items.length) return;
    const html = items.map((p) => card(p, C)).join("");
    [home, catalog].filter(Boolean).forEach((box) => {
      box.classList.add("adl-grid");
      box.innerHTML = html;
    });
    document.querySelectorAll(".adl-card-dots li[data-hex]").forEach((li) => { if (li.dataset.hex) li.style.background = li.dataset.hex; });
    const empty = document.getElementById("adluxe-empty-category");
    if (empty) empty.hidden = true;
    const catEmpty = document.getElementById("catalog-empty");
    if (catEmpty) catEmpty.hidden = true;
    const head = document.querySelector("#produit .section-head > p:last-child");
    if (head) head.textContent = "Choisissez votre couleur et votre taille, puis commandez en ligne ou sur WhatsApp.";
    const result = document.getElementById("catalog-results");
    if (result) { result.hidden = false; result.textContent = `${items.length} article${items.length > 1 ? "s" : ""}`; }
    window.dispatchEvent(new Event("adluxe:cart-changed"));
  }

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init, { once: true }) : init();
})();
