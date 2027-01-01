"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PATCH_PX = void 0;
exports.humanSize = humanSize;
exports.humanDuration = humanDuration;
exports.humanAge = humanAge;
exports.estimateImageTokens = estimateImageTokens;
/** Human-readable byte size, e.g. "42.0 KB". */
function humanSize(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    const units = ['KB', 'MB', 'GB'];
    let n = bytes / 1024;
    let i = 0;
    while (n >= 1024 && i < units.length - 1) {
        n /= 1024;
        i++;
    }
    return `${n.toFixed(1)} ${units[i]}`;
}
/** Compact duration, e.g. "5s", "3m", "2h", "4d". */
function humanDuration(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    if (s < 60)
        return `${s}s`;
    const m = Math.round(s / 60);
    if (m < 60)
        return `${m}m`;
    const h = Math.round(m / 60);
    if (h < 24)
        return `${h}h`;
    return `${Math.round(h / 24)}d`;
}
/** Compact relative age, e.g. "5s ago", "3m ago", "2h ago", "4d ago". */
function humanAge(ms) {
    return `${humanDuration(ms)} ago`;
}
/** Width/height of one vision patch in pixels — Claude bills one token per patch. */
exports.PATCH_PX = 28;
/**
 * Estimate the vision tokens an image costs. Claude reads images in 28×28px
 * patches and charges one token each, so cost depends only on pixel dimensions —
 * not file format or byte size. See platform.claude.com/docs/.../vision.
 */
function estimateImageTokens(width, height) {
    return Math.ceil(width / exports.PATCH_PX) * Math.ceil(height / exports.PATCH_PX);
}
//# sourceMappingURL=format.js.map