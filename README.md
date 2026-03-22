# Focus Reading (AIncorp)

Chrome extension (Manifest V3) that applies a **bionic-reading style**: the opening segment of many words is shown in bold while the remainder stays normal weight. Spacing, punctuation, and wrapping stay native so the page still reads like ordinary text.

## Install (developer mode)

1. Open `chrome://extensions` (or Edge: `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and choose this folder (`aincorp-qr`).

## Use

- Click the toolbar icon to open the popup: turn **Global** on or off, pick **Mode**, and set **This site** to follow global, always on, or always off.
- **Options** (full page): same defaults plus a table of per-host overrides.
- **Keyboard shortcut**: at `chrome://extensions/shortcuts`, assign **Toggle Focus Reading** (suggested: **Alt+Shift+F**). This flips the **global** on/off switch and pings the active tab to refresh.

Settings sync with `chrome.storage.sync` when the user is signed into Chrome.

## Modes

- **Smart** (default): by letter count in the word (apostrophes are not counted): 1–3 none; 4–5 first 1; 6–7 first 2; 8–10 first 3; 11+ first 4.
- **First 1–4**: fixed prefix length (still skips words with three or fewer letters so tiny words stay quiet).

Hyphenated words made only of letters (e.g. `well-known`) are emphasized **per segment** with a normal hyphen between. Tokens with digits (e.g. `elections2024`) bold only the leading letters; pure numbers are unchanged.

## Safety

The content script skips inputs, editors, code blocks, SVG, iframes, extension UI, and nodes already transformed. Disabling or changing mode restores original text from the DOM, then reapplies when needed. A throttled `MutationObserver` handles dynamic pages without constant full rescans.

## Privacy

Processing happens locally in the browser. No analytics or remote API calls are included in this project.

## Files

| Path | Role |
|------|------|
| `manifest.json` | MV3 manifest, content script, command |
| `background.js` | Command handler, storage toggle |
| `content.js` | Apply/restore, observer, storage sync |
| `utils/settings.js` | Storage keys, defaults, effective on/off per host |
| `utils/formatter.js` | Token split + prefix emphasis |
| `utils/dom.js` | Text traversal, skip rules, restore |
| `styles/content.css` | Inline-friendly emphasis styles |
| `popup.*` / `options.*` | UI |
