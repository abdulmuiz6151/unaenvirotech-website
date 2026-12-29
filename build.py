#!/usr/bin/env python3
"""Build the UNA Envirotech static website.

Content lives in src/content/<lang>.json, layout in src/templates/.
Run:  python3 build.py     -> writes the finished site into docs/ (served by GitHub Pages)

To add a language (e.g. Chinese or Tamil): copy src/content/en.json to zh.json / ta.json,
translate the text, and add it to LANGUAGES below.
"""
import json
import re
import shutil
import datetime
from pathlib import Path
from jinja2 import Environment, FileSystemLoader, select_autoescape

import sys
sys.path.insert(0, str(Path(__file__).parent / "src"))
from icons import icon  # noqa: E402

ROOT = Path(__file__).parent
OUT = ROOT / "docs"
SITE_URL = "https://www.unaenvirotech.com"

# First language is the default and lives at the site root; others live under /<code>/
LANGUAGES = [
    {"code": "en", "label": "EN", "hreflang": "en"},
    {"code": "ms", "label": "BM", "hreflang": "ms"},
    # {"code": "zh", "label": "中文", "hreflang": "zh"},
    # {"code": "ta", "label": "தமிழ்", "hreflang": "ta"},
]

# page key -> (template, url path relative to language root, content key for <title>/<meta>)
PAGES = {
    "home": ("home.html", "", "home"),
    "about": ("about.html", "about/", "about"),
    "solutions": ("solutions.html", "solutions/", "solutions"),
    "products": ("products.html", "products/", "products"),
    "prod_chem": ("product_category.html", "products/water-treatment-chemicals/", "prod_chem"),
    "prod_carbon": ("product_category.html", "products/activated-carbon/", "prod_carbon"),
    "prod_resin": ("product_category.html", "products/ion-exchange-resin/", "prod_resin"),
    "prod_test": ("product_category.html", "products/test-kits/", "prod_test"),
    "prod_spill": ("product_category.html", "products/spill-kits/", "prod_spill"),
    "health_check": ("health_check.html", "health-check/", "ehc"),
    "envirounity": ("envirounity.html", "envirounity/", "eu"),
    "projects": ("projects.html", "projects/", "projects"),
    "self_check": ("self_check.html", "self-check/", "self_check"),
    "contact": ("contact.html", "contact/", "contact"),
    "privacy": ("legal.html", "privacy/", "privacy"),
    "terms": ("legal.html", "terms/", "terms"),
    "disclaimer": ("legal.html", "disclaimer/", "disclaimer"),
}

# One case-study page per project in src/content/projects.json, e.g. projects/p09-food-industry-wastewater-treatment-optimisation/
def _slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower().replace("&", " and ")).strip("-")


PROJECTS = json.loads((ROOT / "src" / "content" / "projects.json").read_text(encoding="utf-8"))["items"]
for _p in PROJECTS:
    PAGES["proj_" + _p["code"]] = ("project_detail.html", "projects/%s-%s/" % (_p["code"], _slug(_p["title"])), "projects")

# Articles, news and events (src/content/articles.json), e.g. articles/scheduled-waste-codes-storage-records/
ARTICLES = json.loads((ROOT / "src" / "content" / "articles.json").read_text(encoding="utf-8"))
ARTICLES["items"].sort(key=lambda x: x["date"], reverse=True)
ARTICLES["counts"] = {}
for _a in ARTICLES["items"]:
    for _k in [_a["type"]] + _a["tags"]:
        ARTICLES["counts"][_k] = ARTICLES["counts"].get(_k, 0) + 1
PAGES["articles"] = ("articles.html", "articles/", "articles")
ARTICLE_BY_KEY = {"art_" + a["slug"]: a for a in ARTICLES["items"]}
for _a in ARTICLES["items"]:
    PAGES["art_" + _a["slug"]] = ("article.html", "articles/%s/" % _a["slug"], "articles")
