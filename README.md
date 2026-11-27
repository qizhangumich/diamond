# Gulf Lab Diamonds — GCC lab-grown diamond website

Bilingual (English / Arabic, RTL) website for selling certified CVD and HPHT lab-grown diamonds to
customers in the UAE, Saudi Arabia, Qatar, Kuwait, Bahrain and Oman.

- **Live site:** https://qizhangumich.github.io/diamond/ (`/en/` and `/ar/`)
- **Stack:** Next.js (static export) · TypeScript · Tailwind CSS · Supabase (PostgreSQL) · GitHub Pages

| Page | Path |
| --- | --- |
| Home | `/en/`, `/ar/` |
| Diamond collection (filters: carat, shape, colour, clarity, certificate) | `/en/diamonds/` |
| One page per certified stone (WhatsApp prefilled with its specs) | `/en/diamonds/<slug>/` |
| Price list (search + filters: category, shape, method, grade, size) | `/en/price-list/` |
| 5–6 carat sourcing + quotation form | `/en/large-diamonds/` |
| About lab-grown diamonds (CVD, HPHT, natural vs lab, certificates, 4Cs) | `/en/about-lab-grown-diamonds/` |
| Contact + inquiry form | `/en/contact/` |
| Admin (staff only) | `/admin/` |

---

## How pricing works

* **Website selling price = original supplier price × the configured markup factor**, applied **once**.
* The factor is a **confidential setting**. It is not in this repository: it lives in
  `private/pricing.config.json` (local, git-ignored) and in the Supabase table `pricing_settings`.
* The selling price is always recomputed from the *original* supplier price (build script and a database
  trigger), so re-importing or re-saving data can never apply the markup twice. Automated tests check this.
* Supplier prices never reach the browser: the public site reads only `src/data/*.json` (selling prices)
  and the Supabase views `public_price_list` / `public_diamonds` (selling prices only).
* The 26 certified stones have **no per-stone supplier quotation**, so they show **Request a Quote**.
  The melee price schedule is *not* applied to them. A price appears only when you enter a validated
  supplier quotation for that exact stone in the admin (per piece or per carat).
* 5–6 carat stones are always **Price on Request** unless a verified quotation exists.
* Visitors pick the display currency (AED by default; SAR, QAR, KWD, BHD, OMR, USD). Prices are stored in the source currency and converted in the browser with `src/data/exchange-rates.json`, which `npm run rates` refreshes before every deploy (daily). The unit (per carat / per piece) is stated on every row.

## Data sources

| Source (local, never committed) | Becomes |
| --- | --- |
| `CVD_Diamond_26_Inventory.xlsx` — 26 certified CVD stones | `src/data/diamonds.json`, Supabase `diamonds` |
| Supplier price sheet image (Nov 2026) → transcribed to `private/supplier-price-list-2026-11.xlsx` | `src/data/price-list.json` (selling prices), Supabase `price_list_items` |

Blank fields in the inventory are kept blank and shown as “—”.

---

## Updating prices and inventory

### Option A — with Supabase (recommended, no rebuild needed)

1. Sign in at `/admin/`.
2. **Price list → Export Excel template** to download the current list (with supplier prices).
3. Edit `supplier_price` (original supplier price, never the marked-up one), add or remove rows.
   Keep the column names:
   `item_key, section, method, shape, size_type, size_mm, weight_label, weight_min_ct, weight_max_ct, grade, unit, currency, supplier_price, sort_order`
   * `section`: `round` · `cvd_fancy` · `hpht_fancy` · `special` · `option`
   * `unit`: `per_carat` · `per_piece` · `per_carat_surcharge`
   * `currency`: 3-letter code, e.g. `CNY`
4. **Excel import → Supplier price list** → choose the file → check the preview and warnings → Import.
   With “Replace the whole list”, rows missing from the file are hidden (not deleted).
5. The website shows the new selling prices immediately. A daily GitHub Action also rebuilds the static pages.

**Inventory:** *Excel import → Certified diamond inventory* accepts the original Chinese layout
(`证书编号, 培育方式, 证书类型, 重量(ct), 尺寸(mm), 形状, 颜色, 净度, 切工, 比率, 修饰, 抛光, 对称`) or English headers.
Stones are matched by certificate number. Optional confidential columns: `supplier_price`, `currency`,
`unit` (per carat / per piece). In **Inventory** you can also set availability, hide a stone, or enter a
per-stone supplier quotation.

