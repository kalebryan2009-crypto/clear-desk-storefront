#!/usr/bin/env node
/**
 * Builds one static page per product: <id>.html
 * Each page has its own share title, description and preview image.
 *
 * Run: node build.js
 * No dependencies. Reads data/products.json, writes <id>.html in the project root.
 */

const fs = require("fs");
const Catalog = require("./assets/shared.js");

const data = JSON.parse(fs.readFileSync("data/products.json", "utf8"));
const store = data.store || {};
const products = data.products || [];
const base = (store.url || "").replace(/\/$/, "");
const currency = store.currency || "USD";

/* Today, in UTC, as a number of milliseconds. One value for the whole build. */
const TODAY = (() => {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
})();

/* ---------- guard: no build without a real address ---------- 
   A shared link needs a full, public address. With a placeholder, the preview
   image never loads and the post looks broken. So the build stops.
   Use --allow-placeholder only for local work. */

const ALLOW_PLACEHOLDER = process.argv.includes("--allow-placeholder");
const STRICT = process.argv.includes("--strict");

function urlProblem(url) {
  if (!url) return "store.url is empty";
  if (!/^https?:\/\//i.test(url)) return `store.url must start with https:// — it is "${url}"`;
  if (/example\.(com|org|net)|\.example($|\/)|localhost|127\.0\.0\.1/i.test(url))
    return `store.url is still a placeholder — "${url}"`;
  return null;
}

const problem = urlProblem(base);

if (problem) {
  const lines = [
    "",
    "BUILD STOPPED.",
    "",
    `  ${problem}.`,
    "",
    "  A product link needs your real domain, or the share preview has no image.",
    "  1. Open data/products.json",
    "  2. Set store.url to your domain, for example https://cleardesk.co",
    "  3. Run node build.js again",
    "",
    "  To build anyway for local work: node build.js --allow-placeholder",
    "",
  ];

  if (ALLOW_PLACEHOLDER) {
    lines.forEach((l) => console.warn(l));
    console.warn("  Do not post these links yet. Their previews will be empty.\n");
  } else {
    lines.forEach((l) => console.error(l));
    process.exit(1);
  }
}

const esc = Catalog.esc;
const date = Catalog.date;
const money = (n) => Catalog.money(n, currency);
const card = (p) => Catalog.card(p, { currency });
const pageUrl = (p) => `${base}/${p.id}.html`;

const shareImage = (p) => {
  const og = `assets/img/og/${p.id}.jpg`;
  return fs.existsSync(og) ? og : p.image;
};

const related = (p) => {
  const same = products.filter((x) => x.id !== p.id && x.category === p.category);
  const rest = products.filter((x) => x.id !== p.id && x.category !== p.category);
  return [...same, ...rest].slice(0, 3);
};

function page(p) {
  const url = pageUrl(p);
  const img = `${base}/${shareImage(p)}`;
  const title = `${p.name} — ${store.name}`;
  const desc = `${money(p.price)} at ${p.retailer}. ${p.blurb}`;

  const specs = Object.entries(p.specs || {})
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join("");

  const tags = (p.tags || []).map((t) => `<li>${esc(t)}</li>`).join("");

  const ld = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.blurb,
    image: [img],
    category: p.category,
    offers: {
      "@type": "Offer",
      price: Number(p.price).toFixed(2),
      priceCurrency: currency,
      availability: "https://schema.org/InStock",
      url: p.link,
      seller: { "@type": "Organization", name: p.retailer },
    },
  });

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${esc(url)}" />
  <link rel="stylesheet" href="assets/styles.css" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${esc(store.name)}" />
  <meta property="og:title" content="${esc(p.name)}" />
  <meta property="og:description" content="${esc(desc)}" />
  <meta property="og:url" content="${esc(url)}" />
  <meta property="og:image" content="${esc(img)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${esc(p.name)}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(p.name)}" />
  <meta name="twitter:description" content="${esc(desc)}" />
  <meta name="twitter:image" content="${esc(img)}" />

  <script type="application/ld+json">${ld}</script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>

  <header class="site-head">
    <div class="wrap head-inner">
      <a class="brand" href="index.html">
        <span class="brand-dot" aria-hidden="true"></span>
        <span class="brand-name">${esc(store.name)}</span>
      </a>
      <a class="btn btn-ghost" href="index.html">Back to the shop</a>
    </div>
  </header>

  <main id="main" class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="index.html">Shop</a> / <a href="index.html#catalogue">${esc(p.category)}</a> /
      <span aria-current="page">${esc(p.name)}</span>
    </nav>

    <article class="pdp">
      <div class="pdp-media">
        <img src="${esc(p.image)}" alt="${esc(p.name)}" width="1184" height="880" />
        <span class="tag">${esc(p.category)}</span>
      </div>

      <div class="pdp-info">
        <p class="pdp-cat">${esc(p.category)}</p>
        <h1>${esc(p.name)}</h1>
        <p class="pdp-price">${money(p.price)} <span>at ${esc(p.retailer)}</span></p>
        ${p.checked ? `<p class="updated">Price checked ${esc(date(p.checked))}. Shops change prices — check the shop before you buy.</p>` : ""}
        <p class="pdp-blurb">${esc(p.blurb)}</p>
        ${tags ? `<ul class="pdp-tags">${tags}</ul>` : ""}
        ${specs ? `<dl class="specs">${specs}</dl>` : ""}

        <div class="disclosure-bar">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1a9 9 0 100 18 9 9 0 000-18zm1 14H9V8.5h2zm0-8.5H9V4.5h2z"/></svg>
          <p><strong>Paid link.</strong> This store earns a small commission when you buy through it. You pay the same price.</p>
        </div>

        <div class="pdp-buy">
          <a class="btn btn-solid" href="${esc(p.link)}" target="_blank" rel="noopener sponsored nofollow">
            Buy at ${esc(p.retailer)} · ${money(p.price)}
          </a>
          <button class="btn btn-ghost" type="button" id="copy">Copy link to this item</button>
        </div>
        <p class="copy-note" id="copy-note" role="status"></p>
        <p class="paid-note">${esc(p.retailer)} handles payment, shipping and returns.</p>
      </div>
    </article>
  </main>

  <section class="also wrap">
    <h2>Also on the list</h2>
    <div class="grid">${related(p).map(card).join("")}
    </div>
  </section>

  <footer class="site-foot">
    <div class="wrap foot-grid">
      <div>
        <p class="disclosure">This store earns a small commission when you buy through our links. You pay the same price.</p>
        <p class="foot-note">© <span class="year"></span> ${esc(store.name)}</p>
      </div>
      <nav class="foot-nav" aria-label="Site">
        <a href="index.html" aria-current="page">Shop</a>
        <a href="about.html">About</a>
        <a href="contact.html">Contact</a>
        <a href="privacy.html">Privacy and cookies</a>
      </nav>
    </div>
  </footer>

  <script>
    document.querySelectorAll('.year').forEach(function (n) { n.textContent = new Date().getFullYear(); });
    document.getElementById('copy').addEventListener('click', function () {
      var note = document.getElementById('copy-note');
      navigator.clipboard.writeText(location.href).then(function () {
        note.textContent = 'Link copied. Paste it into your post.';
      }, function () {
        note.textContent = 'Copy did not work. Copy the address from the browser bar.';
      });
    });
  </script>