CREDITS = {x["f"]: x for v in json.loads((ROOT / "src" / "content" / "product_images.json").read_text(encoding="utf-8")).values() for x in v}
MONTHS = {"en": "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), "ms": "Jan Feb Mac Apr Mei Jun Jul Ogo Sep Okt Nov Dis".split()}

# Service landing pages (SEO and ads), content in src/content/services.json
SERVICES = json.loads((ROOT / "src" / "content" / "services.json").read_text(encoding="utf-8"))
for _k, _v in SERVICES["pages"].items():
    PAGES["svc_" + _k] = ("service.html", _v["slug"], "solutions")

# Lead capture. "endpoint" is the Google Apps Script web app URL (tools/leads-apps-script.gs) that saves
# form submissions to a Google Sheet. "booking_url" is the Google Calendar booking page for the free
# Discovery Session. Leave either empty: forms then work by WhatsApp/email only, and booking buttons
# open the contact form with "Free Environmental Discovery Session" selected.
LEADS = {
    "endpoint": "https://script.google.com/macros/s/AKfycbxm6oIx00KHhnBetVu9ykcfX9gHxjTJAY-f1DO7NO0wEdsriu2ksYeK3Uv2EtR4nsSrBA/exec",
    "booking_url": "https://calendar.app.google/vaV74rzjynRB2yEx8",
}

# Analytics. Leave an ID empty to switch that tool off. Nothing loads until the visitor
# accepts the cookie banner (PDPA notice & choice), and the banner only shows when an ID is set.
ANALYTICS = {
    "ga4": "G-B886ZVJPKK", # Google Analytics 4 Measurement ID, e.g. "G-XXXXXXXXXX"
    "clarity": "zx0jfrbg8u", # Microsoft Clarity project ID, e.g. "abcd1234ef"
    "cf_beacon": "0586c7cfb7994a2d95e6c29fdff2825f", # Cloudflare Web Analytics token (cookieless, no consent needed), site www.unaenvirotech.com
    "gsc_verify": "XAFznvb2sfrw3RnNLbKeq3vezl-ZtK__FZK47_BOpCs", # Google Search Console HTML-tag verification code (content="...")
}

COMPANY = {
    "name": "UNA Envirotech Sdn. Bhd.",
    "reg": "202601036775 (1698870-W)",
    "address_html": "No. 29, Lorong Sena Jaya 1,<br>Taman Sena Jaya, 13200 Kepala Batas,<br>Pulau Pinang, Malaysia",
    "tel": "04-518 4947",
    "tel_e164": "+6045184947",
    "mobile": "011-1211 8547",
    "mobile_e164": "+601112118547",
    "wa_number": "601112118547",
    "email": "info@unaenvirotech.com",
    "linkedin": "https://www.linkedin.com/company/143883030/",
    "staff_portal": "https://una-uems.abdulmuiz6151.workers.dev/",
    "envirounity_demo": "https://una-envirounity.abdulmuiz6151.workers.dev/",
}


def lang_prefix(code):
    return "" if code == LANGUAGES[0]["code"] else code + "/"


# Service area for search engines (schema.org areaServed) and the footer line in the content files.
AREAS = ["Pulau Pinang", "Kedah", "Perlis", "Perak", "Selangor", "Kuala Lumpur", "Putrajaya"]


def page_jsonld(key, t, meta, canonical, L):
    """Extra structured data per page: breadcrumbs everywhere, FAQ and service offer on the Health Check page."""
    out = []
    home = SITE_URL + "/" + lang_prefix(L["code"])
    if key not in ("home", "404"):
        crumbs = [{"@type": "ListItem", "position": 1, "name": t["nav"]["home"], "item": home}]
        if key.split("_")[0] in ("proj", "prod", "svc", "art"):
            parent = {"proj": "projects", "prod": "products", "svc": "solutions", "art": "articles"}[key.split("_")[0]]
            crumbs.append({"@type": "ListItem", "position": 2, "name": t["nav"][parent], "item": home + PAGES[parent][1]})
        crumbs.append({"@type": "ListItem", "position": len(crumbs) + 1, "name": meta["title"].split(" | ")[0], "item": canonical})
        out.append({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": crumbs})
    if key == "home":
        out.append({"@context": "https://schema.org", "@type": "WebSite", "name": "UNA Envirotech",
                    "alternateName": ["UNA Envirotech Sdn. Bhd.", "UNA"], "url": home, "inLanguage": L["hreflang"]})
    if key.startswith("art_"):
        a = next(x for x in ARTICLES["items"] if "art_" + x["slug"] == key)
        org = {"@type": "Organization", "name": "UNA Envirotech Sdn. Bhd.", "url": SITE_URL + "/",
               "logo": {"@type": "ImageObject", "url": SITE_URL + "/assets/img/icon-512.png"}}
        out.append({"@context": "https://schema.org", "@type": "NewsArticle" if a["type"] != "article" else "Article",
                    "headline": a[L["code"]]["title"], "description": a[L["code"]]["description"],
                    "image": SITE_URL + "/assets/img/" + a["cover"] + ".webp", "datePublished": a["date"],
                    "dateModified": a.get("updated", a["date"]), "inLanguage": L["hreflang"], "mainEntityOfPage": canonical,
                    "keywords": ", ".join(ARTICLES["tags"][k][1 if L["code"] == "en" else 2] for k in a["tags"]),
                    "author": org, "publisher": org})
    if key.startswith("svc_"):
        c = SERVICES["pages"][key[4:]][L["code"]]
        out.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q[0], "acceptedAnswer": {"@type": "Answer", "text": q[1]}} for q in c["faq"]]})
        out.append({"@context": "https://schema.org", "@type": "Service", "name": c["name"], "url": canonical,
                    "description": c["description"],
                    "provider": {"@type": "ProfessionalService", "name": "UNA Envirotech Sdn. Bhd.", "url": SITE_URL + "/"},
                    "areaServed": [{"@type": "State", "name": n} for n in AREAS] + [{"@type": "Country", "name": "Malaysia"}]})
    if key == "health_check":
        import re as _re
        strip = lambda x: _re.sub(r"<[^>]+>", "", x)
        out.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": strip(q[0]), "acceptedAnswer": {"@type": "Answer", "text": strip(q[1])}}
            for q in t["ehc"]["faq"]]})
        out.append({"@context": "https://schema.org", "@type": "Service", "name": "UNA Environmental Health Check",
                    "serviceType": "Environmental compliance screening", "url": canonical,
                    "provider": {"@type": "ProfessionalService", "name": "UNA Envirotech Sdn. Bhd.", "url": SITE_URL + "/"},
                    "areaServed": [{"@type": "State", "name": n} for n in AREAS] + [{"@type": "Country", "name": "Malaysia"}]})
    return out


