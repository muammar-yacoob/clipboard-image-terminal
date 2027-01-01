[//]: # (Constants)
[coffee-link]: https://buymeacoffee.com/spark88
[issues-link]: https://github.com/muammar-yacoob/clipboard-image-terminal/issues
[fork-link]: https://github.com/muammar-yacoob/clipboard-image-terminal/fork
[stars-link]: https://github.com/muammar-yacoob/clipboard-image-terminal/stargazers
[npm-link]: https://www.npmjs.com/package/clipboard-image-terminal

<div align="center">
  <img src="https://raw.githubusercontent.com/muammar-yacoob/clipboard-image-terminal/main/src/res/icon.png" width="140" alt="Clipboard Image to Terminal logo">

  <h1>Clipboard Image to Terminal</h1>

  <h3>Paste clipboard images as file paths, built for AI coding tools</h3>

  [![npm](https://img.shields.io/npm/v/clipboard-image-terminal?logo=npm&logoColor=white&color=red)][npm-link]
  [![Buy Me Coffee](https://img.shields.io/badge/Buy%20Me-Coffee-green?logo=buy-me-a-coffee&logoColor=white)][coffee-link]
  [![Report Bug](https://img.shields.io/badge/Report-Bug-red?logo=github&logoColor=white)][issues-link]
  [![GitHub Stars](https://img.shields.io/github/stars/muammar-yacoob/clipboard-image-terminal?style=social)][stars-link]
</div>

<div align="center">
  <img src="promo/demo.gif" width="700" alt="Copying an image, then handing its path to an AI tool">
</div>

---

AI coding tools can't see an image you copy until it's a file on disk, and on **WSL** the Linux side can't read the Windows clipboard at all. Copy an image, run `clipimg`, and it saves a PNG and prints the path. Works on WSL/Windows, macOS and Linux.

## Install

```sh
npm install -g github:muammar-yacoob/clipboard-image-terminal
claude "look at $(clipimg)"   # copy an image first, then run this
```

The npm release (`npm install -g clipboard-image-terminal`) is 0.3.1 from July 2026 and predates the Linux downscale, so install from GitHub until a new version is published.

The path goes to stdout and everything else to stderr, so `$(clipimg)` is safe to nest. `-d ./shots` sets the directory, `-q` prints the path alone.

Oversized images are downscaled to a vision-token budget before saving, so you aren't paying for resolution the model discards. Saved images are named by content hash and pruned after 7 days.

## Commands

| Command | What it does |
|---|---|
| `clipimg` | Save the clipboard image and print its path |
| `clipimg watch` / `stop` | Auto-save each new clipboard image in the background |
| `clipimg status` | Show the store and the watcher state |
| `clipimg logs` | Show the watcher's activity log |
| `clipimg clear` | Delete saved images and reset the counter |
| `clipimg doctor` | Check the clipboard tools this platform needs |

## Requirements

Node.js 20 or later, plus a clipboard reader, because Node can't read image bytes from the clipboard itself:

| Platform | Needs |
|---|---|
| WSL / Windows | `powershell.exe`, already there |
| macOS | `osascript`, already there |
| Linux | `wl-clipboard` (Wayland) or `xclip` (X11) |

ImageMagick enables the downscale on Linux; without it images save at full size. On WSL, if Windows interop is broken, clipimg reads the clipboard through WSLg instead. Run `clipimg doctor` to see what's missing.

## VS Code extension

Not on the Marketplace yet, so build it yourself. Focus the terminal and press `Ctrl+Alt+V` to type the image path into it.

```sh
git clone https://github.com/muammar-yacoob/clipboard-image-terminal
cd clipboard-image-terminal && bun install && bun run package
code --install-extension clipboard-image-terminal-*.vsix
```

## Development

```sh
bun install && bun run build && bun test
```

## Support & Contributions

Star the repo and I power up like Mario.<br>
Devs run on [coffee][coffee-link].<br>
[Contributions][fork-link] are welcome.

---
<div align="center">
<sub>Released under <a href="https://github.com/muammar-yacoob/clipboard-image-terminal/blob/main/LICENSE">MIT License</a> | <a href="https://github.com/muammar-yacoob/clipboard-image-terminal/blob/main/PRIVACY.md">Privacy Policy</a></sub>
</div>
