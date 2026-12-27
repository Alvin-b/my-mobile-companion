// afterPack hook: guarantee the DEX icon + version strings on the app exe.
//
// Why this exists: electron-builder's resource-edit step (signApp ->
// signAndEditResources) is easy to skip silently — e.g. a hand-rolled
// makensis build of a win-unpacked folder, or signAndEditExecutable=false —
// which ships the stock Electron icon (the bug seen in
// DEXCARGO-Desktop-Setup-1.2.4-Startup-Fix.exe: installer shell had the DEX
// icon, the installed "DEXCARGO Desktop.exe" did not).
//
// This hook runs after packing, verifies the app exe actually carries the
// DEX icon, re-applies it with the same resEdit library electron-builder
// uses if missing, and FAILS the build if it still doesn't match — so a
// wrong-icon build can never be produced silently again.

const fs = require("node:fs");
const path = require("node:path");

const ICON_REL = path.join("public", "assets", "dexcargo.ico");

function dexIconHashes(iconPath) {
  const buf = fs.readFileSync(iconPath);
  const count = buf.readUInt16LE(4);
  const hashes = new Map();
  for (let i = 0; i < count; i++) {
    const size = buf.readUInt32LE(6 + i * 16 + 8);
    const offset = buf.readUInt32LE(6 + i * 16 + 12);
    hashes.set(size, buf.subarray(offset, offset + size).toString("hex"));
  }
  return hashes;
}

// Minimal PE .rsrc walk: return the hex payloads of all RT_ICON entries.
function exeIconPayloads(exePath) {
  const data = fs.readFileSync(exePath);
  const peOff = data.readUInt32LE(0x3c);
  if (data.toString("ascii", peOff, peOff + 4) !== "PE\0\0") return [];
  const numSec = data.readUInt16LE(peOff + 6);
  const optSize = data.readUInt16LE(peOff + 20);
  const optOff = peOff + 24;
  const magic = data.readUInt16LE(optOff);
  const ddOff = optOff + (magic === 0x10b ? 96 : 112);
  const rsrcRva = data.readUInt32LE(ddOff + 16);
  if (!rsrcRva) return [];
  const secs = [];
  for (let i = 0; i < numSec; i++) {
    const o = optOff + optSize + i * 40;
    secs.push({
      va: data.readUInt32LE(o + 12),
      rawPtr: data.readUInt32LE(o + 20),
      rawSize: data.readUInt32LE(o + 16),
      vSize: data.readUInt32LE(o + 8),
    });
  }
  const r2o = (rva) => {
    for (const s of secs) {
      if (rva >= s.va && rva < s.va + Math.max(s.vSize, s.rawSize)) return s.rawPtr + (rva - s.va);
    }
    return -1;
  };
  const base = r2o(rsrcRva);
  const payloads = [];
  const walk = (dirOff, type) => {
    const named = data.readUInt16LE(dirOff + 12);
    const ids = data.readUInt16LE(dirOff + 14);
    for (let i = 0; i < named + ids; i++) {
      const e = dirOff + 16 + i * 8;
      const nameField = data.readUInt32LE(e);
      const offField = data.readUInt32LE(e + 4);
      const isDir = (offField & 0x80000000) !== 0;
      const target = offField & 0x7fffffff;
      if (isDir) {
        walk(base + target, type === null && !(nameField & 0x80000000) ? nameField : type);
      } else if (type === 3) {
        const de = base + target;
        const dataRva = data.readUInt32LE(de);
        const size = data.readUInt32LE(de + 4);
        const off = r2o(dataRva);
        if (off >= 0) payloads.push(data.subarray(off, off + size).toString("hex"));
      }
    }
  };
  walk(base, null);
  return payloads;
}

function exeHasDexIcon(exePath, dexHashes) {
  const payloads = exeIconPayloads(exePath);
  if (!payloads.length) return false;
  // Pass if at least the largest (256x256) DEX icon is embedded verbatim.
  const sizes = [...dexHashes.keys()].sort((a, b) => b - a);
  return sizes.some((size) => payloads.includes(dexHashes.get(size)));
}

exports.afterPack = async (context) => {
  if (context.electronPlatformName !== "win32") return;

  const projectDir = context.packager.projectDir;
  const iconPath = path.join(projectDir, ICON_REL);
  const productFilename = context.packager.appInfo.productFilename;
  const exePath = path.join(context.appOutDir, `${productFilename}.exe`);
  const version = context.packager.appInfo.version;

  if (!fs.existsSync(exePath)) {
    throw new Error(`[afterPack icon] app exe not found: ${exePath}`);
  }
  if (!fs.existsSync(iconPath)) {
    throw new Error(`[afterPack icon] source icon not found: ${iconPath}`);
  }

  const dexHashes = dexIconHashes(iconPath);
  if (exeHasDexIcon(exePath, dexHashes)) {
    console.log(`[afterPack icon] OK — ${productFilename}.exe already carries the DEX icon.`);
    return;
  }

  console.log(`[afterPack icon] ${productFilename}.exe is missing the DEX icon — applying it now…`);
  const { editWindowsResources } = require("app-builder-lib/out/util/resEdit.js");
  await editWindowsResources({
    file: exePath,
    iconPath,
    versionStrings: {
      FileDescription: productFilename,
      ProductName: productFilename,
      LegalCopyright: `Copyright © ${new Date().getFullYear()} DEXCARGO`,
      CompanyName: "DEXCARGO",
      InternalName: productFilename,
      OriginalFilename: "",
    },
    fileVersion: version,
    productVersion: version,
  });

  if (!exeHasDexIcon(exePath, dexHashes)) {
    throw new Error(
      `[afterPack icon] FAILED to embed the DEX icon into ${exePath}. ` +
        `Refusing to ship an installer with the default Electron icon.`,
    );
  }
  console.log(`[afterPack icon] OK — DEX icon embedded into ${productFilename}.exe.`);
};
