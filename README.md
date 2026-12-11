# Clear Desk Co. — a storefront with no stock and no capital

A static storefront. You do not buy stock, hold stock or ship anything.
Every item links out to a shop that already has the product. You earn a commission
when someone buys through your link.

No build step. No dependencies. Plain HTML, CSS and JS.

## Run it

```bash
python3 -m http.server 3005
```

Then open <http://localhost:3005>.

## Files

| File | What to change |
| --- | --- |
| `data/products.json` | All products, prices, shops and links. This is the only file you edit for a new catalogue. |
| `index.html` | Store name, hero text, "How this shop works" steps. |
| `assets/styles.css` | Colours (`:root`), type, layout. |
| `assets/app.js` | Search, filters, sort, saved list. |
| `assets/shared.js` | The product card and the price format. Used by the storefront and by the build, so there is one copy. |
| `assets/img/` | Product photos. Replace with real supplier photos. |
| `assets/img/og/` | Share preview images, 1200 × 630, one per product. |
| `share/` | The post kit. One caption file plus a square and a vertical photo per product, and the calendar. |
| `share/calendar.md` | One post a day, with the date, channel, item, caption file and photo. |
| `tools/social-images.js` | Makes the square and vertical photos. Needs `sharp` for that one job. |
| `build.js` | Builds `<id>.html` — one page per product — from the JSON. Run `node build.js`. |
| `stand.html`, `mat.html`, … | Generated product pages. Do not edit them by hand; the next build overwrites them. |
| `about.html` | Who runs the shop, how items are picked, how it earns. Put your name in it. |
| `contact.html` | Email address and reply time. |
| `privacy.html` | What is stored, what the saved list is, partner cookies. |

## Before you publish

Program approvals look for trust pages. The name and email are filled in:
Richard Grant, kalebryan2009@gmail.com, on `about.html`, `contact.html` and
`privacy.html`.

Still to check:

- The partner list on `privacy.html`, if you join other programs.
- An address on your own domain reads better to some networks than a free inbox.
  Change the email on those three pages if you get one.
- The date at the top of `privacy.html`, after each change.
- `store.url` in `data/products.json`. Then run `node build.js`.

The affiliate disclosure sits above the product grid, in the product sheet and in
 the footer. Keep all three.

## Add a product

Add an object to `products` in `data/products.json`:

```json
{
  "id": "unique-slug",
  "name": "Product name",
  "category": "Desk",
  "price": 42,
  "checked": "2026-12-10",
  "retailer": "Amazon",
  "image": "assets/img/file.jpg",
  "blurb": "One or two sentences on why it helps.",
  "tags": ["quiet", "under 50"],
  "specs": { "Material": "Steel", "Size": "30 cm" },
  "link": "https://your-affiliate-link"
}
```

After you edit the JSON, run `node build.js` again so the product pages match.

- `checked` is the day you last saw that price. It shows next to the price as
  "checked 10 Dec 2026". Update it when you compare the price again.
- `category` must match a value in `categories`.
- `link` gets `rel="sponsored nofollow"` and opens in a new tab (already set).
- Add the new category to `categories` first, or the filter will not show it.

## Product pages and share links

Each product has its own page and its own address, for example `stand.html`. Post
one item at a time instead of the whole shop.

Each page carries its own:

- address (canonical link)
- share title and description, used by social sites
- share image of 1200 × 630 px in `assets/img/og/`
- product data for search engines (schema.org)
- a **Copy link to this item** button

**Set `store.url` first.** Open `data/products.json` and change
`https://clear-desk.example.com` to your real domain, then run `node build.js`.
Share sites need the full address. With the placeholder, a shared link shows no
preview image.

So the build refuses to run while `store.url` is a placeholder. It stops with an
error, writes no pages and exits with code 1. For local work you can override it:

```bash
node build.js --allow-placeholder
```

That builds the pages and prints a warning. Do not post those links. Their
previews will be empty.

To change a preview image, replace `assets/img/og/<id>.jpg` with a 1200 × 630
JPEG. To change the preview text, edit `name` and `blurb` in the JSON and run the
build again.

To test a preview, paste a product address into the Facebook Sharing Debugger or
the X Card Validator. Both show what people will see.

## Post kit

Every build writes `share/<id>.txt`. Open the file, copy a block, paste it:

- **CAPTION** for Instagram, Facebook or Pinterest: name, price, why it helps,
  the checked date, the link, the paid-link line and hashtags.
