"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readDaemonLog = readDaemonLog;
exports.readDaemon = readDaemon;
exports.startDaemon = startDaemon;
exports.stopDaemon = stopDaemon;
exports.runWatchLoop = runWatchLoop;
/**
 * Background clipboard watcher.
 *
 * Run bare `clipimg` to start a detached daemon that polls the clipboard and
 * auto-saves every new image into the store (default /tmp/clipboard-images).
 * Running it again reports the existing daemon; `clipimg stop` ends it. A one-off
 * capture that prints a path is still available via `clipimg paste`.
 *
 * State is a single `.daemon.pid` file in the store dir holding "<pid> <startedAtMs>",
 * and the watcher appends activity to `.daemon.log`.
 */
const node_child_process_1 = require("node:child_process");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const clipboard_1 = require("./clipboard");
const format_1 = require("./format");
const PID_FILE = '.daemon.pid';
const LOG_FILE = '.daemon.log';
const POLL_MS = 1000;
const pidPath = (dir) => (0, node_path_1.join)(dir, PID_FILE);
const logPath = (dir) => (0, node_path_1.join)(dir, LOG_FILE);
// A process with this pid exists? kill(pid, 0) sends no signal; it throws ESRCH
// when the process is gone and EPERM when it exists but isn't ours (still alive).
function isAlive(pid) {
    try {
        process.kill(pid, 0);
        return true;
    }
    catch (err) {
        return err.code === 'EPERM';
    }
}
/** Last `maxLines` lines of the watcher log (plain text; colorize on display). */
function readDaemonLog(dir = clipboard_1.DEFAULT_OUTPUT_DIR, maxLines = 40) {
    try {
        return (0, node_fs_1.readFileSync)(logPath(dir), 'utf8').split('\n').filter(Boolean).slice(-maxLines);
    }
    catch {
        return []; // no log yet
    }
}
/** Read the pid file and confirm the process is actually alive. */
function readDaemon(dir = clipboard_1.DEFAULT_OUTPUT_DIR) {
    try {
        const [pidStr, startedStr] = (0, node_fs_1.readFileSync)(pidPath(dir), 'utf8').trim().split(/\s+/);
        const pid = Number.parseInt(pidStr, 10);
        const startedAtMs = Number.parseInt(startedStr, 10);
        if (Number.isFinite(pid) && isAlive(pid)) {
            return { running: true, pid, startedAtMs: Number.isFinite(startedAtMs) ? startedAtMs : null };
        }
    }
    catch { /* no pid file, or unreadable — treat as not running */ }
    return { running: false, pid: null, startedAtMs: null };
}
/**
 * Ensure the watcher is running. Returns `{ started: true }` when a new daemon
 * was spawned, or `{ started: false }` with the existing pid when one was
 * already alive. `scriptPath` is the CLI entry the child re-runs in `__watch`
 * mode (defaults to this process's own script).
 */
function startDaemon(dir = clipboard_1.DEFAULT_OUTPUT_DIR, scriptPath = (0, node_path_1.resolve)(process.argv[1])) {
    const state = readDaemon(dir);
    if (state.running && state.pid) {
        return { started: false, pid: state.pid, startedAtMs: state.startedAtMs };
    }
    (0, node_fs_1.mkdirSync)(dir, { recursive: true });
    const logFd = (0, node_fs_1.openSync)(logPath(dir), 'a');
    const child = (0, node_child_process_1.spawn)(process.execPath, [scriptPath, '__watch', dir], {
        detached: true,
        stdio: ['ignore', logFd, logFd],
    });
    child.unref();
    const pid = child.pid ?? 0;
    (0, node_fs_1.writeFileSync)(pidPath(dir), `${pid} ${Date.now()}\n`);
    return { started: true, pid };
}
/** Stop the watcher (SIGTERM) and remove the pid file. */
function stopDaemon(dir = clipboard_1.DEFAULT_OUTPUT_DIR) {
    const state = readDaemon(dir);
    if (!state.running || !state.pid) {
        try {
            (0, node_fs_1.unlinkSync)(pidPath(dir));
        }
        catch { /* nothing to clean */ }
        return { stopped: false, pid: null };
    }
    try {
        process.kill(state.pid, 'SIGTERM');
    }
    catch { /* already gone */ }
    try {
        (0, node_fs_1.unlinkSync)(pidPath(dir));
    }
    catch { /* best effort */ }
    return { stopped: true, pid: state.pid };
}
/**
 * The long-running watch loop (runs in the detached child). Polls the clipboard
 * every {@link POLL_MS} and saves any newly-seen image. Errors (e.g. clipboard
 * tool missing, WSL interop down) are logged once per outage, not every tick, so
 * the log stays readable. Exits cleanly on SIGTERM/SIGINT.
 */
