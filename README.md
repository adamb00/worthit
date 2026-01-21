# WorthIt?

One-click Amazon product sanity check Chrome extension. The popup reads the
current product page data, computes a score, and can also render an inline
panel on the product page. Saved items are managed on a separate History page.

## Key features

- Popup: "Worth it?" action, verdict (score + reasons), save and open history.
- Inline panel: automatic display on Amazon product pages.
- History/Options: saved items list, filtering, open and remove.
- Debug page: local usage stats (inline/popup shown, saves, etc.).

## Supported sites

Amazon product pages on the following domains:
`amazon.com`, `amazon.de`, `amazon.co.uk`, `amazon.it`, `amazon.fr`,
`amazon.es`, `amazon.nl`, `amazon.se`, `amazon.pl`.

## Pages / entry points

- Popup: `index.html` (manifest action popup)
- Options/History: `options.html`

## Data handling (short)

- All data is stored locally in `chrome.storage.local`.
- No external server, no analytics, no data sent out.
- Details: `PRIVACY_POLICY.md`

## Project structure

- `src/popup/` - popup UI and logic
- `src/content/` - content script, Amazon DOM extraction
- `src/InlinePanel.tsx` - inline panel component
- `src/options/` - History page
- `src/debug/` - Debug page
- `src/background/` - service worker
- `src/shared/` - shared types, storage, stats, verdict logic

## Development

Prerequisites: Node.js + pnpm.

```bash
pnpm install
```

### Dev mode

```bash
pnpm dev
```

1. Open `chrome://extensions`, enable Developer Mode.
2. "Load unpacked" -> select the `dist` folder.
3. Reload the extension after code changes if needed.

### Build

```bash
pnpm build
```

Build output goes to `dist/`.

### Lint

```bash
pnpm lint
```

## Debug

Open the debug page here:
`chrome-extension://<EXT_ID>/debug.html`

## Known gaps / TODO

- No automated tests.
- Verdict logic and scoring need further tuning.
