/**
 * Compares the ox decoder with the previous ethers decoder (tests/unit/decoder/ethers-reference.ts).
 *
 * Canonical reports must decode to the same values and the same JavaScript types.
 * Non-canonical integer words are a known difference: ethers masks them to the declared width,
 * and ox rejects them. The tests record each case so that a library change is visible.
 */
import { describe, expect, it } from "@jest/globals";
import { AbiCoder } from "ethers";
import { decodeReport } from "../../../src/decoder";
import { ReportDecodingError } from "../../../src/types/errors";
import { ReportVersion } from "../../../src/utils/report";
import { decodeReportWithEthers, referenceSchemas } from "./ethers-reference";
import testnetReports from "./fixtures/testnet-v3-reports.json";

const abiCoder = new AbiCoder();

const versionNumbers: Record<ReportVersion, number> = {
  V2: 2,
  V3: 3,
  V4: 4,
  V5: 5,
  V6: 6,
  V7: 7,
  V8: 8,
  V9: 9,
  V10: 10,
  V11: 11,
  V12: 12,
  V13: 13,
  V14: 14,
};

const context = ["0x" + "01".repeat(32), "0x" + "02".repeat(32), "0x" + "03".repeat(32)];

function feedIdFor(version: ReportVersion, resolution = 0): string {
  const prefix = ((resolution << 12) | versionNumbers[version]).toString(16).padStart(4, "0");
  return "0x" + prefix + "ab".repeat(30);
}

function wrap(blob: string): string {
  return abiCoder.encode(
    ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
    [context, blob, ["0x" + "11".repeat(32), "0x" + "12".repeat(32)], ["0x" + "21".repeat(32)], "0x" + "31".repeat(32)]
  );
}

type ValueSet = "typical" | "max" | "min";

// Fields with a restricted domain keep a valid value in every value set.
function valueFor(version: ReportVersion, name: string, type: string, set: ValueSet, feedId: string): unknown {
  if (type === "bytes32") return feedId;
  if (name === "marketStatus") return set === "min" ? 0 : 2;
  if (name === "ripcord") return set === "min" ? 0 : 1;
  if (name === "contractMonth") return set === "min" ? 1 : 12;
  const bits = BigInt(type.replace(/^u?int/, ""));
  if (type.startsWith("uint")) {
    if (set === "max") return (1n << bits) - 1n;
    if (set === "min") return 0n;
    return bits === 64n ? 1_784_625_400_123_456_789n : 123_456_789n + BigInt(versionNumbers[version]);
  }
  if (set === "max") return (1n << (bits - 1n)) - 1n;
  if (set === "min") return -(1n << (bits - 1n));
  return -98_765_432_100_000_000_000n;
}

function buildReport(version: ReportVersion, set: ValueSet, resolution = 0) {
  const feedId = feedIdFor(version, resolution);
  const schema = referenceSchemas[version];
  const blob = abiCoder.encode(
    schema.map(field => field.type),
    schema.map(field => valueFor(version, field.name, field.type, set, feedId))
  );
  return { feedId, blob, fullReport: wrap(blob) };
}

type Outcome = { ok: true; value: unknown } | { ok: false; error: unknown };

function run(decode: () => unknown): Outcome {
  try {
    return { ok: true, value: decode() };
  } catch (error) {
    return { ok: false, error };
  }
}

function decodeBoth(fullReport: string, feedId: string) {
  return {
    ox: run(() => decodeReport(fullReport, feedId)),
    ethers: run(() => decodeReportWithEthers(fullReport, feedId)),
  };
}

function expectBothReject(fullReport: string, feedId: string) {
  const { ox, ethers } = decodeBoth(fullReport, feedId);
  expect(ox.ok).toBe(false);
  expect(ethers.ok).toBe(false);
  if (!ox.ok) expect(ox.error).toBeInstanceOf(ReportDecodingError);
  if (!ethers.ok) expect(ethers.error).toBeInstanceOf(ReportDecodingError);
}

// Replaces one 32-byte word of an ABI-encoded hex string.
function replaceWord(hex: string, wordIndex: number, word: string): string {
  if (word.length !== 64) throw new Error(`word must be 64 hex digits, got ${word.length}`);
  const start = 2 + wordIndex * 64;
  return hex.slice(0, start) + word + hex.slice(start + 64);
}

const versions = Object.keys(versionNumbers) as ReportVersion[];