</body>
</html>
`;
}

/* ---------- post kit: caption + image names, so posting takes a minute ---------- */

const hash = (s) => "#" + String(s).toLowerCase().replace(/[^a-z0-9]+/g, "");
const hashtags = (p) => [p.category, ...(p.tags || [])].map(hash).join(" ");

const firstSentence = (text) => {
  const m = String(text || "").match(/^[^.!?]*[.!?]/);
  return (m ? m[0] : String(text || "")).trim();
};

function kit(p) {
  const url = pageUrl(p);
  const checked = p.checked
    ? `Price checked ${date(p.checked)}. It may have changed since.`
    : "The price may have changed since.";
  const shortPost = `${p.name} — ${money(p.price)}. ${firstSentence(p.blurb)} ${url} (paid link)`.slice(0, 270);
  const rule = "-".repeat(40);

  return `${store.name.toUpperCase()} — ${p.name}
${rule}

CAPTION — Instagram, Facebook, Pinterest

${p.name} — ${money(p.price)} at ${p.retailer}

${p.blurb}

${checked}
${url}

Paid link: I earn a small commission if you buy through it. You pay the same price.
${hashtags(p)}


SHORT POST — X, Bluesky, Threads

${shortPost}


ALT TEXT — write this on the photo

${p.name}, ${money(p.price)} at ${p.retailer}.


