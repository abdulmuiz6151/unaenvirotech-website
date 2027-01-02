# UNA Envirotech website

Official website of **UNA Envirotech Sdn. Bhd.** — *Innovating Green Solution*.
Static site, hosted free on GitHub Pages, custom domain `www.unaenvirotech.com`.

## Structure
- `src/content/en.json`, `src/content/ms.json` — all text (English, Bahasa Melayu). Edit text here.
- `src/templates/` — page layouts (Jinja2 HTML).
- `assets/` — CSS, JS, images, logo.
- `build.py` — generates the finished site into `docs/`.
- `docs/` — the published site (GitHub Pages serves this folder). Do not edit by hand.

## Update the site
```bash
pip install jinja2
python3 build.py
git add -A && git commit -m "Update content" && git push
```

## Add a language (中文 / தமிழ்)
Copy `src/content/en.json` to `zh.json` or `ta.json`, translate, then uncomment the language in `LANGUAGES` in `build.py` and rebuild.

## Never publish
Prices (Package A levels are quoted on request), client names per project, internal pricing, financials, risk analysis, bank details, IC numbers, personal phone numbers/emails, share capital.

## Privacy, data deletion and accessibility (2 Jan 2027)
- The privacy notice (`src/content/en.json` and `ms.json`, key `privacy`) lists every outside service. Add a service to both languages and change `updated` before it goes live.
- Google Analytics, Clarity and the contact-page map load only after the visitor agrees or asks. Test with the Network tab open and "Reject" pressed.
- Delete one person's data: `Privacy` menu in the leads Google Sheet (from `tools/leads-apps-script.gs`, steps 5 and 6), then Gmail, Calendar and UEMS. Reply within 21 days.
- Brand green for text is `#067A3B` (the older `#078C45` is too light for small text). WhatsApp buttons use `#0B7A3B`.
- Headings go h1, h2, h3 without skipping. Every field has a label. Every image has `alt` in the page's language.