- **SHORT POST** for X, Bluesky or Threads: under 270 characters.
- **ALT TEXT** to put on the photo.
- **IMAGES**: the two file names that fit that post.

Make the two photos:

```bash
npm install --no-save sharp
node tools/social-images.js
rm -rf node_modules
```

That writes `share/<id>-square.jpg` (1080 × 1080) and
`share/<id>-vertical.jpg` (1080 × 1350). The photo is fitted, not cropped, so the
product keeps its shape. Run it again when you change a product photo.

If the photos are missing, the build still finishes and tells you which ones.
The captions use the address in `store.url`, so set that first.

## Posting calendar

Every build writes `share/calendar.md`. It lists one post a day, starting on the
day you build: the date, the channel, the item, the caption file to open, and the
square or vertical photo to attach. Each item gets one post per channel, back to
back.

Set the channels in `data/products.json`:

```json
"channels": ["Instagram", "Pinterest", "Email"]
```

Pinterest, TikTok, Reels, Shorts and Stories get the vertical photo. Other
channels get the square one. Rebuilding starts the plan again from day 1, so
build when you are ready to post, not every day.

## Link check

Every build tests every `link` in the catalogue before it writes a page.

The build **stops** and writes nothing when a link:

- is not a valid web address,
- has no tracking tag,
- has a placeholder tracking tag, such as `tag=replace-with-your-tag-20`,
- returns 404 or 410 from the shop.

It **warns and continues** when the shop answers 403, 429 or a 5xx error, or does
not answer in 8 seconds. Shops often block robots, and a bot block is not a broken
link. Check those by hand by opening the link.

A tracking tag counts when the link has one of these: `tag`, `ref`, `aff_id`,
`affiliate_id`, `aff_short_key`, `sid`, `siteID`, `ranMID`, `ranEAID`, `cmpid`,
`clickid`. Links that go through `s.click.aliexpress.com`,
`click.linksynergy.com` or `go.redirectingat.com` count as tagged by themselves.

Your sample links fail this check on purpose: they are search pages that pay
nothing. Change them to real affiliate links, or while you work locally:

```bash
node build.js --allow-placeholder
```

That skips the domain guard and the link stop, prints what is wrong, and writes
the pages. Do not post those links.

## Old prices

Every build compares each `checked` date with today. When an item was last checked
more than **45 days** ago, the build prints a warning, oldest first, and finishes
anyway:

```
Prices may be out of date. Last checked more than 45 days ago:
  cables: checked 1 Oct 2026 — 70 days ago
  stand: checked 20 Oct 2026 — 51 days ago
  Open each link, compare the price, then change "checked" in data/products.json.
```

Add `--strict` to make that a stop instead:

```bash
node build.js --strict
```

With `--strict`, nothing is written and the build exits with code 1. Use it when
you are about to post, so a stale price cannot go out. It is a separate flag from
`--allow-placeholder` and can be used with it:

```bash
node build.js --allow-placeholder --strict
```

45 is `MAX_AGE_DAYS` near the top of `build.js`. Change it there.

## Get real products with $0

1. **Amazon Associates** — join free. Build links in SiteStripe (top bar on any
   Amazon page). Change `tag=replace-with-your-tag-20` in the sample links to your
   own tag. Approval needs a live site with 3 sales in 180 days, so apply after the
   site is up.
2. **Etsy Affiliate (Rakuten Advertising)** — free to join. Etsy left Awin on
   30 June 2026, so old Awin links no longer pay. Apply through
   <https://www.etsy.com/affiliates>. The rate is about 4% with a 30-day cookie.
   Hand-made items often pay more than mass-market goods.
3. **AliExpress Affiliate Portal** — free. Good for cheap desk accessories.
4. **Printful / Printify affiliate** — 10% / 5% of the order, free to join. Good if
   you want to feature print-on-demand items you "designed".
5. **Direct brand programs** — small brands often pay 10–20% and reply to a short
   email. Ask them for a tracked link.

Sample links in `data/products.json` are plain search URLs. They work now, with no
account, but they pay you nothing until you add your own tag or link.

## Rules

- Keep the disclosure visible. It is in the footer and in each product sheet.
- Do not use supplier photos you do not have the right to use. Most affiliate
  programs give you images in their media kit — use those.
- Do not claim you tested a product if you did not. Reword the copy to "picked for".
- Prices change. `price` is a guide, not a live price. Say so, or fetch a feed.

## Go live

Any static host works: GitHub Pages, Netlify, Cloudflare Pages, Vercel.
Upload the folder — `index.html`, `data/`, `assets/`. Nothing to compile.
