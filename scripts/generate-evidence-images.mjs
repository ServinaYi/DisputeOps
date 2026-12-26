import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const OUT_DIR = path.resolve(process.cwd(), "public", "evidence");
const WIDTH = 640;
const HEIGHT = 420;

// Minimal CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgb) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB color type
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter type 0
    rgb.copy(raw, rowStart + 1, y * width * 3, (y + 1) * width * 3);
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

class Canvas {
  constructor(width, height, bgColor) {
    this.width = width;
    this.height = height;
    this.buf = Buffer.alloc(width * height * 3);
    this.fillRect(0, 0, width, height, bgColor);
  }

  setPixel(x, y, [r, g, b], alpha = 1) {
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || xi >= this.width || yi < 0 || yi >= this.height) return;
    const idx = (yi * this.width + xi) * 3;
    if (alpha >= 1) {
      this.buf[idx] = r;
      this.buf[idx + 1] = g;
      this.buf[idx + 2] = b;
    } else {
      const inv = 1 - alpha;
      this.buf[idx] = Math.round(this.buf[idx] * inv + r * alpha);
      this.buf[idx + 1] = Math.round(this.buf[idx + 1] * inv + g * alpha);
      this.buf[idx + 2] = Math.round(this.buf[idx + 2] * inv + b * alpha);
    }
  }

  fillRect(x, y, w, h, color, alpha = 1) {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.ceil(x + w));
    const y1 = Math.min(this.height, Math.ceil(y + h));
    for (let py = y0; py < y1; py += 1) {
      for (let px = x0; px < x1; px += 1) {
        this.setPixel(px, py, color, alpha);
      }
    }
  }

  strokeRect(x, y, w, h, thickness, color, alpha = 1) {
    this.fillRect(x, y, w, thickness, color, alpha);
    this.fillRect(x, y + h - thickness, w, thickness, color, alpha);
    this.fillRect(x, y, thickness, h, color, alpha);
    this.fillRect(x + w - thickness, y, thickness, h, color, alpha);
  }

  fillCircle(cx, cy, r, color, alpha = 1) {
    const r2 = r * r;
    const x0 = Math.max(0, Math.floor(cx - r));
    const y0 = Math.max(0, Math.floor(cy - r));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + r));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + r));
    for (let py = y0; py <= y1; py += 1) {
      for (let px = x0; px <= x1; px += 1) {
        const dx = px - cx;
        const dy = py - cy;
        if (dx * dx + dy * dy <= r2) {
          this.setPixel(px, py, color, alpha);
        }
      }
    }
  }

  drawLine(x0, y0, x1, y1, thickness, color, alpha = 1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    const half = thickness / 2;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      this.fillCircle(x, y, half, color, alpha);
    }
  }

  drawGrid(step, color, alpha = 0.08) {
    for (let x = 0; x < this.width; x += step) {
      this.fillRect(x, 0, 1, this.height, color, alpha);
    }
    for (let y = 0; y < this.height; y += step) {
      this.fillRect(0, y, this.width, 1, color, alpha);
    }
  }

  drawCardboardBox(x, y, w, h) {
    // Corrugated cardboard base + flaps
    this.fillRect(x, y, w, h, [196, 154, 108]);
    this.fillRect(x, y, w, 26, [176, 134, 88]);
    this.strokeRect(x, y, w, h, 3, [140, 100, 60]);
    // Packing tape strip
    this.fillRect(x + w * 0.44, y, w * 0.12, h, [225, 205, 165], 0.6);
  }
}

const PALETTE = {
  bgSlate: [241, 245, 249],
  tableWood: [226, 214, 196],
  white: [255, 255, 255],
  darkSlate: [15, 23, 42],
  slate500: [100, 116, 139],
  rose600: [225, 29, 72],
  amber500: [245, 158, 11],
  emerald600: [5, 150, 105],
  steel: [148, 163, 184],
  darkSteel: [51, 65, 85],
  glass: [219, 234, 254],
};

