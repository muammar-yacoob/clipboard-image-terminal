# vhs tape — clipimg demo GIF (https://github.com/charmbracelet/vhs)
# Rendered by promo/record-demo.sh; clipboard is seeded with a 4K test image first.

Output demo.gif

Set Shell "bash"
Set FontSize 22
Set Width 1100
Set Height 620
Set Padding 20
Set Theme "Catppuccin Mocha"
Set TypingSpeed 55ms

Sleep 800ms

Type "clipimg"
Enter
Sleep 3.5s

Type "clipimg status"
Enter
Sleep 4s

Type `claude "look at $(clipimg)"`
Sleep 3s
