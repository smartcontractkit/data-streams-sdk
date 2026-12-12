// Installs the packed package in a clean project and decodes real reports through the
// published entry points, with CommonJS require and with ESM import. Jest cannot test this:
// it imports src, so it skips the build output, the exports map, and the installed dependencies.
//
// Run `npm run build` first. The checks use the Node.js version that runs this script.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const fixture = JSON.parse(
  readFileSync(join(packageDir, "tests/unit/decoder/fixtures/testnet-v3-reports.json"), "utf8")
);
const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const workDir = mkdtempSync(join(tmpdir(), "data-streams-sdk-smoke-"));

function run(command, args, cwd) {
  execFileSync(command, args, { cwd, stdio: ["ignore", "inherit", "inherit"] });
}

const checkBody = `
const reports = ${JSON.stringify(fixture.reports.map(({ feedID, fullReport, price }) => ({ feedID, fullReport, price })))};
for (const entry of [decoder, root]) {
  for (const report of reports) {
    const decoded = entry.decodeReport(report.fullReport, report.feedID);
    if (decoded.version !== "V3" || decoded.price !== BigInt(report.price)) {
      throw new Error("Unexpected decode result for " + report.feedID);
    }
  }
}
let ethersFound = true;
try { require.resolve("ethers"); } catch { ethersFound = false; }
if (ethersFound) throw new Error("ethers is installed, so this check cannot show that the package works without it");
`;

try {
  console.log(`Node.js ${process.version}`);
  const [{ filename }] = JSON.parse(
    execFileSync(npm, ["pack", "--ignore-scripts", "--json", "--pack-destination", workDir], {
      cwd: packageDir,
      encoding: "utf8",
    })
  );
  writeFileSync(join(workDir, "package.json"), JSON.stringify({ private: true }));
  run(npm, ["install", "--no-audit", "--no-fund", "--ignore-scripts", `./${filename}`], workDir);

  writeFileSync(
    join(workDir, "check.cjs"),
    `const decoder = require("@chainlink/data-streams-sdk/decoder");
const root = require("@chainlink/data-streams-sdk");
${checkBody}
console.log("CommonJS require: OK");
`
  );
  writeFileSync(
    join(workDir, "check.mjs"),
    `import { createRequire } from "node:module";
import * as decoder from "@chainlink/data-streams-sdk/decoder";
import root from "@chainlink/data-streams-sdk";
const require = createRequire(import.meta.url);
${checkBody}
console.log("ESM import: OK");
`
  );
  run(process.execPath, ["check.cjs"], workDir);
  run(process.execPath, ["check.mjs"], workDir);
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
