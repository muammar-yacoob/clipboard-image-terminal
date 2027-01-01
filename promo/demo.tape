# vhs tape for the clipimg demo GIF (https://github.com/charmbracelet/vhs)
# Rendered by promo/record-demo.sh, which seeds the clipboard with a 4K test
# image first. The hidden block fixes PATH: vhs starts a bare shell, and
# without /usr/bin the ImageMagick downscale silently falls back to full size.

Output demo.gif

Set Shell "bash"
Set FontSize 22
Set Width 1100
Set Height 620
Set Padding 20
Set Theme "Catppuccin Mocha"
Set TypingSpeed 55ms

Hide
Type "export PATH=/usr/local/bin:/usr/bin:/bin:$HOME/.local/bin:$PATH"
Enter
Sleep 500ms
Type "clear"
Enter
Sleep 500ms
Show

Sleep 800ms

Type "clipimg"
Enter
Sleep 5s

Type "clipimg status"
Enter
Sleep 5s

Type `claude "look at $(clipimg)"`
Sleep 3.5s
