# catansg.com

Static site for Catan Strategy Group. Plain HTML/CSS/JS, no build step, deployed via GitHub Pages.

## Structure

- `index.html` — homepage (masthead, hero, engagements ledger, mandates, who we consider, "Request our help" form, footer). Owners' Thoughts is a top-level nav link, not a homepage section.
- `owners-thoughts/` — blog index + one article page per slug. **The article text lives in these HTML files.** It used to be fetched from Supabase at page load, which meant search engines saw an empty page; it is now static so the articles are indexable. The `posts` table still holds the older copy and is no longer read by the site — edit the HTML, not the table, and do not "restore" from it.
- Asset links carry `?v=<version>`. GitHub Pages serves them with a ten minute cache and no other busting, so **bump that version whenever you change a CSS or JS file**, or returning visitors run the old one against new markup.
- `privacy/`, `terms/` — real legal copy, written December 2026. Not reviewed by an attorney.
- `assets/css/main.css` — the whole design system (tokens, components, animations).
- `assets/js/main.js` — form handling, carousel, scroll-reveal, and one read-only Supabase REST request for the hero figures.
- `about/` — page about Rex Barr Jr., linked from article bylines.
- `google586b66ecd8fb09ad.html` — proves site ownership to Google Search Console. **Never delete it.**
- `assets/og.png` — the 1200x630 image shown when a link is shared.
- `404.html` — served by GitHub Pages for any missing URL.
- `contact/`, `category/`, `privacy-policy-and-terms-of-use/`, `what-to-look-for-…/`, `when-your-kids-…/`, `why-most-business-owners-…/` — redirects from old WordPress URLs that search engines still list. Safe to delete once they drop out of results.
- `<key>.txt` in the root — IndexNow key. After publishing or changing pages, POST their URLs to `https://api.indexnow.org/indexnow` so Bing (and tools built on it) recrawl them. Google does not use it.
- When adding an article: copy an existing one, update its JSON-LD block and "More from" links, and add it to `sitemap.xml`.
- `CNAME` — custom domain for GitHub Pages.

## Backend

- **Supabase project**: `csg-website` (`vuixqisulynzefymwykw`), tables `practice_status`, `contacts`, `posts`. RLS: anon can read `practice_status` and published `posts`, and insert into `contacts`; nothing else is public. Only `practice_status` (the hero figures) and `contacts` (form submissions) are still used by the site. `practice_status.standing` overrides the status line when set.
- **Request form**: labels sit inside each box and move up on focus or once filled, in CSS only. Every form text size is 17px or more; iPhones zoom the page on any field under 16px, so do not go smaller.
- **Spam protection**: the form carries an off-screen honeypot field (`website`) and rejects anything submitted within 3 seconds of load. Both are silent — a caught submission sees the normal confirmation and is never sent on.
- **Make.com**: scenario "CSG website - waitlist form" (id `4913304`, team "Catan Strategy Group" / `425847`) — Custom Webhook → `json:CreateJSON` (safe escaping) → HTTP insert into Supabase `contacts` → email to Rex directly (recipient is set in the scenario; subject "Lead from <name>, they run <business>") via the existing `make@catansg.com` Microsoft connection. Active and tested end-to-end (including quotes/commas/newlines in free-text fields). The webhook URL is wired into `assets/js/main.js` as `MAKE_WEBHOOK_URL`.

## Still open

- [ ] Attorney review of `/privacy/` and `/terms/`.
- [ ] `practice_status.standing` and the fallback in `index.html` say "Until Jan 27, 2027", and the label says "reviewed in 2026". Update both when that date arrives.

## DNS (done September 2026, at Bluehost)

The site's records:

```
A     @     185.199.108.153
A     @     185.199.109.153
A     @     185.199.110.153
A     @     185.199.111.153
CNAME www   rexabarr.github.io
```

Leave every other record (especially `MX`) untouched.