### Option B — without Supabase (edit files, then redeploy)

```bash
# 1. put the new files in place (both are git-ignored)
#    CVD_Diamond_26_Inventory.xlsx                    (inventory)
#    private/supplier-price-list-YYYY-MM.xlsx         (price list, template format above)
# 2. regenerate the public data (applies the markup once, writes selling prices only)
npm run data
# 3. check
npm test
# 4. commit src/data/*.json and push → GitHub Actions deploys
```

---

## Supabase setup (one time)

1. Create a Supabase project.
2. SQL editor → run `supabase/migrations/20261127000000_init.sql`
   (tables, Row Level Security, public views, encryption key in Vault, admin functions).
3. Run `npm run seed:sql` locally, then in the SQL editor run:
   * `private/supabase-private-seed.sql` — markup setting + supplier price list (**confidential, never commit**)
   * `supabase/seed.sql` — the 26 diamonds
4. Authentication → Users → **Add user** (email + strong password) for each staff member; disable public
   sign-ups (Authentication → Providers → Email → “Allow new users to sign up” off). Then:
   ```sql
   insert into public.admin_users (user_id) select id from auth.users where email = 'staff@yourcompany.com';
   ```
5. GitHub → repository **Settings → Secrets and variables → Actions**:
   * Secrets: `SUPABASE_URL`, `SUPABASE_ANON_KEY` (Project Settings → API; the *anon* key only —
     **never** the service-role key)
   * Variables: `WHATSAPP_NUMBER` (digits, e.g. `9715XXXXXXXX`), optional `CONTACT_EMAIL`,
     `GOOGLE_SITE_VERIFICATION`, `SITE_URL`, `BASE_PATH`
6. Re-run the deploy workflow.

Until Supabase is configured the site works fully as a static site; inquiry forms then hand the
customer over to WhatsApp with the inquiry text prefilled.

### Customer data protection

* Name, WhatsApp number, email, message, shipping address are **encrypted per column** (pgcrypto,
  key stored in Supabase Vault) on top of Supabase’s encryption at rest and TLS in transit.
* Visitors can only *submit* inquiries (`submit_inquiry`), never read them. No table is readable by
  anonymous users; only the two public views are.
* Only accounts listed in `admin_users` can read inquiries, orders, supplier prices and settings.
* `/admin/` is a static shell with no data; it is `noindex` and disallowed in `robots.txt`.

---

## Deployment (GitHub Pages)

1. Repository **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Push to `main`. `.github/workflows/deploy.yml` installs, pulls live public data (if Supabase is
   configured), runs tests, builds the static export to `out/` and publishes it.

For a custom domain later: set the variables `SITE_URL=https://yourdomain.com` and `BASE_PATH=` (empty),
add the domain in Settings → Pages.

## SEO

* Clean URLs per stone, e.g. `/en/diamonds/2-56-carat-round-cvd-lab-grown-diamond-e-vs1-igi-lg710556287/`
* Page-specific titles/descriptions in English and Arabic, `hreflang` (en / ar / x-default), canonical URLs
* JSON-LD: Organization, WebSite, ItemList, Product (no invented prices), BreadcrumbList, Article
* `sitemap.xml` with language alternates — submit `https://qizhangumich.github.io/diamond/sitemap.xml`
  in Google Search Console (add the property as a URL-prefix property and verify with the
  `GOOGLE_SITE_VERIFICATION` meta tag variable).
* Note: on a `github.io/diamond/` project site, `robots.txt` is only honoured at the domain root, so it
  becomes effective with a custom domain.

## Images

No product photography was supplied, so the site uses a vector illustration of a round brilliant,
always labelled “Illustration — not a photograph of this stone”. To show real photos, set an
`image_url` per stone in Supabase (or an `image` column in the inventory Excel).

## Local development

```bash
npm install
cp .env.example .env.local     # optional: WhatsApp number, Supabase keys
npm run dev                    # http://localhost:3000/diamond/en/
npm test
npm run build                  # static site in out/
```
