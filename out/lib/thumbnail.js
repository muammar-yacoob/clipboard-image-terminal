"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.terminalSupportsInlineImages = terminalSupportsInlineImages;
exports.inlineImage = inlineImage;
exports.printThumbnail = printThumbnail;
const DEFAULT_BOX = { cols: 30, rows: 10 };
/**
 * True when `stream` is an interactive terminal known to render iTerm2 inline
 * images. Conservative on purpose: a false negative just skips the preview,
 * a false positive dumps base64 at the user.
 */
function terminalSupportsInlineImages(stream = process.stderr) {
    if (!stream.isTTY)
        return false; // piped/redirected — nothing to render into
    // tmux/screen need explicit passthrough wrapping we don't emit; skip them.
    if (process.env.TMUX || /screen|tmux/.test(process.env.TERM ?? ''))
        return false;
    const term = process.env.TERM_PROGRAM;
    return term === 'vscode' || term === 'iTerm.app' || term === 'WezTerm';
}
/**
 * Encode PNG bytes as an iTerm2 inline-image escape sequence, scaled to fit
 * within `box` while preserving aspect ratio.
 */
function inlineImage(png, box = DEFAULT_BOX) {
    const args = [
        'inline=1',
        `size=${png.length}`,
        `width=${box.cols}`,
        `height=${box.rows}`,
        'preserveAspectRatio=1',
    ].join(';');
    // OSC 1337 ; File = <args> : <base64> BEL
    return `\x1b]1337;File=${args}:${png.toString('base64')}\x07`;
}
/**
 * Write a thumbnail of `png` to `stream` if the terminal supports it. Returns
 * whether anything was drawn, so the caller can adjust surrounding spacing.
 */
function printThumbnail(png, stream = process.stderr) {
    if (!terminalSupportsInlineImages(stream))
        return false;
    stream.write(inlineImage(png) + '\n');
    return true;
}
//# sourceMappingURL=thumbnail.js.map