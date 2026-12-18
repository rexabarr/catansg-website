# catansg.com

Static site for Catan Strategy Group. Plain HTML/CSS/JS, no build step, deployed via GitHub Pages.

## Structure

- `index.html` — homepage (masthead, hero, engagements ledger, mandates, who we consider, "Request our help" form, footer). Owners' Thoughts is a top-level nav link, not a homepage section.
- `owners-thoughts/` — blog index + one article page per slug. **The article text lives in these HTML files.** It used to be fetched from Supabase at page load, which meant search engines saw an empty page; it is now static so the articles are indexable. The `posts` table still holds the older copy and is no longer read by the site — edit the HTML, not the table, and do not "restore" from it.
- Asset links carry `?v=<version>`. GitHub Pages serves them with a ten minute cache and no other busting, so **bump that version whenever you change a CSS or JS file**, or returning visitors run the old one against new markup.
- `privacy/`, `terms/` — real legal copy, written December 2026. Not reviewed by an attorney.
- `assets/css/main.css` — the whole design system (tokens, components, animations).
- `assets/js/main.js` — form handling, scroll-reveal, Supabase hydration.
- `assets/js/supabase-client.js` — read-only Supabase client (anon key) for blog/hero-figures fetches.
- `CNAME` — custom domain for GitHub Pages.

## Backend

- **Supabase project**: `csg-website` (`vuixqisulynzefymwykw`), tables `practice_status`, `contacts`, `posts`. RLS: anon can read `practice_status` and published `posts`, and insert into `contacts`; nothing else is public. Only `practice_status` (the hero figures) and `contacts` (form submissions) are still used by the site. `practice_status.standing` overrides the status line when set.
- **Spam protection**: the form carries an off-screen honeypot field (`website`) and rejects anything submitted within 3 seconds of load. Both are silent — a caught submission sees the normal confirmation and is never sent on.
- **Make.com**: scenario "CSG website - waitlist form" (id `4913304`, team "Catan Strategy Group" / `425847`) — Custom Webhook → `json:CreateJSON` (safe escaping) → HTTP insert into Supabase `contacts` → email `info@catansg.com` via the existing `make@catansg.com` Microsoft connection. Active and tested end-to-end (including quotes/commas/newlines in free-text fields). The webhook URL is wired into `assets/js/main.js` as `MAKE_WEBHOOK_URL`.

## Before this goes live on catansg.com

- [ ] Confirm the "Projects under review" figure (currently 9, a placeholder) in `practice_status`.
- [ ] Legal review of `/privacy/` and `/terms/`.
- [ ] Point DNS at GitHub Pages (see the 4 A records + `www` CNAME below) and enable "Enforce HTTPS" once it propagates. **Do not touch the MX records** — email (`catansg-com.mail.protection.outlook.com`, Microsoft 365) is unrelated to this and must be left exactly as-is.

## DNS cutover (do this at whichever registrar/DNS host manages catansg.com)

Current A record points at the WordPress host (`66.235.200.145`). Replace it with GitHub Pages':

```
A     @     185.199.108.153
A     @     185.199.109.153
A     @     185.199.110.153
A     @     185.199.111.153
CNAME www   rexabarr.github.io
```

Leave every other record (especially `MX`) untouched.