IMAGES

Square 1080 x 1080:   share/${p.id}-square.jpg
Vertical 1080 x 1350: share/${p.id}-vertical.jpg


TIP

Post one item at a time. Do not post the whole shop at once.
`;
}

/* ---------- link check: a dead or untracked link must not reach a page ---------- */

const TRACKED_HOSTS = /(^|\.)(s\.click\.aliexpress\.com|click\.linksynergy\.com|go\.redirectingat\.com)$/i;
const TRACKED_KEYS =
  /^(tag|ref|aff|aff_id|affiliate|affiliate_id|aff_short_key|aff_fcid|aff_trace_key|sub_?id|ranMID|ranEAID|ranSiteID|siteID|cmpid|campaign_id|clickid)$/i;
const PLACEHOLDER_VALUE = /replace|your-?(tag|id|domain)|example\.com|xxxx/i;

function tagProblem(link) {
  let url;
  try {
    url = new URL(link);
  } catch {
    return "not a valid web address";
  }
  if (!/^https?:$/.test(url.protocol)) return "the address must start with http:// or https://";
  if (TRACKED_HOSTS.test(url.hostname)) return null;

  for (const [key, value] of url.searchParams) {
    if (PLACEHOLDER_VALUE.test(value) || PLACEHOLDER_VALUE.test(key))
      return `tracking tag is a placeholder (${key}=${value})`;
    if (TRACKED_KEYS.test(key)) return null;
  }

  return "no tracking tag in the link";
}

async function httpStatus(link) {
  const headers = {
    "user-agent": "Mozilla/5.0 (compatible; ClearDeskLinkCheck/1.0)",
    accept: "text/html,*/*",
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    let res = await fetch(link, { method: "HEAD", redirect: "follow", headers, signal: controller.signal });
    if ([400, 403, 405, 501].includes(res.status)) {
      res = await fetch(link, { method: "GET", redirect: "follow", headers, signal: controller.signal });
    }
    return { status: res.status };
  } catch (err) {
    return { error: err.name === "AbortError" ? "no answer in 8 seconds" : err.message };
  } finally {
    clearTimeout(timer);
  }
}

/* 404 and 410 mean the page is gone. 403, 429, 5xx and timeouts usually mean the
   shop blocks robots, so those only warn: a bot block is not a broken link. */
function judgeLink(p, tag, http) {
  if (tag) return { p, kind: "broken", why: tag };
  if (http.error) return { p, kind: "unverified", why: http.error };
  if (http.status === 404 || http.status === 410) return { p, kind: "broken", why: `the shop answers ${http.status}` };
  if (http.status >= 400) return { p, kind: "unverified", why: `the shop answers ${http.status} (it may block robots)` };
  return null;
}

async function checkLinks() {
  const results = await Promise.all(
    products.map(async (p) => {
      const tag = tagProblem(p.link);
      return tag ? judgeLink(p, tag, {}) : judgeLink(p, null, await httpStatus(p.link));
    })
  );
  return results.filter(Boolean);
}

/* ---------- posting calendar: one post a day, nothing to decide ---------- */

const CHANNELS =
  Array.isArray(store.channels) && store.channels.length ? store.channels : ["Instagram", "Pinterest"];
const VERTICAL_CHANNELS = /pinterest|tiktok|reels|shorts|stories/i;

const dayLabel = (time) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(time);

function calendar() {
  const start = TODAY;
  const rows = [];
  let day = 0;

  for (const p of products) {
    for (const channel of CHANNELS) {
      const shape = VERTICAL_CHANNELS.test(channel) ? "vertical" : "square";
      rows.push(
        `| ${day + 1} | ${dayLabel(start + day * 864e5)} | ${channel} | ${p.name} | [${p.id}.txt](${p.id}.txt) | [${shape}](${p.id}-${shape}.jpg) |`
      );
      day += 1;
    }
  }

  return `# Posting calendar

