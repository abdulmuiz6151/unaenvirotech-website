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
