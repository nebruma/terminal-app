import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { theme, flavorList } from "@nebruma/palette";
import { hexToRgb } from "@nebruma/palette/color";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const REQUIRED_COLOR_KEYS = [
  "BackgroundColor",
  "CursorColor",
  "SelectionColor",
  "TextBoldColor",
  "TextColor",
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

const PY_INSPECT = `
import base64, json, plistlib, sys

with open(sys.argv[1], "rb") as fp:
    doc = plistlib.load(fp)

out = {
    "name": doc.get("name"),
    "type": doc.get("type"),
    "ProfileCurrentVersion": doc.get("ProfileCurrentVersion"),
    "colors": {},
}
for k, v in doc.items():
    if isinstance(v, bytes):
        out["colors"][k] = base64.b64encode(v).decode("ascii")
print(json.dumps(out))
`;

for (const f of flavorList) {
  const profileName = `${theme.name} ${f.name}`;
  const filePath = join(root, "themes", `${profileName}.terminal`);

  test(`${profileName}.terminal passes plutil -lint and contains valid NSKeyedArchiver colours`, () => {
    const raw = readFileSync(filePath, "utf8");
    assert.ok(raw.length > 0, "file is non-empty");
    assert.doesNotMatch(raw, /\b(undefined|null|NaN)\b/);

    // Validate outer XML plist with Apple's plutil
    execFileSync("plutil", ["-lint", filePath], { stdio: "pipe" });

    const doc = JSON.parse(
      execFileSync("python3", ["-c", PY_INSPECT, filePath], { encoding: "utf8" }),
    );
    assert.equal(doc.name, profileName);
    assert.equal(doc.type, "Window Settings");
    assert.equal(doc.ProfileCurrentVersion, 2.07);

    const expectedHex = {
      BackgroundColor: f.colors.base,
      CursorColor: f.colors.text,
      SelectionColor: f.colors.sel,
      TextBoldColor: f.colors.bright,
      TextColor: f.colors.text,
      ANSIBlackColor: f.ansi[0],
      ANSIRedColor: f.ansi[1],
      ANSIGreenColor: f.ansi[2],
      ANSIYellowColor: f.ansi[3],
      ANSIBlueColor: f.ansi[4],
      ANSIMagentaColor: f.ansi[5],
      ANSICyanColor: f.ansi[6],
      ANSIWhiteColor: f.ansi[7],
      ANSIBrightBlackColor: f.ansi[8],
      ANSIBrightRedColor: f.ansi[9],
      ANSIBrightGreenColor: f.ansi[10],
      ANSIBrightYellowColor: f.ansi[11],
      ANSIBrightBlueColor: f.ansi[12],
      ANSIBrightMagentaColor: f.ansi[13],
      ANSIBrightCyanColor: f.ansi[14],
      ANSIBrightWhiteColor: f.ansi[15],
    };

    for (const key of REQUIRED_COLOR_KEYS) {
      assert.equal(typeof doc.colors[key], "string", `${key} should be binary plist data`);
      const binary = Buffer.from(doc.colors[key], "base64");
      assert.equal(binary.subarray(0, 8).toString("ascii"), "bplist00", `${key} should be bplist00`);

      // Decode the embedded NSKeyedArchiver binary plist with plutil
      const innerXml = execFileSync("plutil", ["-convert", "xml1", "-o", "-", "-"], {
        input: binary,
        encoding: "utf8",
      });
      assert.match(innerXml, /<string>NSKeyedArchiver<\/string>/);
      assert.match(innerXml, /<string>NSColor<\/string>/);
      assert.match(innerXml, /<key>NSColorSpace<\/key>\s*<integer>1<\/integer>/);

      const nsrgbMatch = innerXml.match(/<key>NSRGB<\/key>\s*<data>\s*([A-Za-z0-9+/=\s]+)\s*<\/data>/);
      assert.ok(nsrgbMatch, `${key} should contain NSRGB data`);
      const nsrgb = Buffer.from(nsrgbMatch[1].replace(/\s+/g, ""), "base64").toString("ascii");
      assert.ok(nsrgb.endsWith("\0"), `${key} NSRGB must be NUL-terminated`);
      const [r, g, b] = nsrgb.slice(0, -1).split(" ").map(Number);
      const [er, eg, eb] = hexToRgb(expectedHex[key]).map((v) => v / 255);
      assert.ok(Math.abs(r - er) < 1e-6, `${key} red channel mismatch`);
      assert.ok(Math.abs(g - eg) < 1e-6, `${key} green channel mismatch`);
      assert.ok(Math.abs(b - eb) < 1e-6, `${key} blue channel mismatch`);
    }
  });
}
