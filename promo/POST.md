# Launch post — clipboard-image-terminal

Published 2026-07-30: https://www.npmjs.com/package/clipboard-image-terminal

## Media (attach in this order)

1. `/home/spark/projects/vscode-clipboard-image/promo/hero.png` — 744×285 static card, real output
2. `/home/spark/projects/vscode-clipboard-image/promo/demo.gif` — 108 KB screen recording, 345 frames

Both are genuine captured output from a real 3840×2160 clipboard image, not mockups.
The 67% figure in them is the actual measured saving from that run.

## Copy

```
Screenshot a bug. Save as... pick a folder... find the path...
paste the path... hope you typed it right.

Got tired of it:  claude "look at $(clipimg)"

Copies straight off your clipboard, downscales to a sane
vision-token budget (~66% fewer tokens on a 4K screenshot),
prints the path. VS Code too — Ctrl+Alt+V in the terminal.

Free, MIT.  npm i -g clipboard-image-terminal
```

## Links

- npm: https://www.npmjs.com/package/clipboard-image-terminal
- VS Code Marketplace: https://marketplace.visualstudio.com/items?itemName=muammar-yacoob.clipboard-image-terminal
- Repo: https://github.com/muammar-yacoob/clipboard-image-terminal

## Regenerating the media

- Static card: edit `promo/hero.html`, then
  `google-chrome --headless --screenshot=hero-raw.png --window-size=760,320 --default-background-color=00000000 file://$PWD/hero.html && convert hero-raw.png -trim +repage hero.png`
- GIF: `bash /home/spark/projects/vscode-clipboard-image/promo/record-demo.sh`
