import fs from "fs";
import path from "path";
import sharp from "sharp";

const ROOT = process.cwd();
const BRAND_DIR = path.join(ROOT, "public", "brand");
const ICONS_DIR = path.join(ROOT, "public", "icons");
const APP_DIR = path.join(ROOT, "src", "app");

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Icono principal GymOS Pulse: tile obsidiana (#0A0C10) con bisel superior
 * y monograma geométrico "G" + trazo cinético Pulse en degradado Volt -> Esmeralda.
 */
function buildAppIconSvg({ maskable = false }: { maskable?: boolean } = {}): string {
  const scale = maskable ? 0.68 : 0.88;
  const offset = (512 * (1 - scale)) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" fill="none">
  <defs>
    <linearGradient id="voltGrad" x1="96" y1="88" x2="416" y2="424" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#C8F84E"/>
      <stop offset="52%" stop-color="#96F042"/>
      <stop offset="100%" stop-color="#2AD88A"/>
    </linearGradient>
    <radialGradient id="ambientGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(110 80) rotate(48) scale(360)">
      <stop offset="0%" stop-color="#96F042" stop-opacity="0.22"/>
      <stop offset="65%" stop-color="#2AD88A" stop-opacity="0.04"/>
      <stop offset="100%" stop-color="#0A0C10" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="rimLight" x1="256" y1="0" x2="256" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.16"/>
      <stop offset="35%" stop-color="#FFFFFF" stop-opacity="0.03"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
  </defs>

  ${
    maskable
      ? `<rect width="512" height="512" fill="#08090C"/>
  <rect width="512" height="512" fill="url(#ambientGlow)"/>`
      : `<rect width="512" height="512" rx="116" fill="#08090C"/>
  <rect width="512" height="512" rx="116" fill="url(#ambientGlow)"/>
  <rect x="3" y="3" width="506" height="506" rx="113" stroke="url(#rimLight)" stroke-width="6"/>`
  }

  <g transform="translate(${offset.toFixed(1)}, ${offset.toFixed(1)}) scale(${scale})">
    <!-- Hexagonal kinetic G ring -->
    <path
      d="M362 152L308 98H188L108 178V334L188 414H324L404 334V242H260"
      stroke="url(#voltGrad)"
      stroke-width="46"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <!-- Kinetic Pulse node & inner power bar -->
    <path
      d="M210 282L252 240L294 282L346 230"
      stroke="#08090C"
      stroke-width="22"
      stroke-linecap="round"
      stroke-linejoin="round"
      opacity="0.35"
    />
    <circle cx="382" cy="172" r="24" fill="#C8F84E"/>
  </g>
</svg>
`;
}

/**
 * Monograma limpio sin fondo (para usar en header, splash o composiciones).
 */
function buildMarkSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" fill="none">
  <defs>
    <linearGradient id="voltGradMark" x1="96" y1="88" x2="416" y2="424" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#C8F84E"/>
      <stop offset="52%" stop-color="#96F042"/>
      <stop offset="100%" stop-color="#2AD88A"/>
    </linearGradient>
  </defs>
  <path
    d="M362 152L308 98H188L108 178V334L188 414H324L404 334V242H260"
    stroke="url(#voltGradMark)"
    stroke-width="50"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
  <circle cx="382" cy="172" r="26" fill="#C8F84E"/>
</svg>
`;
}

/**
 * Empaqueta múltiples frames PNG en un binario .ico estándar (ICONDIR + ICONDIRENTRY + PNG payloads).
 */
function packPngsToIco(frames: { size: number; data: Buffer }[]): Buffer {
  const headerSize = 6;
  const dirEntrySize = 16;
  const dirSize = dirEntrySize * frames.length;
  let offset = headerSize + dirSize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0); // Reserved
  header.writeUInt16LE(1, 2); // Type 1 = ICO
  header.writeUInt16LE(frames.length, 4);

  const entries: Buffer[] = [];
  for (const frame of frames) {
    const entry = Buffer.alloc(dirEntrySize);
    const dimByte = frame.size >= 256 ? 0 : frame.size;
    entry.writeUInt8(dimByte, 0); // Width
    entry.writeUInt8(dimByte, 1); // Height
    entry.writeUInt8(0, 2); // Color palette
    entry.writeUInt8(0, 3); // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(frame.data.length, 8); // Size in bytes
    entry.writeUInt32LE(offset, 12); // Offset
    offset += frame.data.length;
    entries.push(entry);
  }

  return Buffer.concat([header, ...entries, ...frames.map((f) => f.data)]);
}

