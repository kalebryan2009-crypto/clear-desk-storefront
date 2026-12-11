/* Clear Desk Co. — storefront logic. No build step, no dependencies. */

const state = {
  products: [],
  store: {},
  categories: [],
  category: "All",
  query: "",
  sort: "featured",
  savedOnly: false,
  saved: new Set(JSON.parse(localStorage.getItem("cdc:saved") || "[]")),
};

const el = {
  grid: document.getElementById("grid"),
  filters: document.getElementById("filters"),
  search: document.getElementById("search"),
  sort: document.getElementById("sort"),
  savedToggle: document.getElementById("saved-toggle"),
  savedLabel: document.getElementById("saved-label"),
  savedCount: document.getElementById("saved-count"),
  status: document.getElementById("status"),
  empty: document.getElementById("empty"),
  reset: document.getElementById("reset"),
  disclosure: document.getElementById("disclosure"),
  year: document.getElementById("year"),
};

/* Money, escaping and the card markup come from assets/shared.js. */
const cardHTML = (p) =>
  Catalog.card(p, { currency: state.store.currency || "USD", savedIds: state.saved });

/* ---------- data ---------- */

async function load() {
  const res = await fetch("data/products.json");
  if (!res.ok) throw new Error("Could not load the catalogue (" + res.status + ")");
  const data = await res.json();
  state.store = data.store || {};
  state.products = data.products || [];
  state.categories = data.categories || ["All"];
  el.disclosure.textContent = state.store.disclosure || "";
  el.year.textContent = new Date().getFullYear();
}

/* ---------- render ---------- */

function visible() {
  const q = state.query.trim().toLowerCase();
  const list = state.products.filter((p) => {
    if (state.category !== "All" && p.category !== state.category) return false;
    if (state.savedOnly && !state.saved.has(p.id)) return false;
    if (!q) return true;
    return [p.name, p.category, p.blurb, (p.tags || []).join(" "), p.retailer]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const by = {
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name),
    featured: (a, b) => state.products.indexOf(a) - state.products.indexOf(b),
  };
  return list.sort(by[state.sort] || by.featured);
}

function render() {
  const list = visible();

  el.grid.innerHTML = list.map(cardHTML).join("");
  el.empty.hidden = list.length > 0;
  el.status.textContent = list.length
    ? `${list.length} ${list.length === 1 ? "item" : "items"}${state.category !== "All" ? " in " + state.category : ""}`
    : "";

  el.filters.querySelectorAll(".chip").forEach((chip) => {
    chip.setAttribute("aria-pressed", String(chip.dataset.cat === state.category));
  });

  el.savedCount.textContent = String(state.saved.size);
  el.savedToggle.setAttribute("aria-pressed", String(state.savedOnly));
  el.savedLabel.textContent = state.savedOnly ? "Showing saved" : "Saved";
}

function renderFilters() {
  el.filters.innerHTML = state.categories
    .map(
      (c) =>
        `<button class="chip" type="button" data-cat="${Catalog.esc(c)}" aria-pressed="${c === state.category}">${Catalog.esc(c)}</button>`
    )
    .join("");
}

/* ---------- events ---------- */

const persist = () => localStorage.setItem("cdc:saved", JSON.stringify([...state.saved]));

function bind() {
  el.filters.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    state.category = chip.dataset.cat;
    render();
  });

  el.search.addEventListener("input", () => {
    state.query = el.search.value;
    render();
  });

  el.sort.addEventListener("change", () => {
    state.sort = el.sort.value;
    render();
  });

  el.savedToggle.addEventListener("click", () => {
    state.savedOnly = !state.savedOnly;
    render();
  });

  el.reset.addEventListener("click", () => {
    state.category = "All";
    state.query = "";
    state.savedOnly = false;
    el.search.value = "";
    render();
  });

  el.grid.addEventListener("click", (e) => {
    const saveBtn = e.target.closest("[data-save]");
    if (!saveBtn) return;
    const id = saveBtn.dataset.save;
    state.saved.has(id) ? state.saved.delete(id) : state.saved.add(id);
    persist();
    render();
  });
}

/* ---------- start ---------- */

load()
  .then(() => {
    renderFilters();
    bind();
    render();
  })
  .catch((err) => {
    el.status.textContent = err.message;
    el.status.style.color = "#a4462f";
  });