function drawHeaderBar(canvas, accentColor, markerBlocks) {
  canvas.fillRect(0, 0, WIDTH, 44, PALETTE.darkSlate);
  canvas.fillRect(16, 12, 18, 20, accentColor);
  for (let i = 0; i < markerBlocks; i += 1) {
    canvas.fillRect(50 + i * 24, 16, 16, 12, [203, 213, 225]);
  }
  canvas.fillRect(WIDTH - 130, 12, 110, 20, accentColor);
}

// DSP-1001: Mismatched item (broken ceramic mug + tungsten bulb instead of LED desk lamp)
function generateDsp1001() {
  const c = new Canvas(WIDTH, HEIGHT, PALETTE.bgSlate);
  c.fillRect(0, 285, WIDTH, 135, PALETTE.tableWood);
  c.drawGrid(32, PALETTE.darkSlate, 0.04);
  drawHeaderBar(c, PALETTE.rose600, 5);

  // Open shipping box
  c.drawCardboardBox(75, 115, 240, 210);
  // Broken ceramic mug (wrong product - not LED lamp)
  c.fillRect(355, 155, 130, 145, [248, 250, 252]);
  c.strokeRect(355, 155, 130, 145, 4, PALETTE.slate500);
  // Handle of mug
  c.strokeRect(482, 185, 36, 75, 8, [226, 232, 240]);
  // Crack lines on mug
  c.drawLine(395, 162, 430, 235, 3, PALETTE.darkSlate);
  c.drawLine(430, 235, 410, 290, 3, PALETTE.darkSlate);
  // Broken shard on table
  c.fillRect(520, 275, 46, 30, [248, 250, 252]);
  c.strokeRect(520, 275, 46, 30, 2, PALETTE.slate500);

  // Red SKU mismatch inspection frame
  c.strokeRect(335, 125, 250, 205, 4, PALETTE.rose600);
  c.drawLine(348, 138, 378, 168, 5, PALETTE.rose600);
  c.drawLine(378, 138, 348, 168, 5, PALETTE.rose600);

  return encodePng(WIDTH, HEIGHT, c.buf);
}

// DSP-1002: Stainless tumbler 500ml with clear lower-body dent
function generateDsp1002() {
  const c = new Canvas(WIDTH, HEIGHT, PALETTE.bgSlate);
  c.fillRect(0, 295, WIDTH, 125, [232, 224, 212]);
  c.drawGrid(32, PALETTE.darkSlate, 0.04);
  drawHeaderBar(c, PALETTE.emerald600, 4);

  // Dented parcel box on left
  c.drawCardboardBox(60, 140, 200, 180);
  c.drawLine(60, 190, 130, 225, 5, [110, 75, 40]);

  // Tumbler 500ml metallic cylinder
  c.fillRect(355, 95, 120, 235, PALETTE.steel);
  c.fillRect(365, 95, 25, 235, [203, 213, 225]); // metallic highlight
  c.fillRect(350, 80, 130, 24, PALETTE.darkSlate); // black lid
  c.strokeRect(355, 95, 120, 235, 3, PALETTE.darkSteel);

  // Clear visible dent on lower body
  c.fillCircle(450, 260, 28, [71, 85, 105]);
  c.fillCircle(456, 260, 18, [30, 41, 59]);
  c.strokeRect(410, 222, 85, 76, 4, PALETTE.emerald600);

  return encodePng(WIDTH, HEIGHT, c.buf);
}

// DSP-1003: Kitchen rack bar with minor/ambiguous scratch & dim framing
function generateDsp1003() {
  const c = new Canvas(WIDTH, HEIGHT, [215, 220, 226]);
  c.fillRect(0, 285, WIDTH, 135, [190, 185, 178]);
  drawHeaderBar(c, PALETTE.amber500, 3);

  // Dark matte kitchen rack bars
  c.fillRect(100, 145, 440, 24, PALETTE.darkSteel);
  c.fillRect(100, 235, 440, 24, PALETTE.darkSteel);
  c.fillRect(120, 120, 22, 185, PALETTE.darkSlate);
  c.fillRect(498, 120, 22, 185, PALETTE.darkSlate);

  // Very subtle cosmetic scratch
  c.drawLine(285, 152, 330, 160, 2, [203, 213, 225], 0.85);
  c.strokeRect(265, 132, 90, 50, 3, PALETTE.amber500);

  return encodePng(WIDTH, HEIGHT, c.buf);
}

