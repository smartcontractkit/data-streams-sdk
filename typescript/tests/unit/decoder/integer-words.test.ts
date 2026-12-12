/**
 * The decoder accepts only canonical integer words: unsigned values with zero padding
 * and signed values with correct sign extension. Other words cause a ReportDecodingError.
 * The previous ethers decoder masked such words to the declared width.
 */
import { describe, expect, it } from "@jest/globals";
import { AbiCoder } from "ethers";
import { DecodedV3Report, DecodedV8Report, decodeReport } from "../../../src";
import { ReportDecodingError } from "../../../src/types/errors";

const abiCoder = new AbiCoder();

const v3FeedId = "0x0003" + "ab".repeat(30);
const v8FeedId = "0x0008" + "ab".repeat(30);

const v3Types = ["bytes32", "uint64", "uint64", "uint192", "uint192", "uint64", "int192", "int192", "int192"];
const v8Types = ["bytes32", "uint64", "uint64", "uint192", "uint192", "uint64", "uint64", "int192", "uint32"];

const INT192_MAX = (1n << 191n) - 1n;
const INT192_MIN = -(1n << 191n);
const UINT192_MAX = (1n << 192n) - 1n;

function wrap(blob: string): string {
  return abiCoder.encode(
    ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
    [
      ["0x" + "01".repeat(32), "0x" + "02".repeat(32), "0x" + "03".repeat(32)],
      blob,
      ["0x" + "11".repeat(32)],
      ["0x" + "21".repeat(32)],
      "0x" + "31".repeat(32),
    ]
  );
}

function v3Blob(price: bigint, bid: bigint, ask: bigint, nativeFee = 1000n): string {
  return abiCoder.encode(v3Types, [v3FeedId, 1, 1, nativeFee, 2000n, 2, price, bid, ask]);
}

function v8Blob(): string {
  return abiCoder.encode(v8Types, [v8FeedId, 1, 1, 1000n, 2000n, 2, 3n, 4n, 2]);
}

/** Replaces the 32-byte word at wordIndex. word is 64 hex characters without the 0x prefix. */
function replaceWord(blob: string, wordIndex: number, word: string): string {
  expect(word).toHaveLength(64);
  const start = 2 + wordIndex * 64;
  return blob.slice(0, start) + word + blob.slice(start + 64);
}

describe("canonical integer words", () => {
  it("decodes negative and boundary int192 values", () => {
    const report = decodeReport(wrap(v3Blob(-1n, INT192_MIN, INT192_MAX)), v3FeedId) as DecodedV3Report;
    expect(report.price).toBe(-1n);
    expect(report.bid).toBe(INT192_MIN);
    expect(report.ask).toBe(INT192_MAX);
  });

  it("decodes the maximum uint192 value", () => {
    const report = decodeReport(wrap(v3Blob(1n, 1n, 1n, UINT192_MAX)), v3FeedId) as DecodedV3Report;
    expect(report.nativeFee).toBe(UINT192_MAX);
  });

  it("decodes hand-written canonical words", () => {
    // The same words as the rejection tests below, but with correct padding and sign extension.
    let blob = v3Blob(1n, 1n, 1n);
    blob = replaceWord(blob, 1, "0".repeat(63) + "1");
    blob = replaceWord(blob, 6, "f".repeat(64));
    const report = decodeReport(wrap(blob), v3FeedId) as DecodedV3Report;
    expect(report.validFromTimestamp).toBe(1);
    expect(report.price).toBe(-1n);
  });
});

describe("noncanonical integer words", () => {
  function expectRejected(blob: string, feedId: string) {
    expect(() => decodeReport(wrap(blob), feedId)).toThrow(ReportDecodingError);
  }

  it("rejects a uint64 word with non-zero upper bytes", () => {
    expectRejected(replaceWord(v3Blob(1n, 1n, 1n), 1, "01" + "0".repeat(61) + "1"), v3FeedId);
  });

  it("rejects a uint192 word with non-zero upper bytes", () => {
    expectRejected(replaceWord(v3Blob(1n, 1n, 1n), 3, "ff" + "0".repeat(62)), v3FeedId);
  });

  it("rejects a negative int192 word without sign extension", () => {
    // The low 192 bits are -1, but the upper 64 bits are zero instead of 0xff.
    expectRejected(replaceWord(v3Blob(1n, 1n, 1n), 6, "0".repeat(16) + "f".repeat(48)), v3FeedId);
  });

  it("rejects a positive int192 word with 0xff upper bytes", () => {
    expectRejected(replaceWord(v3Blob(1n, 1n, 1n), 6, "f".repeat(16) + "0".repeat(47) + "1"), v3FeedId);
  });

  it("rejects a uint32 market status word that masks to a valid value", () => {
    // Masked to 32 bits, this word is 2 (ACTIVE).
    const blob = replaceWord(v8Blob(), 8, "0".repeat(54) + "0100000002");
    expect((decodeReport(wrap(v8Blob()), v8FeedId) as DecodedV8Report).marketStatus).toBe(2);
    expectRejected(blob, v8FeedId);
  });
});
