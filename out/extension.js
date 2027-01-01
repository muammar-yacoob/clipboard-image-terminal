"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const clipboard_1 = require("./lib/clipboard");
const errors_1 = require("./lib/errors");
// Yield to the event loop so a progress.report() actually paints before the
// next (synchronous, blocking) step runs.
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
// Turn an already-read clipboard image into a saved file. Only the (potentially
// slow) compression step shows a progress notification — the read already
// happened, and we don't want a notification flashing on every plain-text paste.
async function saveClipboardImage(raw, dir) {
    let finalBuf = raw;
    if ((0, clipboard_1.needsCompression)(raw)) {
        finalBuf = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Clipboard image' }, async (progress) => {
            progress.report({ message: '$(sync~spin) Compressing…' });
            await tick();
            return (0, clipboard_1.compressImage)(raw);
        });
    }
    const filePath = (0, clipboard_1.saveImage)(finalBuf, dir);
    return { filePath, summary: (0, clipboard_1.summarizePaste)(raw, finalBuf) };
}
// A colorful, self-dismissing `[img #n]` confirmation in the status bar.
function showPasted(n, summary) {
    const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, -1);
    const bits = [`$(file-media) Img #${n}`];
    if (summary) {
        bits.push(`~${summary.tokens} tok`);
        if (summary.savedTokens > 0)
            bits.push(`↓ saved ~${summary.savedTokens}`);
    }
    item.text = bits.join('  ');
    item.color = new vscode.ThemeColor('charts.green');
    item.tooltip = summary
        ? `${summary.width}×${summary.height} · ~${summary.tokens} vision tokens`
        : 'Image path pasted';
    item.show();
    setTimeout(() => item.dispose(), 5000);
}
function activate(context) {
    context.subscriptions.push(vscode.commands.registerCommand('clipboard-image.paste', async () => {
        // This is bound to Ctrl+V in the terminal, so it must act like a normal
        // paste whenever the clipboard isn't an image — otherwise it would swallow
        // every text paste. Fall through to the built-in terminal paste in that case.
        const normalPaste = () => vscode.commands.executeCommand('workbench.action.terminal.paste');
        const terminal = vscode.window.activeTerminal;
        // Read first (fast, no UI). A failure here means the capture backend is
        // broken — surface it, but still paste so the keystroke isn't lost.
        let raw;
        try {
            raw = (0, clipboard_1.readClipboardImage)();
        }
        catch (err) {
            vscode.window.showErrorMessage(`Clipboard image failed: ${(0, errors_1.errorMessage)(err)}`);
            await normalPaste();
            return;
        }
        if (!raw || !terminal) {
            await normalPaste();
            return;
        }
        const dir = vscode.workspace
            .getConfiguration('clipboardImage')
            .get('outputDir')
            ?.trim();
        try {
            const result = await saveClipboardImage(raw, dir || undefined);
            terminal.sendText(result.filePath, false);
            showPasted((0, clipboard_1.bumpPasteCounter)(dir || undefined), result.summary);
        }
        catch (err) {
            vscode.window.showErrorMessage(`Clipboard image failed: ${(0, errors_1.errorMessage)(err)}`);
        }
    }));
}
function deactivate() { }
//# sourceMappingURL=extension.js.map