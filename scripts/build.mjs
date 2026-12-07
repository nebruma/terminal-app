// Generates macOS Terminal.app profiles (themes/Nebruma <Flavour>.terminal) from @nebruma/palette.
// Colours are stored as NSKeyedArchiver binary plists encoding calibrated sRGB NSColor objects.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { theme, flavorList, version } from "@nebruma/palette";
import { hexToRgb } from "@nebruma/palette/color";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "themes");
mkdirSync(outDir, { recursive: true });

const ANSI_KEYS = [
  "ANSIBlackColor",
  "ANSIRedColor",
  "ANSIGreenColor",
  "ANSIYellowColor",
  "ANSIBlueColor",
  "ANSIMagentaColor",
  "ANSICyanColor",
  "ANSIWhiteColor",
  "ANSIBrightBlackColor",
  "ANSIBrightRedColor",
  "ANSIBrightGreenColor",
  "ANSIBrightYellowColor",
  "ANSIBrightBlueColor",
  "ANSIBrightMagentaColor",
  "ANSIBrightCyanColor",
  "ANSIBrightWhiteColor",
];

const PY_ENCODER = `
import json, plistlib, sys

payload = json.loads(sys.stdin.read())
profile = {
    "ProfileCurrentVersion": float(payload["profileVersion"]),
    "name": payload["name"],
    "type": "Window Settings",
}

for key, rgb in payload["colors"].items():
    r, g, b = (c / 255.0 for c in rgb)
    nsrgb = f"{r:.10g} {g:.10g} {b:.10g}\\x00".encode("ascii")
    archived = plistlib.dumps(
        {
            "$archiver": "NSKeyedArchiver",
            "$objects": [
                "$null",
                {
                    "$class": plistlib.UID(2),
                    "NSColorSpace": 1,
                    "NSRGB": nsrgb,
                },
                {
                    "$classes": ["NSColor", "NSObject"],
                    "$classname": "NSColor",
                },
            ],
            "$top": {"root": plistlib.UID(1)},
            "$version": 100000,
        },
        fmt=plistlib.FMT_BINARY,
    )
    profile[key] = archived

sys.stdout.buffer.write(plistlib.dumps(profile, fmt=plistlib.FMT_XML, sort_keys=True))
`;

function buildProfile(f) {
  const c = f.colors;
  const profileName = `${theme.name} ${f.name}`;
  const colors = {
    BackgroundColor: hexToRgb(c.base),
    CursorColor: hexToRgb(c.text),
    SelectionColor: hexToRgb(c.sel),
    TextBoldColor: hexToRgb(c.bright),
    TextColor: hexToRgb(c.text),
  };

  for (let i = 0; i < ANSI_KEYS.length; i++) {
    colors[ANSI_KEYS[i]] = hexToRgb(f.ansi[i]);
  }

  return execFileSync("python3", ["-c", PY_ENCODER], {
    input: JSON.stringify({
      name: profileName,
      profileVersion: 2.07,
      colors,
    }),
    encoding: "utf8",
  });
}

for (const f of flavorList) {
  const filename = `${theme.name} ${f.name}.terminal`;
  writeFileSync(join(outDir, filename), buildProfile(f));
  console.log(`terminal-app: wrote themes/${filename} (palette v${version})`);
}
