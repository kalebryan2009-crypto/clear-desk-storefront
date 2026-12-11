/* Clear Desk Co. — code used by both the browser (assets/app.js) and the build
   (build.js), so the product card and the price format are written once. */

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const money = (n, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

/* "2026-12-10" becomes "10 Dec 2026". Empty if the date is missing or bad. */
const date = (iso) => {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
};

/* One product card. Pass savedIds to get the heart button (storefront only). */
function card(p, { currency = "USD", savedIds = null } = {}) {
  const href = `${p.id}.html`;
  const saved = savedIds ? savedIds.has(p.id) : false;

  const heart = savedIds
    ? `
      <button class="save" type="button" data-save="${esc(p.id)}" aria-pressed="${saved}"
              aria-label="${saved ? "Remove" : "Save"} ${esc(p.name)}">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16.5S3 12.4 3 7.9A3.9 3.9 0 0110 5.6a3.9 3.9 0 017 2.3c0 4.5-7 8.6-7 8.6z"/></svg>
      </button>`
    : "";

  return `
    <article class="card">
      <a class="card-media" href="${href}" aria-label="See ${esc(p.name)}">
        <img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" width="1184" height="880" />
        <span class="tag">${esc(p.category)}</span>
      </a>${heart}
      <div class="card-body">
        <div class="card-top">
          <h3 class="card-title"><a href="${href}">${esc(p.name)}</a></h3>
          <span class="card-price-box">
            <span class="card-price">${money(p.price, currency)}</span>
            ${p.checked ? `<span class="card-checked">checked ${date(p.checked)}</span>` : ""}
          </span>
        </div>
        <p class="card-blurb">${esc(p.blurb)}</p>
        <div class="card-foot">
          <span class="shop-name">Ships from ${esc(p.retailer)}</span>
          <a class="btn btn-solid" href="${esc(p.link)}" target="_blank" rel="noopener sponsored nofollow">
            View
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M11 3h6v6h-2V6.4l-7.3 7.3-1.4-1.4L13.6 5H11z"/><path d="M5 5h4v2H7v6h6v-2h2v4H5z"/></svg>
          </a>
        </div>
      </div>
    </article>`;
}

const Catalog = { esc, money, date, card };

if (typeof module !== "undefined" && module.exports) module.exports = Catalog;