async function renderPng(svg: string, size: number, outPath: string): Promise<Buffer> {
  const buffer = await sharp(Buffer.from(svg))
    .resize(size, size, { fit: "contain" })
    .png({ compressionLevel: 9, palette: false })
    .toBuffer();
  fs.writeFileSync(outPath, buffer);
  return buffer;
}

async function main() {
  ensureDir(BRAND_DIR);
  ensureDir(ICONS_DIR);

  const appIconSvg = buildAppIconSvg({ maskable: false });
  const maskableSvg = buildAppIconSvg({ maskable: true });
  const markSvg = buildMarkSvg();

  // Master SVGs
  fs.writeFileSync(path.join(BRAND_DIR, "gymos-logo.svg"), appIconSvg, "utf8");
  fs.writeFileSync(path.join(BRAND_DIR, "gymos-mark.svg"), markSvg, "utf8");
  fs.writeFileSync(path.join(APP_DIR, "icon.svg"), appIconSvg, "utf8");

  // Standard icons (192 & 512) + legacy aliases
  await renderPng(appIconSvg, 192, path.join(ICONS_DIR, "icon-192x192.png"));
  await renderPng(appIconSvg, 512, path.join(ICONS_DIR, "icon-512x512.png"));
  await renderPng(appIconSvg, 192, path.join(ICONS_DIR, "icon-192.png"));
  await renderPng(appIconSvg, 512, path.join(ICONS_DIR, "icon-512.png"));

  // Android adaptive maskable icons (safe-zone padded)
  await renderPng(maskableSvg, 192, path.join(ICONS_DIR, "icon-maskable-192x192.png"));
  await renderPng(maskableSvg, 512, path.join(ICONS_DIR, "icon-maskable-512x512.png"));

  // Apple touch icon (180x180 full-bleed so iOS applies its own corner mask cleanly)
  await renderPng(maskableSvg, 180, path.join(ICONS_DIR, "apple-touch-icon.png"));
  await renderPng(maskableSvg, 180, path.join(APP_DIR, "apple-icon.png"));

  // Multi-size favicon.ico (16, 32, 48)
  const icoFrames = await Promise.all(
    [16, 32, 48].map(async (size) => ({
      size,
      data: await sharp(Buffer.from(appIconSvg)).resize(size, size).png().toBuffer(),
    }))
  );
  const icoBuffer = packPngsToIco(icoFrames);
  fs.writeFileSync(path.join(APP_DIR, "favicon.ico"), icoBuffer);
  fs.writeFileSync(path.join(ROOT, "public", "favicon.ico"), icoBuffer);

  console.log("Brand assets generated successfully:");
  const generated = [
    "public/brand/gymos-logo.svg",
    "public/brand/gymos-mark.svg",
    "public/icons/icon-192x192.png",
    "public/icons/icon-512x512.png",
    "public/icons/icon-maskable-192x192.png",
    "public/icons/icon-maskable-512x512.png",
    "public/icons/apple-touch-icon.png",
    "public/favicon.ico",
    "src/app/favicon.ico",
    "src/app/icon.svg",
    "src/app/apple-icon.png",
  ];
  for (const rel of generated) {
    const stat = fs.statSync(path.join(ROOT, rel));
    console.log(`  ✓ ${rel} (${stat.size} bytes)`);
  }
}

main().catch((err) => {
  console.error("Error generating brand assets:", err);
  process.exit(1);
});