// DSP-1004: Stock-style Air Fryer 4L with duplicate recycled hash signature markers
function generateDsp1004() {
  const c = new Canvas(WIDTH, HEIGHT, [252, 252, 253]);
  c.drawGrid(24, PALETTE.rose600, 0.05);
  drawHeaderBar(c, PALETTE.rose600, 6);

  // Studio air fryer silhouette
  c.fillRect(210, 95, 220, 265, [30, 41, 59]);
  c.fillRect(225, 110, 190, 65, [15, 23, 42]); // digital display
  c.fillRect(255, 130, 130, 24, [56, 189, 248]); // LED clock bar
  // Basket & handle
  c.fillRect(225, 215, 190, 130, [51, 65, 85]);
  c.fillRect(298, 240, 44, 90, [148, 163, 184]);

  // Duplicate stock watermark / hash alert corners
  c.strokeRect(185, 80, 270, 295, 5, PALETTE.rose600);
  c.fillRect(185, 80, 68, 22, PALETTE.rose600);
  c.fillRect(387, 353, 68, 22, PALETTE.rose600);

  return encodePng(WIDTH, HEIGHT, c.buf);
}

// DSP-1005: Digital coffee scale with cracked LCD + shipping label
function generateDsp1005() {
  const c = new Canvas(WIDTH, HEIGHT, PALETTE.bgSlate);
  c.fillRect(0, 290, WIDTH, 130, PALETTE.tableWood);
  c.drawGrid(32, PALETTE.darkSlate, 0.04);
  drawHeaderBar(c, PALETTE.emerald600, 5);

  // Bubble wrap mat
  c.fillRect(90, 120, 460, 220, [226, 232, 240]);
  for (let bx = 110; bx < 530; bx += 32) {
    for (let by = 140; by < 325; by += 32) {
      c.fillCircle(bx, by, 10, PALETTE.white, 0.7);
    }
  }

  // Digital coffee scale body
  c.fillRect(170, 135, 210, 190, PALETTE.darkSlate);
  c.fillRect(185, 148, 180, 115, [51, 65, 85]); // weighing pad
  // Cracked LCD screen at bottom of scale
  c.fillRect(195, 274, 160, 36, PALETTE.glass);
  c.drawLine(205, 278, 275, 306, 3, PALETTE.darkSlate);
  c.drawLine(260, 276, 225, 308, 3, PALETTE.darkSlate);
  c.drawLine(275, 282, 335, 304, 2, PALETTE.rose600);

  // Shipping label patch on right
  c.fillRect(410, 155, 115, 140, PALETTE.white);
  c.strokeRect(410, 155, 115, 140, 2, PALETTE.slate500);
  for (let i = 0; i < 8; i += 1) {
    c.fillRect(425 + i * 10, 250, 6, 28, PALETTE.darkSlate);
  }
  c.strokeRect(185, 266, 180, 52, 4, PALETTE.emerald600);

  return encodePng(WIDTH, HEIGHT, c.buf);
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = [
    ["dsp-1001.png", generateDsp1001()],
    ["dsp-1002.png", generateDsp1002()],
    ["dsp-1003.png", generateDsp1003()],
    ["dsp-1004.png", generateDsp1004()],
    ["dsp-1005.png", generateDsp1005()],
  ];

  for (const [name, buffer] of files) {
    const outPath = path.join(OUT_DIR, name);
    fs.writeFileSync(outPath, buffer);
    console.log(`Generated ${name} (${buffer.length} bytes)`);
  }
}

main();
