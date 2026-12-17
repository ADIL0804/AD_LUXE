/* AD_LUXE — catalogue partagé (site + fiche produit + app de gestion).
   Les articles sont dans /assets/products/nouvelle-collection/catalog.json.
   Format d'un article :
   {
     "id": "jupe-longue-grise", "name": "Jupe longue", "price": 249,
     "category": "jupes", "description": "…",
     "sizes": ["S","M","L","XL"],
     "variants": [
       { "color": "Gris", "hex": "#8E8C8C",
         "images": ["/assets/products/articles/jupe-longue-grise/gris-1.webp", "…"],
         "stock": { "S": 2, "M": 0, "L": 3, "XL": 1 } }
     ]
   }
   Une taille à 0 s'affiche avec ❌ ; une couleur dont toutes les tailles sont à 0 aussi. */
(() => {
  "use strict";
  const URL_CATALOG = document.documentElement.dataset.catalogUrl || "/assets/products/nouvelle-collection/catalog.json";
  let promise = null;

  const num = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : 0; };

  function normalize(raw) {
    if (!raw || typeof raw !== "object" || !raw.id || !raw.name) return null;
    if (raw.active === false) return null;
    const sizes = Array.isArray(raw.sizes) ? raw.sizes.map(String).filter(Boolean) : [];
    const variants = (Array.isArray(raw.variants) ? raw.variants : []).map((v) => {
      const images = (Array.isArray(v.images) && v.images.length ? v.images : [v.image]).filter(Boolean).map(String);
      const stock = {};
      if (sizes.length) sizes.forEach((s) => { stock[s] = v.stock && s in v.stock ? num(v.stock[s]) : 0; });
      else stock["Unique"] = v.stock && typeof v.stock === "object" ? num(Object.values(v.stock)[0]) : num(v.stock ?? 1);
      return { color: String(v.color || ""), hex: String(v.hex || ""), images, image: images[0] || "", stock };
    }).filter((v) => v.images.length);
    if (!variants.length) return null;
    return {
      id: String(raw.id),
      name: String(raw.name),
      price: Number(raw.price) || 0,
      oldPrice: Number(raw.oldPrice) || 0,
      category: String(raw.category || ""),
      description: String(raw.description || ""),
      details: Array.isArray(raw.details) ? raw.details.map(String) : [],
      sizes,
      variants,
      image: variants[0].image
    };
  }

  const sizeAvailable = (variant, size) => num(variant?.stock?.[size || "Unique"]) > 0;
  const colorAvailable = (variant) => Object.values(variant?.stock || {}).some((q) => num(q) > 0);
  const productAvailable = (p) => p.variants.some(colorAvailable);

  function load() {
    if (!promise) {
      promise = fetch(URL_CATALOG, { cache: "no-cache" })
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => [])
        .then((data) => {
          const items = (Array.isArray(data) ? data : []).map(normalize).filter(Boolean);
          api.items = items;
          api.byId = new Map(items.map((p) => [p.id, p]));
          window.dispatchEvent(new CustomEvent("adluxe:catalog-ready", { detail: items }));
          return items;
        });
    }
    return promise;
  }

  const api = { items: [], byId: new Map(), load, normalize, sizeAvailable, colorAvailable, productAvailable, url: URL_CATALOG };
  window.ADLUXE_CATALOG = api;
})();
