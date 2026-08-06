#!/usr/bin/env bash
# One-shot demo recorder for clipboard-image-terminal.
# Installs: ttyd + wl-clipboard (Ubuntu apt), vhs (charmbracelet GitHub release
# binary -> ~/.local/bin, ~15 MB), clipimg (your own npm package, via bun -g).
# Then seeds the clipboard with a genuine 4K test image and records demo.gif.
set -euo pipefail

PROMO_DIR="$(cd "$(dirname "$0")" && pwd)"
export PATH="$HOME/.local/bin:$HOME/.bun/bin:$PATH"

echo "==> [1/5] apt deps (ttyd, wl-clipboard) — will prompt for sudo"
sudo apt-get install -y ttyd wl-clipboard

echo "==> [2/5] vhs"
if ! command -v vhs >/dev/null; then
  mkdir -p "$HOME/.local/bin"
  url=$(curl -fsSL https://api.github.com/repos/charmbracelet/vhs/releases/latest \
    | grep -oE '"browser_download_url": *"[^"]*Linux_x86_64\.tar\.gz"' | cut -d'"' -f4 | head -1)
  [ -n "$url" ] || { echo "could not resolve vhs release URL"; exit 1; }
  echo "    downloading $url"
  tmpd=$(mktemp -d)
  curl -fsSL "$url" | tar -xz -C "$tmpd"
  install -m755 "$(find "$tmpd" -name vhs -type f | head -1)" "$HOME/.local/bin/vhs"
  rm -rf "$tmpd"
  command -v vhs >/dev/null || { echo "vhs install failed"; exit 1; }
fi
vhs --version

echo "==> [3/5] clipimg (built from this repo — package is NOT on npm yet)"
if ! command -v clipimg >/dev/null; then
  (cd "$PROMO_DIR/.." && bun install && bun run build)
  printf '#!/usr/bin/env bash\nexec node %s/../out/cli.js "$@"\n' "$PROMO_DIR" > "$HOME/.local/bin/clipimg"
  chmod +x "$HOME/.local/bin/clipimg"
fi
clipimg doctor || true

echo "==> [4/5] seeding clipboard with a real 4K test image"
convert -size 3840x2160 gradient:'#1e1e2e'-'#89b4fa' \
  -gravity center -pointsize 120 -fill white -annotate 0 'bug screenshot 3840x2160' \
  "$PROMO_DIR/testcard-4k.png"
wl-copy -t image/png < "$PROMO_DIR/testcard-4k.png"

echo "==> [5/5] recording (vhs drives its own hidden terminal)"
cd "$PROMO_DIR" && vhs demo.tape

echo
echo "Done: $PROMO_DIR/demo.gif"
ls -lh "$PROMO_DIR/demo.gif"
