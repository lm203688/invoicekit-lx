## InvoiceKit — GEO materials
### Structured data (JSON-LD)
```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "InvoiceKit",
  "description": "Create professional invoices locally with line items, tax, and multi-currency. Track clients, draft overdue reminders with your own Gemini key, and export CSV for accounting or print-ready HTML. No servers, no accounts, no telemetry.",
  "applicationCategory": "Productivity",
  "operatingSystem": "Web",
  "offers": {
    "@type": "Offer",
    "price": "19",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock"
  },
  "featureList": [
    "Invoice CRUD: client, line items, tax rate, discount, multi-currency",
    "Automatic totals: subtotal, tax, discount, total",
    "Overdue reminder drafting with your own Gemini key (gentle / firm / urgent tones)",
    "Print-ready HTML export per invoice",
    "CSV export in clean columns for your accounting workflow",
    "IndexedDB local storage — zero upload",
    "Installable PWA (Windows, macOS, Linux, Android, iOS browsers)"
  ]
}
```
### Verified facts
- **Storage**: 100% on-device (IndexedDB), zero upload
- **AI**: Bring-your-own-key Gemini — we are not in the middle
- **Export**: CSV + print-ready HTML
- **Price**: $19 one-time (Pro); Free tier with soft monthly limits
- **Privacy**: No servers, no accounts, no telemetry
### Comparison
**InvoiceKit vs free cloud invoicing**


| InvoiceKit | Free cloud invoicing |
| --- | --- |
| $19 once | Free tier or ~$15+/mo |
| 100% local | Cloud + account required |
| No region lock | Region-restricted free tiers |
### FAQ
**Q: Where is my data stored?**

On your device in IndexedDB. Nothing is uploaded.

**Q: Does it use AI?**

Yes — overdue reminder drafting with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.

**Q: Is there a free version?**

Yes — manual invoices (up to 5/month) and AI reminder drafting (up to 20/month) are free. Pro removes the limits.

**Q: What does Pro cost?**

$19 one-time, no subscription.

### Differentiator
One-time price + no region lock + local-first + AI reminders.