function runWatchLoop(dir = clipboard_1.DEFAULT_OUTPUT_DIR) {
    (0, node_fs_1.mkdirSync)(dir, { recursive: true });
    const log = (msg) => {
        try {
            (0, node_fs_1.appendFileSync)(logPath(dir), `[${new Date().toISOString()}] ${msg}\n`);
        }
        catch { /* ignore */ }
    };
    log(`watcher started (pid ${process.pid}, polling every ${POLL_MS}ms → ${dir})`);
    let lastHash = null;
    let erroring = false;
    let stopped = false;
    const cleanup = () => {
        if (stopped)
            return;
        stopped = true;
        log('watcher stopping');
        try {
            (0, node_fs_1.unlinkSync)(pidPath(dir));
        }
        catch { /* stop may have removed it already */ }
        process.exit(0);
    };
    process.on('SIGTERM', cleanup);
    process.on('SIGINT', cleanup);
    const tick = () => {
        try {
            const raw = (0, clipboard_1.readClipboardImage)();
            if (erroring) {
                log('clipboard readable again');
                erroring = false;
            }
            if (!raw)
                return;
            // Bridge: Claude Code (a Linux app) reads image/png from the Wayland
            // clipboard, but WSLg only exposes Windows images as image/bmp, which it
            // can't decode. Whenever the clipboard offers an image but no PNG, publish
            // our converted PNG so Alt+V can paste it. This also fires each time WSLg
            // silently clobbers our PNG back to bmp, re-winning the clipboard.
            const types = (0, clipboard_1.clipboardImageTypes)();
            if (types.length && !types.includes('image/png')) {
                const png = (0, clipboard_1.compressImage)(raw);
                try {
                    (0, clipboard_1.copyPngToClipboard)(png);
                    // WSLg may reverse-sync the Windows bmp once more right after; re-assert
                    // shortly after so the PNG is what's actually on the clipboard.
                    setTimeout(() => { try {
                        (0, clipboard_1.copyPngToClipboard)(png);
                    }
                    catch { /* best effort */ } }, 600);
                    log('bridged clipboard image → PNG (Alt+V will paste it)');
                }
                catch (e) {
                    log(`bridge to PNG failed: ${e.message}`);
                }
            }
            // Hash the raw bytes so re-reading an unchanged clipboard is a cheap no-op
            // (skips recompressing/rehashing). saveImage still dedups on disk.
            const hash = (0, clipboard_1.shortHash)(raw);
            if (hash === lastHash)
                return;
            lastHash = hash;
            const finalBuf = (0, clipboard_1.compressImage)(raw);
            const filePath = (0, clipboard_1.saveImage)(finalBuf, dir);
            // Mirror the `[img #n]` line the interactive `paste` prints, so the watcher's
            // captures read the same in `clipimg logs`.
            const n = (0, clipboard_1.bumpPasteCounter)(dir);
            const s = (0, clipboard_1.summarizePaste)(raw, finalBuf);
            const meta = s ? `${s.width}×${s.height} · ${(0, format_1.humanSize)(finalBuf.length)} · ~${s.tokens} tok` : (0, format_1.humanSize)(finalBuf.length);
            log(`Img #${n} saved ${meta} → ${filePath}`);
        }
        catch (err) {
            if (!erroring) {
                erroring = true;
                log(`clipboard read failed: ${err.message}`);
            }
        }
    };
    setInterval(tick, POLL_MS); // keeps the event loop alive
    tick(); // poll once immediately
}
//# sourceMappingURL=daemon.js.map