describe("ox decoder conformance with the ethers decoder", () => {
  describe("canonical reports", () => {
    for (const version of versions) {
      for (const set of ["typical", "max", "min"] as const) {
        it(`decodes ${version} (${set} values) equal to ethers`, () => {
          const { feedId, fullReport } = buildReport(version, set);
          const { ox, ethers } = decodeBoth(fullReport, feedId);
          expect(ethers.ok).toBe(true);
          expect(ox).toStrictEqual(ethers);
        });
      }
    }

    it("decodes a millisecond-resolution feed ID equal to ethers", () => {
      const { feedId, fullReport } = buildReport("V3", "typical", 1);
      const { ox, ethers } = decodeBoth(fullReport, feedId);
      expect(ethers.ok).toBe(true);
      expect(ox).toStrictEqual(ethers);
    });

    it("accepts uppercase hex digits in the report and the feed ID like ethers", () => {
      const { feedId, fullReport } = buildReport("V3", "typical");
      const upper = "0x" + fullReport.slice(2).toUpperCase();
      const { ox, ethers } = decodeBoth(upper, feedId.toUpperCase().replace("0X", "0x"));
      expect(ethers.ok).toBe(true);
      expect(ox).toStrictEqual(ethers);
    });
  });

  describe("real testnet v3 reports", () => {
    for (const report of testnetReports.reports) {
      it(`decodes ${report.feedID.slice(0, 18)}... equal to ethers`, () => {
        const { ox, ethers } = decodeBoth(report.fullReport, report.feedID);
        expect(ethers.ok).toBe(true);
        expect(ox).toStrictEqual(ethers);
        if (ox.ok) {
          expect(ox.value).toMatchObject({
            version: "V3",
            feedID: report.feedID,
            validFromTimestamp: report.validFromTimestamp,
            observationsTimestamp: report.observationsTimestamp,
          });
        }
      });
    }
  });

  describe("invalid input rejected by both decoders", () => {
    const { feedId, blob, fullReport } = buildReport("V3", "typical");

    it.each([
      ["non-hex text", "not-hex"],
      ["missing 0x prefix", fullReport.slice(2)],
      ["invalid hex characters", "0x" + "zz" + fullReport.slice(4)],
      ["odd-length hex", fullReport + "0"],
      ["empty hex", "0x"],
      ["short hex", "0x1234"],
      ["truncated full report", fullReport.slice(0, fullReport.length - 64)],
    ])("%s", (_name, input) => {
      expectBothReject(input, feedId);
    });

    it("feed ID mismatch", () => {
      expectBothReject(fullReport, feedIdFor("V3").replace(/ab$/, "cd"));
    });

    it("report blob shorter than one word", () => {
      expectBothReject(wrap("0x0003"), feedId);
    });

    it("report blob truncated to fewer words than the schema", () => {
      expectBothReject(wrap(blob.slice(0, 2 + 64 * 6)), feedId);
    });

    it("report blob offset out of range", () => {
      expectBothReject(replaceWord(fullReport, 3, (0x10000).toString(16).padStart(64, "0")), feedId);
    });

    it("report blob length larger than the data", () => {
      // Word 7 is the blob length: 3 context words and 4 head words come first.
      expectBothReject(replaceWord(fullReport, 7, (0x10000).toString(16).padStart(64, "0")), feedId);
    });

    it("V4 market status outside 0-2", () => {
      const v4 = buildReport("V4", "typical");
      const badBlob = replaceWord(v4.blob, 7, (3).toString(16).padStart(64, "0"));
      expectBothReject(wrap(badBlob), v4.feedId);
    });

    it("V9 ripcord outside 0-1", () => {
      const v9 = buildReport("V9", "typical");
      const badBlob = replaceWord(v9.blob, 9, (2).toString(16).padStart(64, "0"));
      expectBothReject(wrap(badBlob), v9.feedId);
    });

    it("V14 contract month outside 1-12", () => {
      const v14 = buildReport("V14", "typical");
      const badBlob = replaceWord(v14.blob, 13, (13).toString(16).padStart(64, "0"));
      expectBothReject(wrap(badBlob), v14.feedId);
    });
  });

  describe("non-canonical integer words: ethers masks, ox rejects", () => {
    function expectOxRejectsEthersAccepts(version: ReportVersion, wordIndex: number, word: string) {
      const report = buildReport(version, "typical");
      const badBlob = replaceWord(report.blob, wordIndex, word);
      const { ox, ethers } = decodeBoth(wrap(badBlob), report.feedId);
      expect(ethers.ok).toBe(true);
      expect(ox.ok).toBe(false);
      if (!ox.ok) expect(ox.error).toBeInstanceOf(ReportDecodingError);
      return ethers;
    }

    it("uint64 with non-zero upper bytes", () => {
      // validFromTimestamp = 1, with a non-zero byte above the 64-bit width.
      const ethers = expectOxRejectsEthersAccepts("V3", 1, "01" + "0".repeat(61) + "1");
      if (ethers.ok) expect((ethers.value as { validFromTimestamp: number }).validFromTimestamp).toBe(1);
    });

    it("uint192 with non-zero upper bytes", () => {
      expectOxRejectsEthersAccepts("V3", 3, "ff" + "0".repeat(62));
    });

    it("int192 without sign extension", () => {
      // The 192-bit value is negative, but the upper 64 bits are zero instead of 0xff.
      const ethers = expectOxRejectsEthersAccepts("V3", 6, "0".repeat(16) + "f".repeat(48));
      if (ethers.ok) expect((ethers.value as { price: bigint }).price).toBe(-1n);
    });

    it("positive int192 with 0xff upper bytes", () => {
      expectOxRejectsEthersAccepts("V3", 6, "f".repeat(16) + "0".repeat(47) + "1");
    });

    it("uint32 market status with non-zero upper bytes that masks to a valid value", () => {
      // ethers reads 0x...0100000002 as 2 (ACTIVE).
      const ethers = expectOxRejectsEthersAccepts("V8", 8, "0".repeat(54) + "0100000002");
      if (ethers.ok) expect((ethers.value as { marketStatus: number }).marketStatus).toBe(2);
    });
  });

  describe("other non-canonical layouts", () => {
    it("extra words after the report blob schema are ignored by both", () => {
      const { feedId, blob } = buildReport("V3", "typical");
      const { ox, ethers } = decodeBoth(wrap(blob + "ee".repeat(32)), feedId);
      expect(ethers.ok).toBe(true);
      expect(ox).toStrictEqual(ethers);
    });

    it("trailing bytes after the full report are ignored by both", () => {
      const { feedId, fullReport } = buildReport("V3", "typical");
      const { ox, ethers } = decodeBoth(fullReport + "ee".repeat(32), feedId);
      expect(ethers.ok).toBe(true);
      expect(ox).toStrictEqual(ethers);
    });
  });
});
