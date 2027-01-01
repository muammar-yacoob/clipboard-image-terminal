"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readStore = readStore;
exports.clearStore = clearStore;
/**
 * Introspection and management for the on-disk image store.
 *
 * `clipimg` is a one-shot CLI, not a daemon — it holds NOTHING in RAM between
 * runs and has no background process to start, stop, or keep alive. Its only
 * persistent state is the PNGs saved in the output dir (default
 * /tmp/clipboard-images), each named by content hash, plus a `.paste-count`
 * file. That directory is the "memory" users want to inspect and clear, so
 * these helpers report and wipe it.
 */
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const clipboard_1 = require("./clipboard");
const format_1 = require("./format");
const COUNTER_FILE = '.paste-count';
// Read just the first 24 bytes (PNG signature + IHDR) so listing a big store
// never has to slurp every image into memory just to learn its dimensions.
function readPngHeader(path) {
    let fd = null;
    try {
        fd = (0, node_fs_1.openSync)(path, 'r');
        const buf = Buffer.alloc(24);
        const read = (0, node_fs_1.readSync)(fd, buf, 0, 24, 0);
        return read >= 24 ? buf : null;
    }
    catch {
        return null;
    }
    finally {
        if (fd !== null) {
            try {
                (0, node_fs_1.closeSync)(fd);
            }
            catch { /* already closed */ }
        }
    }
}
/**
 * Snapshot the store at `dir`: every saved `.png`, sorted newest-first, with the
 * total on-disk size and the lifetime paste counter. A missing/empty dir yields
 * a zeroed summary rather than throwing.
 */
function readStore(dir = clipboard_1.DEFAULT_OUTPUT_DIR) {
    let names = [];
    try {
        names = (0, node_fs_1.readdirSync)(dir).filter((n) => n.endsWith('.png'));
    }
    catch { /* dir doesn't exist yet — treat as empty */ }
    const entries = [];
    let totalBytes = 0;
    for (const name of names) {
        const path = (0, node_path_1.join)(dir, name);
        try {
            const st = (0, node_fs_1.statSync)(path);
            const header = readPngHeader(path);
            const dims = header ? (0, clipboard_1.pngDimensions)(header) : null;
            entries.push({
                name,
                path,
                bytes: st.size,
                mtimeMs: st.mtimeMs,
                width: dims?.width ?? null,
                height: dims?.height ?? null,
                tokens: dims ? (0, format_1.estimateImageTokens)(dims.width, dims.height) : null,
            });
            totalBytes += st.size;
        }
        catch { /* skip anything we can't stat */ }
    }
    entries.sort((a, b) => b.mtimeMs - a.mtimeMs);
    let counter = null;
    try {
        const n = parseInt((0, node_fs_1.readFileSync)((0, node_path_1.join)(dir, COUNTER_FILE), 'utf8'), 10);
        counter = Number.isFinite(n) ? n : null;
    }
    catch { /* no counter file yet */ }
    return { dir, count: entries.length, totalBytes, counter, entries };
}
/**
 * Delete every saved image in `dir` and reset the paste counter. Best-effort:
 * files that can't be removed are skipped. Returns how many were deleted and how
 * many bytes that freed.
 */
function clearStore(dir = clipboard_1.DEFAULT_OUTPUT_DIR) {
    let removed = 0;
    let freedBytes = 0;
    let names = [];
    try {
        names = (0, node_fs_1.readdirSync)(dir);
    }
    catch {
        return { removed, freedBytes }; // nothing to clear
    }
    for (const name of names) {
        if (!name.endsWith('.png'))
            continue;
        const path = (0, node_path_1.join)(dir, name);
        try {
            freedBytes += (0, node_fs_1.statSync)(path).size;
            (0, node_fs_1.unlinkSync)(path);
            removed += 1;
        }
        catch { /* skip files we can't remove */ }
    }
    // Reset the [img #n] counter so a wiped store starts numbering from 1 again.
    try {
        (0, node_fs_1.unlinkSync)((0, node_path_1.join)(dir, COUNTER_FILE));
    }
    catch { /* no counter file */ }
    return { removed, freedBytes };
}
//# sourceMappingURL=store.js.map