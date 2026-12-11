# InvoiceKit — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **InvoiceKit**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | InvoiceKit — Local invoicing & payment reminders |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($19 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/invoicekit-lx/ |
| Web manifest URL | https://lm203688.github.io/invoicekit-lx/manifest.webmanifest |
| Package name | com.lxstudio.invoicekit |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/invoicekit-lx/ |

## Short description (35 chars, limit 100)

> Local invoicing & payment reminders

## Long description

Create professional invoices locally with line items, tax, and multi-currency. Track clients, draft overdue reminders with your own Gemini key, and export CSV for accounting or print-ready HTML. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- Manual invoices (up to 5/month) + AI reminder drafting (up to 20/month)
- up to 20 AI generations per month

**Pro (one-time, via Paddle)**: Everything in Free, no monthly limits ($19 once).

**FAQ**

- **Where is my data stored?** On your device in IndexedDB. Nothing is uploaded.
- **Does it use AI?** Yes — overdue reminder drafting with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **Is there a free version?** Yes — manual invoices (up to 5/month) and AI reminder drafting (up to 20/month) are free. Pro removes the limits.
- **What does Pro cost?** $19 one-time, no subscription.

## Keywords (8)

invoice, invoicing, billing, payment reminder, freelance, local, offline, privacy

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Invoice CRUD: client, line items, tax rate, discount, multi-currency |
| `screenshots/02-shot2.png` | Automatic totals: subtotal, tax, discount, total |
| `screenshots/03-shot3.png` | Overdue reminder drafting with your own Gemini key (gentle / firm / urgent tones) |
| `screenshots/04-shot4.png` | Print-ready HTML export per invoice |
| `screenshots/05-shot5.png` | CSV export in clean columns for your accounting workflow |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/invoicekit-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/invoicekit-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/invoicekit-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
