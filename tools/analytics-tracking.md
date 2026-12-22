# UNA website analytics: tracking plan

Updated 22 December 2026. Same approach as abdulmuiz.my (AM-OPT-01C), adapted for UNA.

Tools: Google Analytics 4 (GA4, `G-B886ZVJPKK`) and Microsoft Clarity (`zx0jfrbg8u`), loaded only after the visitor accepts cookies. The Google Sheet "UNA Website Leads" is the source of truth for leads; GA4 counts are lower because some visitors reject cookies or block trackers.

Never send names, phone numbers, emails, message text or self-check answers to GA4 or Clarity.

## Parameters sent with every event

| Parameter | Meaning |
|---|---|
| page_type | Page key, e.g. home, contact, projects, proj_p09, self_check |
| page_lang | en-MY or ms-MY |
| cta_location | Where the click happened: header, footer, floating_whatsapp, project_popup, project_page, or the page section |

## Events

| Event | When | Extra parameters | Key event? |
|---|---|---|---|
| generate_lead | Enquiry or self-check form saved to the leads sheet | form_type (contact, self_check), lead_band, method | Yes (main conversion) |
| booking_click | Free Discovery Session button (opens Google Calendar) | project_code when from a project | Yes |
| whatsapp_click | Any WhatsApp link | | Yes |
| phone_click | Phone number tapped | | Yes |
| email_click | Email address clicked | | No |
| form_start | First typing in the enquiry form | form_type | No |
| form_submit | Enquiry sent by WhatsApp or email | form_type, method, interest_id | No |
| self_check_click | Link to the self-check | | No |
| self_check_start | First answer in the self-check | | No |
| self_check_complete | Score shown | score, band (good, some_gaps, higher_risk), gaps | No |
| quote_click | Request a quotation (products) | product_category | No |
| health_check_click | Book a Health Check (opens the form) | | No |
| health_check_view_click | Link to the Health Check page | | No |
| enquiry_click | Other links that open the form with a topic | interest_id | No |
| project_view | Project pop-up opened or project page read | project_code, project_category, view_type (popup, page) | No |
| language_switch | EN/BM switch | to_lang | No |
| staff_portal_click | Staff Portal link | | No |

GA4 enhanced measurement adds page_view, scroll (90%), outbound clicks and site search automatically.
Do not use GA4's automatic form_submit or click as conversions.

## GA4 settings (done once in GA4 Admin)

1. Key events: generate_lead, booking_click, whatsapp_click, phone_click.
2. Custom dimensions (event scope): form_type, cta_location, page_type, project_code, band, product_category.
3. Custom metric (event scope): score.
4. Data retention: 14 months.
5. Internal traffic: define UNA office/home IP addresses as internal, then activate the filter.
6. Product links: link Search Console; in Clarity, turn on the Google Analytics integration.

## Campaign links (UTM)

Use lowercase and the same names every time. Never put customer details in a link.

`https://www.unaenvirotech.com/health-check/?utm_source=linkedin&utm_medium=social&utm_campaign=health_check_2027&utm_content=post01`

- utm_source: linkedin, facebook, whatsapp, email, brochure, qr
- utm_medium: social, paid_social, email, print
- utm_campaign: a stable name, e.g. health_check_2027, discovery_session
- utm_content: the post, ad or flyer ID

Do not add UTM tags to links inside the website.
