// Generates the Mygram launcher icons as PNG files.
// Pure JS (bun/node): no ImageMagick, no Python needed.
// Artwork: rounded-square / round gradient tile with a white speech bubble.
// The Telegram paper plane logo is NOT used.

import { deflateSync } from "node:zlib";
import { writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RES = join(ROOT, "TMessagesProj/src/main/res");

const DENSITIES = {
    mdpi: 48,
    hdpi: 72,
    xhdpi: 96,
    xxhdpi: 144,
    xxxhdpi: 192,
};

// ---- PNG encoder -------------------------------------------------------
const crcTable = (() => {
    const t = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c;
    }
    return t;
})();

function crc32(buf) {
    let c = -1;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
}

function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
    const stride = width * 4;
    const raw = Buffer.alloc((stride + 1) * height);
    for (let y = 0; y < height; y++) {
        raw[y * (stride + 1)] = 0; // filter: none
        Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(
            raw,
            y * (stride + 1) + 1
        );
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // RGBA
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk("IHDR", ihdr),
        chunk("IDAT", deflateSync(raw, { level: 9 })),
        chunk("IEND", Buffer.alloc(0)),
    ]);
}

// ---- drawing -----------------------------------------------------------
const START = [13, 148, 136]; // teal
const END = [67, 56, 202]; // indigo

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;

function inRoundedRect(x, y, r) {
    // square 0..1 with corner radius r
    const cx = Math.min(Math.max(x, r), 1 - r);
    const cy = Math.min(Math.max(y, r), 1 - r);
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= r * r;
}

function inCircle(x, y, cx, cy, r) {
    const dx = x - cx;
    const dy = y - cy;
    return dx * dx + dy * dy <= r * r;
}

function inTriangle(x, y, ax, ay, bx, by, cx, cy) {
    const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by);
    const d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy);
    const d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
    const neg = d1 < 0 || d2 < 0 || d3 < 0;
    const pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
}

/**
 * @param {number} size  output pixels
 * @param {"square"|"round"|"foreground"|"background"|"background-round"} kind
 */
function render(size, kind) {
    const SS = 4;
    const n = size * SS;
    const out = Buffer.alloc(size * size * 4);

    const transparentBg = kind === "foreground";
    const round = kind === "round" || kind === "background-round";
    const onlyBg = kind === "background" || kind === "background-round";
    const contentScale = kind === "foreground" ? 0.9 : 1.0;
    const contentShift = (1 - contentScale) / 2;

    const acc = new Float32Array(size * size * 4);

    for (let py = 0; py < size; py++) {
        for (let px = 0; px < size; px++) {
            for (let dy = 0; dy < SS; dy++) {
                for (let dx = 0; dx < SS; dx++) {
            const sx = px * SS + dx;
            const sy = py * SS + dy;
            const u = (sx + 0.5) / n;
            const v = (sy + 0.5) / n;

            // background tile
            let bgA = 1;
            if (transparentBg) bgA = 0;
            else if (round) bgA = inCircle(u, v, 0.5, 0.5, 0.5) ? 1 : 0;
            else bgA = inRoundedRect(u, v, 0.22) ? 1 : 0;

            const t = clamp01((u + v) / 2);
            let r = lerp(START[0], END[0], t);
            let g = lerp(START[1], END[1], t);
            let b = lerp(START[2], END[2], t);
            let a = bgA;

            if (!onlyBg) {
                // speech bubble in content space
                const cu = (u - contentShift) / contentScale;
                const cv = (v - contentShift) / contentScale;
                const bubble =
                    inCircle(cu, cv, 0.5, 0.43, 0.29) ||
                    inTriangle(cu, cv, 0.36, 0.58, 0.33, 0.83, 0.56, 0.64);
                if (bubble) {
                    r = 255;
                    g = 255;
                    b = 255;
                    a = 1;
                    // inner dot in tile colour
                    if (inCircle(cu, cv, 0.5, 0.42, 0.09)) {
                        const tt = clamp01((u + v) / 2);
                        r = lerp(START[0], END[0], tt);
                        g = lerp(START[1], END[1], tt);
                        b = lerp(START[2], END[2], tt);
                        a = 1;
                    }
                }
            }

            const i = (py * size + px) * 4;
            acc[i] += r * a;
            acc[i + 1] += g * a;
            acc[i + 2] += b * a;
            acc[i + 3] += a;
                }
            }
        }
    }

    const per = SS * SS;
    for (let i = 0; i < size * size; i++) {
        const asum = acc[i * 4 + 3];
        const a = asum / per;
        if (asum > 0) {
            out[i * 4] = Math.round(acc[i * 4] / asum);
            out[i * 4 + 1] = Math.round(acc[i * 4 + 1] / asum);
            out[i * 4 + 2] = Math.round(acc[i * 4 + 2] / asum);
        }
        out[i * 4 + 3] = Math.round(a * 255);
    }
    return encodePng(size, size, out);
}

// file name -> kind
const FILES = {
    "ic_launcher.png": "square",
    "ic_launcher_round.png": "round",
    "icon_foreground.png": "foreground",
    "icon_foreground_round.png": "foreground",
    "icon_foreground_sa.png": "foreground",
    "icon_background_clip.png": "background",
    "icon_background_clip_round.png": "background-round",
};

for (let n = 2; n <= 6; n++) {
    FILES[`icon_${n}_launcher.png`] = "square";
    FILES[`icon_${n}_launcher_round.png`] = "round";
    FILES[`icon_${n}_foreground.png`] = "foreground";
    FILES[`icon_${n}_foreground_round.png`] = "foreground";
    FILES[`icon_${n}_foreground_sa.png`] = "foreground";
    FILES[`icon_${n}_background_sa.png`] = "background";
}

let written = 0;
for (const [density, size] of Object.entries(DENSITIES)) {
    const dir = join(RES, `mipmap-${density}`);
    for (const [name, kind] of Object.entries(FILES)) {
        const target = join(dir, name);
        if (!existsSync(dir)) continue;
        writeFileSync(target, render(size, kind));
        written++;
    }
}
console.log(`wrote ${written} icon files`);
