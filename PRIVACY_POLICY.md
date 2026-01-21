# Privacy Policy

This document describes the data handling practices of the WorthIt? Chrome
extension.

## Short summary

- The extension does not send data to external servers.
- All data is stored locally in the browser (`chrome.storage.local`).
- No analytics, no third parties, no data sales.

## What data does the extension handle?

Locally stored data:

- Saved items: ASIN, title, URL, price, currency, review count, BSR and
  category, verdict/score, saved timestamp.
- Usage stats: install time, inline/popup shown counts, save and history open
  counts, last event timestamps.

Data read from pages:

- The extension reads Amazon product page DOM data (e.g. price, review count,
  Best Sellers Rank) only to compute the verdict.

## Purpose of data handling

- Compute the verdict (score/assessment).
- Manage the saved items list.
- Display local stats on the Debug page.

## Storage and retention

- All data is stored locally in the user's browser.
- Data remains until the user removes it ("Clear all" on the History page,
  "Reset" on the Debug page) or uninstalls the extension.

## Data sharing

- The extension does not transmit data to external servers.
- It does not use third-party services, analytics, or tracking.

## Permissions (Chrome permissions)

- `storage`: store local data (saved items and stats).
- `activeTab` / `tabs`: access the active tab and open the Options page.
- `host_permissions` (Amazon domains): read product page data.

## Contact

For privacy-related questions, contact:
`support@yourdomain.example`
