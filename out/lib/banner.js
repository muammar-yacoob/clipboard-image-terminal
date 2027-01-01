"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getBanner = getBanner;
exports.printBanner = printBanner;
const figlet_1 = __importDefault(require("figlet"));
const logger_1 = require("./logger");
// Vivid RGB rainbow colors (one per line)
const lineColors = [
    [255, 100, 100], // Bright Red
    [255, 200, 80], // Orange/Yellow
    [100, 255, 100], // Bright Green
    [100, 200, 255], // Bright Cyan
    [180, 130, 255], // Purple
];
/** Apply vivid rainbow colors (one color per line) */
function applyRainbow(text) {
    const lines = text.split('\n').filter((line) => line.trim());
    return lines
        .map((line, i) => {
        const [r, g, b] = lineColors[i % lineColors.length];
        return logger_1.fmt.rgb(r, g, b, line);
    })
        .join('\n');
}
/** Generate the ClipImg ASCII art banner */
function getBanner() {
    const ascii = figlet_1.default.textSync('ClipImg', {
        font: 'Slant',
        horizontalLayout: 'default',
    });
    return applyRainbow(ascii);
}
/** Print the banner to the console */
function printBanner() {
    console.log(getBanner());
    console.log(logger_1.fmt.dim('  Paste clipboard images as file paths — built for AI coding tools\n'));
}
//# sourceMappingURL=banner.js.map