def org_jsonld():
    data = {
        "@context": "https://schema.org",
        "@type": "ProfessionalService",
        "name": "UNA Envirotech Sdn. Bhd.",
        "alternateName": "UNA Envirotech",
        "slogan": "Innovating Green Solution",
        "url": SITE_URL + "/",
        "logo": SITE_URL + "/assets/img/icon-512.png",
        "image": SITE_URL + "/assets/img/og-image.jpg",
        "email": COMPANY["email"],
        "telephone": COMPANY["tel_e164"],
        "identifier": "202601036775",
        "foundingDate": "2026-09-10",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "No. 29, Lorong Sena Jaya 1, Taman Sena Jaya",
            "addressLocality": "Kepala Batas",
            "postalCode": "13200",
            "addressRegion": "Pulau Pinang",
            "addressCountry": "MY",
        },
        "areaServed": [{"@type": "State", "name": n} for n in AREAS] + [{"@type": "Country", "name": "Malaysia"}],
        "contactPoint": [{"@type": "ContactPoint", "telephone": COMPANY["tel_e164"], "contactType": "customer service",
                          "areaServed": "MY", "availableLanguage": ["en", "ms"]},
                         {"@type": "ContactPoint", "telephone": COMPANY["mobile_e164"], "contactType": "sales",
                          "areaServed": "MY", "availableLanguage": ["en", "ms"]}],
        "hasOfferCatalog": {"@type": "OfferCatalog", "name": "Environmental services", "itemListElement": [
            {"@type": "Offer", "itemOffered": {"@type": "Service", "name": n}} for n in [
                "UNA Environmental Health Check", "Environmental compliance advisory (DOE)",
                "Industrial wastewater and IETS treatment", "Air pollution control systems",
                "Scheduled waste management", "Sustainability and ESG reporting", "Environmental monitoring",
                "Environmental training", "Environmental products and supplies",
                "UNA EnviroUnity environmental monitoring platform (2027 pilot programme)"]]},
        "sameAs": [COMPANY["linkedin"]],
        "knowsAbout": ["Environmental consultancy", "Wastewater treatment", "Air pollution control",
                        "Environmental compliance", "ESG", "Sustainability", "Environmental monitoring", "Environmental monitoring software"],
    }
    return data


