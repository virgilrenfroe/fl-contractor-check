# FL Contractor Check

A free, static page for a Florida homeowner who wants to check a contractor before signing. It runs in the browser. Nothing you type is sent anywhere. There is no account, no analytics, no tracking, and no build step.

The page is general information, not legal advice. Rules were checked in November 2026 against the 2026 Florida Statutes and the DBPR and Attorney General pages listed in the Sources section of `index.html`.

## Use it

Open `index.html` in a browser. That works offline.

On GitHub Pages, the site lives in a project subpath such as `https://example.github.io/fl-contractor-check/`. Styles and scripts use relative paths. No server code is required.

To preview on your own computer:

```bash
python3 -m http.server 43123
```

Then open `http://127.0.0.1:43123/`.

## What it does

You enter the job type, a rough cost, an optional deposit, the city or county, whether the sale was made at your home, whether this is after a Governor-declared storm emergency, and whether insurance may pay. A contractor name and license number are optional.

The page then tells you, from those answers:

- Which state license type appears to fit the job (DBPR Construction Industry Licensing Board or Electrical Contractors' Licensing Board), what certified (C) and registered (R) mean, and when the under-$2,500 minor-work exemption may apply (F.S. 489.103).
- Whether the contract needs the Recovery Fund notice and the construction-lien notice (over $2,500; F.S. 489.1425, 713.015).
- Whether a Notice of Commencement appears needed (over $2,500; F.S. 713.13), and when a copy goes to the permit office (over $5,000; F.S. 713.135).
- Whether a deposit over 10% triggers the 30-day permit and 90-day start rules (F.S. 489.126).
- When the 3-day home-solicitation cancel right or the 10-day roof cancel right after a declared emergency may apply (F.S. 501.021–501.031, 489.147).
- Insurance-claim warnings, including assignment of benefits (F.S. 627.7152) and roofing practices (F.S. 489.147).
- Permits, insurance, the contract, payments, liens, and where to complain.
- A checklist and eight questions to ask before you sign.

Official searches (DBPR license search and Sunbiz) open in a new tab. They do not accept a name in the web address, so the page shows the name and license number for you to copy.

**Print or save as PDF** uses the browser print dialog and a print stylesheet.

## Files

- `index.html` — the page, sources, and limits
- `styles.css` — layout, including print
- `rules.js` — the Florida figures and tests
- `app.js` — the form, the wording, and print

## License

MIT. See [LICENSE](LICENSE).