Made ${date(new Date(start).toISOString().slice(0, 10))}. One post a day, starting today.
Nothing to decide: open the caption file, copy the block you need, attach the
photo, post. Each item gets one post per channel, back to back.

Channels come from \`store.channels\` in \`data/products.json\`. Change them, then
run \`node build.js\`. A new build starts the plan again from day 1.

| Day | Date | Channel | Item | Caption | Photo |
| --- | --- | --- | --- | --- | --- |
${rows.join("\n")}

After day ${rows.length}, start again at day 1, or add a product.

No clicks, no sales: check day 1 again before you blame the product.
`;
}

/* ---------- old prices: warn when a checked date has gone stale ---------- */

const MAX_AGE_DAYS = 45;

const daysSince = (iso) => {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(t) ? null : Math.floor((TODAY - t) / 864e5);
};

/* Oldest first, so the worst one is at the top of the list. */
function stalePrices() {
  return products
    .map((p) => ({ p, days: p.checked ? daysSince(p.checked) : null }))
    .filter((r) => r.days !== null && r.days > MAX_AGE_DAYS)
    .sort((a, b) => b.days - a.days);
}

/* ---------- write the pages ---------- */

async function main() {
  const problems = await checkLinks();
  const broken = problems.filter((r) => r.kind === "broken");
  const unverified = problems.filter((r) => r.kind === "unverified");

  const report = (list, write, label = "") => {
    if (!list.length) return;
    write("");
    if (label) write(label);
    list.forEach((r) => {
      write(`  ${r.p.id}: ${r.why}`);
      write(`    ${r.p.link}`);
    });
  };

  report(unverified, console.log, "Could not check these links. The build continues:");

  if (broken.length && !ALLOW_PLACEHOLDER) {
    console.error("");
    console.error("BUILD STOPPED. These product links are broken or pay nothing:");
    report(broken, console.error);
    console.error("");
    console.error("  Fix the link in data/products.json, then run node build.js again.");
    console.error("  Nothing was written. The pages from the last good build are unchanged.");
    console.error("  For local work with sample links: node build.js --allow-placeholder");
    console.error("");
    process.exit(1);
  }

  report(
    broken,
    console.log,
    "These links are broken or pay nothing. --allow-placeholder is on, so the build continues:"
  );

  const stale = stalePrices();

  if (stale.length) {
    const head = `Prices may be out of date. Last checked more than ${MAX_AGE_DAYS} days ago:`;
    const lines = stale.map((r) => `  ${r.p.id}: checked ${date(r.p.checked)} — ${r.days} days ago`);

    if (STRICT) {
      console.error("");
      console.error(`BUILD STOPPED. ${head}`);
      lines.forEach((l) => console.error(l));
      console.error("");
      console.error('  Open each link, compare the price, change "checked" in data/products.json,');
      console.error("  then run node build.js again. Nothing was written.");
      console.error("");
      process.exit(1);
    }

    console.log("");
    console.log(head);
    lines.forEach((l) => console.log(l));
    console.log('  Open each link, compare the price, then change "checked" in data/products.json.');
  }

  fs.mkdirSync("share", { recursive: true });

  const missing = [];
  products.forEach((p) => {
    fs.writeFileSync(`${p.id}.html`, page(p));
    fs.writeFileSync(`share/${p.id}.txt`, kit(p));
    for (const f of [`share/${p.id}-square.jpg`, `share/${p.id}-vertical.jpg`]) {
      if (!fs.existsSync(f)) missing.push(f);
    }
  });

  fs.writeFileSync("share/calendar.md", calendar());

  console.log(
    `Built ${products.length} product pages, ${products.length} post kits and a ${products.length * CHANNELS.length}-day calendar (share/). Links checked.`
  );

  if (missing.length) {
    console.log("");
    console.log("These photos are missing. Run: node tools/social-images.js");
    missing.forEach((f) => console.log("  " + f));
  }
}

main();
