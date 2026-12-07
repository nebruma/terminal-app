<p align="center"><img src="https://raw.githubusercontent.com/nebruma/.github/main/assets/logo.svg" width="96" alt="Nebruma logo" /></p>

# Nebruma for macOS Terminal

A dark, vibrant space colour scheme for macOS Terminal.app, with a light flavour. Profiles include background, text, bold text, cursor, selection and all 16 ANSI colours encoded as native `NSKeyedArchiver` `NSColor` archives.

| Flavour | Profile | Appearance |
| --- | --- | --- |
| Nebruma Dark | `themes/Nebruma Dark.terminal` | dark |
| Nebruma Light | `themes/Nebruma Light.terminal` | light |

## Install

1. Download or clone this repository.
2. Double-click `themes/Nebruma Dark.terminal` or `themes/Nebruma Light.terminal` to import the profile into Terminal.app (or open **Terminal → Settings → Profiles**, click the **⋯** button at the bottom of the profile list and choose **Import…**).
3. Select the imported profile and click **Default** to make it your default terminal profile.

## Develop

```sh
npm install
npm run build   # regenerate themes/Nebruma Dark.terminal and themes/Nebruma Light.terminal
npm test        # lint plists with plutil and verify every archived NSColor
```

## Licence

MIT
