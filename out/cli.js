#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const node_fs_1 = require("node:fs");
const commander_1 = require("commander");
const clipboard_1 = require("./lib/clipboard");
const daemon_1 = require("./lib/daemon");
const doctor_1 = require("./lib/doctor");
const help_1 = require("./lib/help");
const logger_1 = require("./lib/logger");
const format_1 = require("./lib/format");
const store_1 = require("./lib/store");
const thumbnail_1 = require("./lib/thumbnail");
const errors_1 = require("./lib/errors");
// out/cli.js sits one level below package.json
function getVersion() {
    try {
        return require('../package.json').version;
    }
    catch {
        return '0.0.0';
    }
}
// "image" / "images" for a count.
const plural = (n) => (n === 1 ? 'image' : 'images');
// The store folder shown as a clickable "clipimg" link (opens it in a file browser).
const storeLink = (dir) => (0, logger_1.hyperlink)(`file://${dir}`, logger_1.fmt.cyan('clipimg'));
// #1e9bd7 — the extension's gallery-banner blue, reused for the `[img #n]` badge.
const BRAND = [30, 155, 215];
// A single self-overwriting status line while we work — only when stderr is a
// TTY, so redirected output stays clean.
const tty = Boolean(process.stderr.isTTY);
function stage(icon, label) {
    if (tty)
        process.stderr.write(`\r\x1b[K${icon} ${label}`);
}
function clearStage() {
    if (tty)
        process.stderr.write('\r\x1b[K');
}
// Colorful, staged feedback for each step of a paste.
function onEvent(event) {
    switch (event.type) {
        case 'reading':
            return void stage(logger_1.fmt.cyan('◇'), logger_1.fmt.cyan('reading clipboard…'));
        case 'compressing':
            return void stage(logger_1.fmt.yellow('❖'), logger_1.fmt.yellow('compressing…'));
        case 'saving':
            return void stage(logger_1.fmt.blue('▸'), logger_1.fmt.blue('saving…'));
        case 'pasted':
            return event; // hand the summary back to the caller for the final line
    }
}
// The colorful `[img #n]` result line, e.g.
//   ◆ [img #3]  ~420 tok · 1024×768 · 42.0 KB  ↓ saved ~1148 (73%)
function pastedLine(n, filePath, s) {
    const badge = logger_1.fmt.bold(logger_1.fmt.rgb(...BRAND, `Img #${n}`));
    const parts = [logger_1.fmt.magenta('◆'), badge];
    if (s) {
        const size = (0, format_1.humanSize)((0, node_fs_1.statSync)(filePath).size);
        parts.push(logger_1.fmt.dim('·'), logger_1.fmt.bold(`~${s.tokens} tok`));
        parts.push(logger_1.fmt.dim('·'), logger_1.fmt.dim(`${s.width}×${s.height}`));
        parts.push(logger_1.fmt.dim('·'), logger_1.fmt.dim(size));
        if (s.savedTokens > 0) {
            const pct = Math.round((s.savedTokens / s.originalTokens) * 100);
            parts.push(' ', logger_1.fmt.green(`↓ saved ~${s.savedTokens} (${pct}%)`));
        }
    }
    return parts.join(' ');
}
// `paste`: read the clipboard once, save it, print the path, exit.
function capture(opts) {
    const quiet = Boolean(opts.quiet);
    try {
        // All logging goes to stderr so stdout stays clean for `claude "$(clipimg paste)"`.
        let summary;
        const filePath = (0, clipboard_1.captureClipboardImage)(opts.dir, quiet ? undefined : (event) => {
            const s = onEvent(event);
            if (s)
                summary = s;
        });
        if (!filePath) {
            clearStage();
            console.error(logger_1.fmt.yellow('No image on clipboard'));
            process.exit(1);
        }
        if (!quiet) {
            const n = (0, clipboard_1.bumpPasteCounter)(opts.dir);
            clearStage();
            console.error(pastedLine(n, filePath, summary));
            // Inline preview when the terminal can render it (VS Code, iTerm2, WezTerm).
            try {
                (0, thumbnail_1.printThumbnail)((0, node_fs_1.readFileSync)(filePath));
            }
            catch { /* preview is best-effort */ }
        }
        // The path goes to stdout so it stays pipeable: `claude "$(clipimg paste)"`.
        console.log(filePath);
    }
    catch (err) {
        clearStage();
        console.error(logger_1.fmt.red(`Clipboard image failed: ${(0, errors_1.errorMessage)(err)}`));
        process.exit(1);
    }
}
// Default command: start the background watcher, or report it's already up.
function startCmd(opts) {
    const res = (0, daemon_1.startDaemon)(opts.dir);
    if (res.started) {
        console.log(`${logger_1.fmt.green('✓')} started ${logger_1.fmt.dim('·')} PID ${logger_1.fmt.bold(String(res.pid))} ` +
            `${logger_1.fmt.dim('·')} watching clipboard ${logger_1.fmt.dim('→')} ${storeLink(opts.dir)}`);
        console.log(logger_1.fmt.dim('  auto-saves new images · `clipimg status` to list · `clipimg stop` to end'));
        console.log(logger_1.fmt.dim('  copy an image in Windows, then press ') + logger_1.fmt.bold('Alt+V') + logger_1.fmt.dim(' in Claude Code to paste it'));
    }
    else {
        const store = (0, store_1.readStore)(opts.dir);
        const up = res.startedAtMs ? (0, format_1.humanDuration)(Date.now() - res.startedAtMs) : '?';
        const noun = plural(store.count);
        console.log(`${logger_1.fmt.yellow('●')} already running ${logger_1.fmt.dim('·')} PID ${logger_1.fmt.bold(String(res.pid))} ` +
            `${logger_1.fmt.dim('·')} up ${up} ${logger_1.fmt.dim('·')} ${store.count} ${noun}`);
    }
}
// `stop`: end the background watcher.
function stopCmd(opts) {
    const res = (0, daemon_1.stopDaemon)(opts.dir);
    if (res.stopped) {
        console.log(`${logger_1.fmt.green('✓')} stopped ${logger_1.fmt.dim('·')} PID ${logger_1.fmt.bold(String(res.pid))}`);
    }
    else {
        console.log(logger_1.fmt.yellow('● watcher not running'));
    }
}
// `status` / `ls`: watcher state + what the on-disk store holds.
function showStatus(opts) {
    const daemon = (0, daemon_1.readDaemon)(opts.dir);
    const store = (0, store_1.readStore)(opts.dir);
    const now = Date.now();
    console.log();
    console.log(`${logger_1.fmt.magenta('◆')} ${storeLink(store.dir)} ${logger_1.fmt.dim('store')}`);
    if (daemon.running) {
        const up = daemon.startedAtMs ? (0, format_1.humanDuration)(now - daemon.startedAtMs) : '?';
        console.log(`  ${logger_1.fmt.green('●')} watcher running ${logger_1.fmt.dim('·')} PID ${logger_1.fmt.bold(String(daemon.pid))} ${logger_1.fmt.dim('·')} up ${up}`);
    }
    else {
        console.log(`  ${logger_1.fmt.dim('○ watcher not running. Start it with `clipimg watch`')}`);
    }
    const noun = plural(store.count);
    const counter = store.counter !== null ? ` ${logger_1.fmt.dim('·')} ${logger_1.fmt.dim(`#${store.counter} pastes`)}` : '';
    console.log(`  ${logger_1.fmt.bold(String(store.count))} ${noun} ${logger_1.fmt.dim('·')} ${(0, format_1.humanSize)(store.totalBytes)} on disk${counter}`);
    if (store.count === 0) {
        console.log();
        console.log(logger_1.fmt.dim('  no saved images yet — copy an image (the watcher auto-saves) or run `clipimg paste`'));
        return;
    }
    console.log();
    const showThumb = (0, thumbnail_1.terminalSupportsInlineImages)(process.stdout);
    store.entries.forEach((e, i) => {
        const idx = logger_1.fmt.dim(`${i + 1}`.padStart(2));
        // Clickable file:// link — opens the image in the default viewer.
        const name = (0, logger_1.hyperlink)(`file://${e.path}`, logger_1.fmt.cyan(e.name.replace(/\.png$/, '').slice(0, 12)));
        const age = (0, format_1.humanAge)(now - e.mtimeMs).padEnd(8);
        const dims = (e.width && e.height ? `${e.width}×${e.height}` : '—').padEnd(11);
        const size = (0, format_1.humanSize)(e.bytes).padEnd(9);
        const tok = e.tokens ? logger_1.fmt.dim(`~${e.tokens} tok`) : '';
        console.log(`  ${idx}  ${name}  ${logger_1.fmt.dim(age)}  ${dims}  ${size} ${tok}`);
        if (showThumb) {
            try {
                (0, thumbnail_1.printThumbnail)((0, node_fs_1.readFileSync)(e.path), process.stdout);
            }
            catch { /* best effort */ }
        }
    });
    console.log();
    console.log(logger_1.fmt.dim('  clear all with `clipimg clear`'));
}
// `clear` / `clean`: wipe the on-disk store.
function clearCmd(opts) {
    const before = (0, store_1.readStore)(opts.dir);
    if (before.count === 0) {
        console.log(`${logger_1.fmt.yellow('Store already empty')} ${logger_1.fmt.dim('·')} ${storeLink(opts.dir)}`);
        return;
    }
    const res = (0, store_1.clearStore)(opts.dir);
    const noun = plural(res.removed);
    console.log(`${logger_1.fmt.green('✓')} Cleared ${logger_1.fmt.bold(String(res.removed))} ${noun} ` +
        `${logger_1.fmt.dim('·')} freed ${(0, format_1.humanSize)(res.freedBytes)} ${logger_1.fmt.dim('·')} ${storeLink(opts.dir)}`);
    console.log(logger_1.fmt.dim('  paste counter reset to 0'));
}
// `logs`: the watcher's activity log — stored plain on disk, colorized here.
function logsCmd(opts) {
    const lines = (0, daemon_1.readDaemonLog)(opts.dir);
    if (lines.length === 0) {
        console.log(`${logger_1.fmt.yellow('No watcher log yet')} ${logger_1.fmt.dim('·')} ${storeLink(opts.dir)}`);
        return;
    }
    for (const line of lines) {
        const m = line.match(/^(\[[^\]]+\])\s?(.*)$/); // "[timestamp] message"
        const ts = m ? logger_1.fmt.dim(m[1]) : '';
        const msg = m ? m[2] : line;
        // A captured-image line gets the same brand-colored `[img #n]` badge as `paste`.
        const img = msg.match(/^(Img #\d+)\s*(.*)$/);
        let painted;
        if (img) {
            painted = `${logger_1.fmt.bold(logger_1.fmt.rgb(...BRAND, img[1]))} ${logger_1.fmt.green(img[2])}`;
        }
        else {
            const paint = /failed|error/i.test(msg) ? logger_1.fmt.red
                : /readable again|started/i.test(msg) ? logger_1.fmt.cyan
                    : /stop/i.test(msg) ? logger_1.fmt.yellow
                        : logger_1.fmt.gray;
            painted = paint(msg);
        }
        console.log(`${ts} ${painted}`.trim());
    }
}
// `doctor` / `deps`: report the clipboard backend tools for this platform.
function doctorCmd() {
    const report = (0, doctor_1.runDoctor)();
    console.log();
    console.log(`${logger_1.fmt.magenta('◆')} ${logger_1.fmt.bold('clipimg doctor')}  ${logger_1.fmt.dim('·')}  platform: ${logger_1.fmt.cyan(report.platform)}`);
    console.log();
    for (const c of report.checks) {
        // Only a *required* tool that isn't ok is a real problem (red ✗). An
        // unavailable optional/alternative is a dim ○ — informative, not alarming.
        const mark = c.status === 'ok' ? logger_1.fmt.green('✓')
            : c.required ? logger_1.fmt.red('✗')
                : logger_1.fmt.dim('○');
        const tag = c.required ? '' : logger_1.fmt.dim(' (optional)');
        console.log(`  ${mark} ${logger_1.fmt.bold(c.name)}${tag}  ${logger_1.fmt.dim(c.role)}`);
        if (c.status !== 'ok' && c.hint)
            console.log(`      ${logger_1.fmt.dim('→')} ${c.hint}`);
    }
    console.log();
    if (report.ok) {
        console.log(logger_1.fmt.green(`  Clipboard capture is available${report.active ? ` via ${report.active}` : ''}.`));
    }
    else {
        console.log(logger_1.fmt.yellow('  Clipboard capture is unavailable — see the fixes above.'));
    }
    console.log(logger_1.fmt.dim('  Note: clipimg never auto-installs system packages (that needs root and varies per distro).'));
    process.exit(report.ok ? 0 : 1);
}
function runCli(argv) {
    // Rich figlet help for a top-level `help`, `-h`, or `--help`; subcommand flags
    // (e.g. `clipimg paste --help`) fall through to commander.
    if (argv[0] === 'help' || argv[0] === '-h' || argv[0] === '--help') {
        (0, help_1.showHelp)();
        process.exit(0);
    }
    const program = new commander_1.Command();
    // `-d` is defined on the root (with the default) and, without a default, on each
    // subcommand — so `optsWithGlobals()` resolves it whether it's placed before the
    // command (`clipimg -d X status`) or after it (`clipimg status -d X`), and the
    // subcommand never shadows the global with a default of its own.
    const subDir = (cmd) => ({ dir: cmd.optsWithGlobals().dir });
    program
        .name('clipimg')
        .description('Save the clipboard image to a file and print its path (WSL, macOS, Linux)')
        .version(getVersion(), '-v, --version')
        .option('-d, --dir <path>', 'output directory', clipboard_1.DEFAULT_OUTPUT_DIR)
        .option('-q, --quiet', 'suppress the staged UI and preview; print only the path')
        .action((opts) => capture(opts));
    program
        .command('paste')
        .alias('grab')
        .description('Alias for the default: capture the clipboard image and print its path')
        .option('-d, --dir <path>', 'output directory')
        .option('-q, --quiet', 'suppress the staged UI and preview; print only the path')
        .action((_opts, cmd) => {
        const o = cmd.optsWithGlobals();
        capture({ dir: o.dir, quiet: o.quiet });
    });
    program
        .command('watch')
        .description('Start a background watcher that auto-saves each new clipboard image')
        .option('-d, --dir <path>', 'output directory')
        .action((_opts, cmd) => startCmd(subDir(cmd)));
    program
        .command('stop')
        .description('Stop the clipboard watcher')
        .option('-d, --dir <path>', 'store directory')
        .action((_opts, cmd) => stopCmd(subDir(cmd)));
    program
        .command('status')
        .aliases(['ls', 'list'])
        .description('Show the watcher state and the saved-image store')
        .option('-d, --dir <path>', 'store directory')
        .action((_opts, cmd) => showStatus(subDir(cmd)));
    program
        .command('logs')
        .description('Show the watcher activity log (colorized)')
        .option('-d, --dir <path>', 'store directory')
        .action((_opts, cmd) => logsCmd(subDir(cmd)));
    program
        .command('clear')
        .alias('clean')
        .description('Delete every saved image and reset the paste counter')
        .option('-d, --dir <path>', 'store directory')
        .action((_opts, cmd) => clearCmd(subDir(cmd)));
    program
        .command('doctor')
        .alias('deps')
        .description('Check the clipboard tools this platform needs')
        .action(() => doctorCmd());
    // A usage error — unknown command, unknown/invalid flag, or a missing value —
    // shows the full help and exits non-zero. `-h`/`--help`/`help` (handled above)
    // and `-v`/`--version` exit 0. Bare `clipimg` runs the default (start) action.
    program.exitOverride();
    program.configureOutput({ writeErr: () => { } }); // we print our own help instead
    const CLEAN_EXIT = new Set(['commander.help', 'commander.helpDisplayed', 'commander.version']);
    try {
        program.parse(process.argv);
    }
    catch (err) {
        const code = err.code ?? '';
        if (CLEAN_EXIT.has(code))
            process.exit(err.exitCode ?? 0);
        (0, help_1.showHelp)();
        process.exit(1);
    }
}
const args = process.argv.slice(2);
if (args[0] === '__watch') {
    // Internal entry: the detached child spawned by `startDaemon` runs the loop.
    (0, daemon_1.runWatchLoop)(args[1] || clipboard_1.DEFAULT_OUTPUT_DIR);
}
else {
    runCli(args);
}
//# sourceMappingURL=cli.js.map