def build():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    shutil.copytree(ROOT / "assets", OUT / "assets")
    for f in ["favicon.png", "favicon.ico", "manifest.webmanifest"]:
        shutil.copy(ROOT / f, OUT / f)

    env = Environment(loader=FileSystemLoader(ROOT / "src" / "templates"),
                      autoescape=select_autoescape(["html"]))
    version = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%d%H%M")
    year = datetime.date.today().year
    sitemap = []
    pimg = json.loads((ROOT / "src" / "content" / "product_images.json").read_text(encoding="utf-8"))
    pj = json.loads((ROOT / "src" / "content" / "projects.json").read_text(encoding="utf-8"))

    for L in LANGUAGES:
        t = json.loads((ROOT / "src" / "content" / f"{L['code']}.json").read_text(encoding="utf-8"))
        for key, (tpl, path, meta_key) in list(PAGES.items()) + [("404", ("404.html", "404.html", "notfound"))]:
            if key == "404" and L is not LANGUAGES[0]:
                continue
            if key in ARTICLE_BY_KEY and L["code"] not in ARTICLE_BY_KEY[key]:
                continue
            rel = lang_prefix(L["code"]) + path            # e.g. "ms/about/"
            out_file = OUT / (rel if rel.endswith(".html") else rel + "index.html")
            depth = 0 if key == "404" else rel.count("/")
            root = "../" * depth if key != "404" else "/"

            def link(k, _L=L, _root=root):
                code = _L["code"]
                if k in ARTICLE_BY_KEY and code not in ARTICLE_BY_KEY[k]:
                    code = "en"
                return _root + lang_prefix(code) + PAGES[k][1]

            def book_link(_link=link):
                return LEADS["booking_url"] or (_link("contact") + "?interest=8")

            def lang_link(code, _key=key, _root=root):
                p = PAGES.get(_key, ("", "", ""))[1]
                if _key in ARTICLE_BY_KEY and code not in ARTICLE_BY_KEY[_key]:
                    p = PAGES["articles"][1]
                return _root + lang_prefix(code) + p

            canonical = SITE_URL + "/" + rel
            alternates = []
            if key in PAGES:
                for A in LANGUAGES:
                    if key in ARTICLE_BY_KEY and A["code"] not in ARTICLE_BY_KEY[key]:
                        continue
                    alternates.append({"hreflang": A["hreflang"], "href": SITE_URL + "/" + lang_prefix(A["code"]) + path})
                alternates.append({"hreflang": "x-default", "href": SITE_URL + "/" + path})
                sitemap.append((canonical, alternates))

            meta = t[meta_key] if meta_key in t else t["products"]["cats"][meta_key]
            proj = proj_prev = proj_next = None
            svc = SERVICES["pages"].get(key[4:]) if key.startswith("svc_") else None
            if svc:
                meta = {"title": svc[L["code"]]["title"], "description": svc[L["code"]]["description"]}
            if key.startswith("proj_"):
                i = next(n for n, x in enumerate(PROJECTS) if "proj_" + x["code"] == key)
                proj, proj_prev, proj_next = PROJECTS[i], PROJECTS[i - 1], PROJECTS[(i + 1) % len(PROJECTS)]
                meta = {"title": "%s | %s" % (proj["title"], t["v2"]["meta_suffix"]),
                        "description": "%s. %s, %s. %s" % (proj["subtitle"], proj["location"], proj["period"], proj["outcome"])}
            art = None
            if key.startswith("art_"):
                art = next(x for x in ARTICLES["items"] if "art_" + x["slug"] == key)
                meta = {"title": art[L["code"]].get("seo_title", "%s | UNA Envirotech" % art[L["code"]]["title"]), "description": art[L["code"]]["description"]}
            wa_text = t["contact"]["f_intro"]
            html = env.get_template(tpl).render(
                t=t, page=key, meta=meta, svc=svc, svc_ui=SERVICES["ui"], page_jsonld=page_jsonld(key, t, meta, canonical, L), proj=proj, proj_prev=proj_prev, proj_next=proj_next, art=art, arts=ARTICLES, credits=CREDITS,
                fmt_date=lambda d, _c=L["code"]: "%d %s %s" % (int(d[8:]), MONTHS[_c][int(d[5:7]) - 1], d[:4]), root=root, link=link, lang_link=lang_link,
                languages=LANGUAGES, canonical=canonical, alternates=alternates, site_url=SITE_URL,
                company=COMPANY, analytics=ANALYTICS, leads=LEADS, book_link=book_link, icon=icon, pimg=pimg, pj=pj, lang=L["code"], version=version, year=year, org_jsonld=org_jsonld(),
                wa_link=f"https://wa.me/{COMPANY['wa_number']}?text=" + quote(wa_text),
                wa_link_ehc=f"https://wa.me/{COMPANY['wa_number']}?text=" + quote(wa_text + " (Environmental Health Check)"),
            )
            out_file.parent.mkdir(parents=True, exist_ok=True)
            out_file.write_text(html, encoding="utf-8")

    # sitemap.xml with hreflang alternates
    today = datetime.date.today().isoformat()
    xml = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    for loc, alts in sitemap:
        xml.append(f"  <url><loc>{loc}</loc><lastmod>{today}</lastmod>")
        for a in alts:
            xml.append(f'    <xhtml:link rel="alternate" hreflang="{a["hreflang"]}" href="{a["href"]}"/>')
        xml.append("  </url>")
    xml.append("</urlset>")
    (OUT / "sitemap.xml").write_text("\n".join(xml) + "\n", encoding="utf-8")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")
    (OUT / ".nojekyll").write_text("", encoding="utf-8")
    # Custom domain: uncomment once DNS points to GitHub Pages
    cname = ROOT / "CNAME"
    if cname.exists():
        shutil.copy(cname, OUT / "CNAME")
    print(f"Built {len(sitemap)} pages into {OUT}/")


def quote(s):
    from urllib.parse import quote as q
    return q(s)


if __name__ == "__main__":
    build()
