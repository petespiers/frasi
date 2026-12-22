# Frasi 🇮🇹

A personal book of Italian phrases with English translations — a tiny, zero-dependency progressive web app (PWA) that works offline and installs to your phone or desktop.

**Frasi** means *phrases* or *sayings* in Italian.

## Features

- 📚 **1,600+ phrases** across 16 categories (General Conversation, Travel & Sightseeing, Food & Shopping, Technology & Computing, Verbs, Numbers, Slang, and more)
- ➕ **Add your own phrases** — the ＋ button opens a form where you can type a phrase (Italian, English translation and notes) and save it to your device in the My Phrases category
- 🔍 **Instant search** across Italian, English, notes, and conjugated verb forms
- ⭐ **Favourites** — star phrases you want to practise and filter to just those
- 🔊 **Text-to-speech** pronunciation using the browser's built-in speech synthesis (Italian voice) — on iPhone, the Ring/Silent switch must be in the **ring** position for speaker audio (iOS mutes speech synthesis in silent mode; see [INSTALL-IOS.md](INSTALL-IOS.md))
- 📖 **Verb conjugation tables** — expandable tense grids (presente, passato prossimo, etc.) with per-tense audio
- 🃏 **Card view** with tap-to-reveal translations, plus a **list view** for browsing
- ⤨ **Shuffle** mode for spaced repetition-style drilling
- 📱 **Swipe gestures** and full **keyboard shortcuts** for fast review
- 🌙 Dark and light themes
- 📴 **Fully offline** — installable as a PWA with a service worker; phrases are cached in `localStorage` as a safety net
- 🚫 **No build step, no frameworks, no dependencies** — just HTML, CSS, and vanilla JavaScript

## Getting started

There is nothing to build or install. Any static file server will do:

```bash
# from the repository root
python -m http.server 8000
# or
npx serve .
```

Then open <http://localhost:8000> in your browser.

> Opening `index.html` directly from disk (`file://`) won't work in most browsers because the phrase data is loaded with `fetch()` and the service worker requires an HTTP origin.

### Install on your phone

Serve the app over HTTPS (e.g. GitHub Pages) and use your browser's **Add to Home Screen** / **Install app** option. It then runs fullscreen and works offline.

For step-by-step instructions, see [INSTALL-ANDROID.md](INSTALL-ANDROID.md) or [INSTALL-IOS.md](INSTALL-IOS.md).

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` / `Enter` | Show / hide translation |
| `←` / `→` | Previous / next phrase |
| `f` | Toggle favourite |
| `s` | Shuffle |
| `Esc` | Clear search |

## Project structure

```
frasi/
├── index.html            # App shell
├── app.js                # All application logic (vanilla JS, no dependencies)
├── styles.css            # Styling and themes
├── phrases.json           # The phrase book — edit this to add/change phrases
├── manifest.webmanifest  # PWA manifest
├── sw.js                 # Service worker for offline caching
├── icons/                # App icons
└── tools/
    └── make-icons.html   # Utility page for generating icon sizes
```

## Adding phrases in the app

The ＋ button in the top bar opens the **Add a Custom Phrase** form:

- **Italian / English** — typed with the keyboard.
- **Notes** — optional free text.
- **Save phrase** stores it in `localStorage` under `frasi.customPhrases`, always in the **My Phrases** category (its chip sits just after Verbs). Custom phrases are merged into the phrase book on screen (search, chips, shuffle and list view all include them). Each saved phrase is flagged `custom: true` so user additions can be identified and exported back into `phrases.json` later. After saving, the app switches to the My Phrases category and displays the newly added phrase.
- **Deleting** — custom phrases can be removed with the 🗑 Delete button on the card, or the 🗑 button next to a row in list view. Deletion applies immediately (no confirmation prompt) and only affects user-added phrases.

## Editing the phrase book

All phrases live in [`phrases.json`](phrases.json). Each entry looks like:

```json
{
  "id": "grazie",
  "category": "General Conversation",
  "italian": "Grazie",
  "english": "Thank you",
  "notes": "Very common"
}
```

| Field | Required | Description |
| --- | --- | --- |
| `id` | no | Unique identifier (used for favourites). Generated from the phrase if omitted. |
| `category` | no | Category chip shown on the card. Defaults to `Uncategorised`. |
| `italian` | yes* | The Italian phrase. |
| `english` | yes* | The English translation. |
| `notes` | no | Usage notes shown under the translation. |
| `tags` | no | Optional array of extra search keywords. |
| `conjugations` | no | Optional verb conjugation tables (see below). |

\* At least one of `italian` / `english` must be present for an entry to load.

Verb entries can include a `conjugations` object keyed by tense, each with a `label`, optional English `en` name, and a `forms` object mapping person (`io`, `tu`, `lui`, `noi`, `voi`, `loro`) to the conjugated form. Conjugated forms are included in search.

The app fetches `phrases.json` fresh on every load, so simply editing and committing the file is enough — no rebuild needed.

## License

Released under the [MIT Licence](LICENSE) © 2026 petespiers.

In short: you're free to use, modify, and distribute this project — including commercially — as long as the copyright notice is preserved.