/**
 * Unit Tests for Report Decoder
 *
 * These tests validate the report decoding functionality by:
 * - Testing decoding of all supported report formats (V2-V15)
 * - Validating error handling for malformed reports
 * - Checking edge cases like empty reports and invalid versions
 *
 * Requirements:
 * - No external dependencies or network access needed
 * - Uses ethers.js AbiCoder for creating test report blobs
 * - Fast execution with minimal setup
 */

import { describe, expect, it } from "@jest/globals";
import {
  DecodedReport,
  DecodedV10Report,
  DecodedV11Report,
  DecodedV12Report,
  DecodedV13Report,
  DecodedV14Report,
  DecodedV15Report,
  DecodedV2Report,
  DecodedV3Report,
  DecodedV4Report,
  DecodedV5Report,
  DecodedV6Report,
  DecodedV7Report,
  DecodedV8Report,
  DecodedV9Report,
  decodeReport,
  getReportVersion,
} from "../../../src";
import { AbiCoder } from "ethers";

const abiCoder = new AbiCoder();

// Create mock feed IDs
const mockV2FeedId = "0x0002" + "0".repeat(60);
const mockV3FeedId = "0x0003" + "1".repeat(60);
const mockV4FeedId = "0x0004" + "2".repeat(60);
const mockV5FeedId = "0x0005" + "2".repeat(60);
const mockV6FeedId = "0x0006" + "3".repeat(60);
const mockV7FeedId = "0x0007" + "4".repeat(60);
const mockV8FeedId = "0x0008" + "5".repeat(60);
const mockV9FeedId = "0x0009" + "6".repeat(60);
const mockV10FeedId = "0x000a" + "7".repeat(60);
const mockV11FeedId = "0x000b" + "7".repeat(60);
const mockV12FeedId = "0x000c" + "7".repeat(60);
const mockV13FeedId = "0x000d" + "7".repeat(60);
const mockV14FeedId = "0x000e" + "7".repeat(60);
const mockV15FeedId = "0x000f" + "7".repeat(60);

// Fixed timestamps with a different value for each field, so that a decoder that reads the
// wrong ABI slot returns a wrong value.
const VALID_FROM = 1765000000;
const OBSERVATIONS = 1765000005;
const EXPIRES_AT = 1765003600;
const V5_TIMESTAMP = 1765000010;
const V8_LAST_UPDATE_TIMESTAMP = 1765000002000000000n;
const V9_NAV_DATE = 1764979200n;
const V10_LAST_UPDATE_TIMESTAMP = 1765000003000000000n;
const V10_ACTIVATION_DATE_TIME = 1765086400;
const V11_LAST_SEEN_TIMESTAMP_NS = 1765000004123456789n;
const V12_NAV_DATE = 1764892800n;

const commonFields = (feedID: string) => ({
  feedID,
  validFromTimestamp: VALID_FROM,
  observationsTimestamp: OBSERVATIONS,
  nativeFee: 1000000000000000000n,
  linkFee: 2000000000000000000n,
  expiresAt: EXPIRES_AT,
});

// Create a properly encoded full report
const mockReportContext = [
  "0x0000000000000000000000000000000000000000000000000000000000000001",
  "0x0000000000000000000000000000000000000000000000000000000000000002",
  "0x0000000000000000000000000000000000000000000000000000000000000003",
];

// Create V2 report blob
const mockV2ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192"],
  [
    mockV2FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    50000000000000000000n, // $50 price
  ]
);

// Create V3 report blob
const mockV3ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "int192", "int192"],
  [
    mockV3FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    50000000000000000000n, // $50 price
    49000000000000000000n, // $49 bid
    51000000000000000000n, // $51 ask
  ]
);

// Create V4 report blob
const mockV4ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "uint8"],
  [
    mockV4FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    50000000000000000000n, // $50 price
    2, // ACTIVE market status
  ]
);

// Create V5 report blob
const mockV5ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "uint32", "uint32"],
  [
    mockV5FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n,
    2000000000000000000n,
    EXPIRES_AT,
    1234567890000000000n,
    V5_TIMESTAMP,
    3600,
  ]
);

// Create V6 report blob
const mockV6ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "int192", "int192", "int192", "int192"],
  [
    mockV6FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n,
    2000000000000000000n,
    EXPIRES_AT,
    50000000000000000000n,
    51000000000000000000n,
    52000000000000000000n,
    53000000000000000000n,
    54000000000000000000n,
  ]
);

// Create V7 report blob
const mockV7ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192"],
  [mockV7FeedId, VALID_FROM, OBSERVATIONS, 1000000000000000000n, 2000000000000000000n, EXPIRES_AT, 987654321000000000n]
);

// Create V8 report blob
const mockV8ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "uint64", "int192", "uint32"],
  [
    mockV8FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    V8_LAST_UPDATE_TIMESTAMP, // lastUpdateTimestamp
    60000000000000000000n, // $60 midPrice
    2, // ACTIVE market status
  ]
);

// Create V9 report blob
const mockV9ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "uint64", "int192", "uint32"],
  [
    mockV9FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    1050000000000000000n, // $1.05 navPerShare
    V9_NAV_DATE, // navDate
    100000000000000000000000n, // $100k AUM
    0, // Normal ripcord (not paused)
  ]
);

// Create V10 report blob
const mockV10ReportBlob = abiCoder.encode(
  [
    "bytes32",
    "uint32",
    "uint32",
    "uint192",
    "uint192",
    "uint32",
    "uint64",
    "int192",
    "uint32",
    "int192",
    "int192",
    "uint32",
    "int192",
  ],
  [
    mockV10FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    V10_LAST_UPDATE_TIMESTAMP, // lastUpdateTimestamp
    75000000000000000000n, // $75 price
    2, // ACTIVE market status
    1000000000000000000n, // 1.0 currentMultiplier (18 decimals)
    1100000000000000000n, // 1.1 newMultiplier (18 decimals)
    V10_ACTIVATION_DATE_TIME, // activationDateTime (1 day later)
    150000000000000000000n, // $150 tokenizedPrice (2x the base price)
  ]
);

// Create V11 report blob
const mockV11ReportBlob = abiCoder.encode(
  [
    "bytes32",
    "uint32",
    "uint32",
    "uint192",
    "uint192",
    "uint32",

    "int192",
    "uint64",
    "int192",
    "int192",
    "int192",
    "int192",
    "int192",
    "uint32",
  ],
  [
    mockV11FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,

    103000000000000000000n, // mid 103
    V11_LAST_SEEN_TIMESTAMP_NS, // last seen timestamp nanos
    101000000000000000000n, // bid 101
    BigInt(10001), // bid volume
    105000000000000000000n, // ask 105
    BigInt(10002), // ask volume
    104000000000000000000n, // last traded price 104
    2, // market status open
  ]
);

// Create V12 report blob
const mockV12ReportBlob = abiCoder.encode(
  ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "int192", "uint64", "uint32"],
  [
    mockV12FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    1050000000000000000n, // $1.05 navPerShare
    1060000000000000000n, // $1.06 nextNavPerShare
    V12_NAV_DATE, // navDate
    0, // Normal ripcord (not paused)
  ]
);

// Create V13 report blob
const mockV13ReportBlob = abiCoder.encode(
  [
    "bytes32", // feed id
    "uint32", // valid from ts
    "uint32", // observation ts
    "uint192", // native fee
    "uint192", // link fee
    "uint32", // expires at
    "int192", // best ask
    "int192", // best bid
    "uint64", // ask volume
    "uint64", // bid volume
    "int192", // last traded price
  ],
  [
    mockV13FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    75000000000000000000n, // best ask $75
    78000000000000000000n, // best bid $78
    10000, // ask volume
    11000, // bid volume
    76000000000000000000n, // last traded price $76
  ]
);

// Create V14 report blob
const mockV14ReportBlob = abiCoder.encode(
  [
    "bytes32", // feed id
    "uint32", // valid from ts
    "uint32", // observation ts
    "uint192", // native fee
    "uint192", // link fee
    "uint32", // expires at
    "int192", // mid price
    "int192", // bid price
    "int192", // ask price
    "uint64", // expiry time (epoch seconds)
    "uint64", // first day of notice (epoch seconds)
    "uint64", // last seen timestamp (ns)
    "uint32", // market status
    "uint32", // contract month
    "int192", // goldman roll price
    "uint32", // current business day
    "int192", // interpolated goldman roll price
  ],
  [
    mockV14FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    100000000000000000000n, // mid price $100
    99000000000000000000n, // bid price $99
    101000000000000000000n, // ask price $101
    1790035200n, // expiry time (2026-09-22)
    1700000005n, // first day of notice (epoch seconds)
    1700000000000000000n, // last seen timestamp (ns)
    2, // market status (open)
    1, // contract month (Jan)
    102000000000000000000n, // goldman roll price $102
    3, // current business day
    103000000000000000000n, // interpolated goldman roll price $103
  ]
);

// Create full reports
const mockV2FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV2ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000004"],
    ["0x0000000000000000000000000000000000000000000000000000000000000005"],
    "0x0000000000000000000000000000000000000000000000000000000000000006",
  ]
);

const mockV3FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV3ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000004"],
    ["0x0000000000000000000000000000000000000000000000000000000000000005"],
    "0x0000000000000000000000000000000000000000000000000000000000000006",
  ]
);

const mockV4FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV4ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000004"],
    ["0x0000000000000000000000000000000000000000000000000000000000000005"],
    "0x0000000000000000000000000000000000000000000000000000000000000006",
  ]
);

const mockV5FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV5ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000007"],
    ["0x0000000000000000000000000000000000000000000000000000000000000008"],
    "0x0000000000000000000000000000000000000000000000000000000000000009",
  ]
);

const mockV6FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV6ReportBlob,
    ["0x000000000000000000000000000000000000000000000000000000000000000a"],
    ["0x000000000000000000000000000000000000000000000000000000000000000b"],
    "0x000000000000000000000000000000000000000000000000000000000000000c",
  ]
);

const mockV7FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV7ReportBlob,
    ["0x000000000000000000000000000000000000000000000000000000000000000d"],
    ["0x000000000000000000000000000000000000000000000000000000000000000e"],
    "0x000000000000000000000000000000000000000000000000000000000000000f",
  ]
);

const mockV8FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV8ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000007"],
    ["0x0000000000000000000000000000000000000000000000000000000000000008"],
    "0x0000000000000000000000000000000000000000000000000000000000000009",
  ]
);

const mockV9FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV9ReportBlob,
    ["0x000000000000000000000000000000000000000000000000000000000000000a"],
    ["0x000000000000000000000000000000000000000000000000000000000000000b"],
    "0x000000000000000000000000000000000000000000000000000000000000000c",
  ]
);

const mockV10FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV10ReportBlob,
    ["0x000000000000000000000000000000000000000000000000000000000000000d"],
    ["0x000000000000000000000000000000000000000000000000000000000000000e"],
    "0x000000000000000000000000000000000000000000000000000000000000000f",
  ]
);

const mockV11FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV11ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000013"],
    ["0x0000000000000000000000000000000000000000000000000000000000000014"],
    "0x0000000000000000000000000000000000000000000000000000000000000015",
  ]
);

const mockV12FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV12ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000016"],
    ["0x0000000000000000000000000000000000000000000000000000000000000017"],
    "0x0000000000000000000000000000000000000000000000000000000000000018",
  ]
);

const mockV13FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV13ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000010"],
    ["0x0000000000000000000000000000000000000000000000000000000000000011"],
    "0x0000000000000000000000000000000000000000000000000000000000000012",
  ]
);

const mockV14FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV14ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000013"],
    ["0x0000000000000000000000000000000000000000000000000000000000000014"],
    "0x0000000000000000000000000000000000000000000000000000000000000015",
  ]
);

// Create V15 report blob
const mockV15ReportBlob = abiCoder.encode(
  [
    "bytes32", // feed id
    "uint64", // valid from ts
    "uint64", // observation ts
    "uint192", // native fee
    "uint192", // link fee
    "uint64", // expires at
    "int192", // first value
    "int192", // second value
    "int192", // third value
  ],
  [
    mockV15FeedId,
    VALID_FROM,
    OBSERVATIONS,
    1000000000000000000n, // 1 native token
    2000000000000000000n, // 2 LINK
    EXPIRES_AT,
    137250000000000000000n,
    211500000000000000000n,
    95125000000000000000n,
  ]
);

const mockV15FullReport = abiCoder.encode(
  ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
  [
    mockReportContext,
    mockV15ReportBlob,
    ["0x0000000000000000000000000000000000000000000000000000000000000013"],
    ["0x0000000000000000000000000000000000000000000000000000000000000014"],
    "0x0000000000000000000000000000000000000000000000000000000000000015",
  ]
);

describe("Report Decoder", () => {
  describe("common signed metadata", () => {
    const MS_TIMESTAMP = 1759800000000; // millisecond-resolution timestamp, > 2^32

    it("should return the signed feedId, validFromTimestamp and observationsTimestamp for all versions", () => {
      const cases: Array<[string, string]> = [
        [mockV2FullReport, mockV2FeedId],
        [mockV3FullReport, mockV3FeedId],
        [mockV4FullReport, mockV4FeedId],
        [mockV5FullReport, mockV5FeedId],
        [mockV6FullReport, mockV6FeedId],
        [mockV7FullReport, mockV7FeedId],
        [mockV8FullReport, mockV8FeedId],
        [mockV9FullReport, mockV9FeedId],
        [mockV10FullReport, mockV10FeedId],
        [mockV11FullReport, mockV11FeedId],
        [mockV12FullReport, mockV12FeedId],
        [mockV13FullReport, mockV13FeedId],
        [mockV14FullReport, mockV14FeedId],
        [mockV15FullReport, mockV15FeedId],
      ];

      for (const [fullReport, feedId] of cases) {
        const decoded = decodeReport(fullReport, feedId) as DecodedReport;

        expect(decoded.feedID).toBe(feedId);
        // The signed metadata must be present (not undefined) and non-zero
        expect(decoded.validFromTimestamp).toBeGreaterThan(0);
        expect(decoded.observationsTimestamp).toBeGreaterThan(0);
        expect(decoded.expiresAt).toBeGreaterThan(0);
      }
    });

    it("should not truncate timestamps that exceed uint32 (millisecond resolution)", () => {
      // Go SDK types these fields as uint64, and ms-resolution feeds report
      // epoch-ms values in them. Decoding as uint32 silently wraps mod 2^32.
      const blob = abiCoder.encode(
        ["bytes32", "uint64", "uint64", "uint192", "uint192", "uint64", "int192", "int192", "int192"],
        [
          mockV3FeedId,
          MS_TIMESTAMP,
          MS_TIMESTAMP + 1000,
          1000000000000000000n,
          2000000000000000000n,
          MS_TIMESTAMP + 2000,
          50000000000000000000n,
          49000000000000000000n,
          51000000000000000000n,
        ]
      );
      const fullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          blob,
          ["0x0000000000000000000000000000000000000000000000000000000000000004"],
          ["0x0000000000000000000000000000000000000000000000000000000000000005"],
          "0x0000000000000000000000000000000000000000000000000000000000000006",
        ]
      );

      const decoded = decodeReport(fullReport, mockV3FeedId) as DecodedV3Report;

      expect(decoded.validFromTimestamp).toBe(MS_TIMESTAMP);
      expect(decoded.observationsTimestamp).toBe(MS_TIMESTAMP + 1000);
      expect(decoded.expiresAt).toBe(MS_TIMESTAMP + 2000);
    });

    it("should decode reports for millisecond-resolution feed IDs (resolution nibble masked)", () => {
      // Real ms-resolution feeds set the high nibble of the first feed ID byte,
      // e.g. 0x1003... for V3. The version dispatch must mask it off (see
      // go/feed/feed.go) instead of treating it as "Unknown report version: 0x1003".
      const msFeedId = "0x1003" + "1".repeat(60);
      const blob = abiCoder.encode(
        ["bytes32", "uint64", "uint64", "uint192", "uint192", "uint64", "int192", "int192", "int192"],
        [
          msFeedId,
          MS_TIMESTAMP,
          MS_TIMESTAMP + 1000,
          1000000000000000000n,
          2000000000000000000n,
          MS_TIMESTAMP + 2000,
          50000000000000000000n,
          49000000000000000000n,
          51000000000000000000n,
        ]
      );
      const fullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          blob,
          ["0x0000000000000000000000000000000000000000000000000000000000000004"],
          ["0x0000000000000000000000000000000000000000000000000000000000000005"],
          "0x0000000000000000000000000000000000000000000000000000000000000006",
        ]
      );

      const decoded = decodeReport(fullReport, msFeedId) as DecodedV3Report;

      expect(decoded.version).toBe("V3");
      expect(decoded.feedID).toBe(msFeedId);
      expect(decoded.validFromTimestamp).toBe(MS_TIMESTAMP);
      expect(decoded.observationsTimestamp).toBe(MS_TIMESTAMP + 1000);
      expect(decoded.expiresAt).toBe(MS_TIMESTAMP + 2000);
    });

    it.each(["0x2003", "0xf003"])("should reject feed IDs with an undefined resolution nibble (%s)", prefix => {
      // Only 0 (seconds) and 1 (milliseconds) are defined (see go/feed/feed.go);
      // anything else would decode timestamps in an unknown unit
      const feedId = prefix + "1".repeat(60);
      expect(() => decodeReport(mockV3FullReport, feedId)).toThrow("Unknown feed ID resolution");
      expect(() => getReportVersion(feedId)).toThrow("Unknown feed ID resolution");
    });

    it("should reject a feed ID that does not match the signed feed ID in the report", () => {
      // Decoding a V3 report with a V2 feed ID would otherwise apply the V2 schema to V3 data
      expect(() => decodeReport(mockV3FullReport, mockV2FeedId)).toThrow("Feed ID mismatch");
      // Same schema version, different stream
      const otherV3FeedId = "0x0003" + "f".repeat(60);
      expect(() => decodeReport(mockV3FullReport, otherV3FeedId)).toThrow("Feed ID mismatch");
    });

    it("should match the signed feed ID case-insensitively", () => {
      const upperFeedId = "0x000A" + "7".repeat(60);
      const decoded = decodeReport(mockV10FullReport, upperFeedId);
      expect(decoded.version).toBe("V10");
    });

    it("should not truncate v5 timestamp or v10 activationDateTime values that exceed uint32", () => {
      // Go SDK types both fields as uint64
      const v5Blob = abiCoder.encode(
        ["bytes32", "uint64", "uint64", "uint192", "uint192", "uint64", "int192", "uint64", "uint32"],
        [mockV5FeedId, 1, 1, 0n, 0n, 1, 1n, MS_TIMESTAMP, 3600]
      );
      const v10Blob = abiCoder.encode(
        [
          "bytes32",
          "uint64",
          "uint64",
          "uint192",
          "uint192",
          "uint64",
          "uint64",
          "int192",
          "uint32",
          "int192",
          "int192",
          "uint64",
          "int192",
        ],
        [mockV10FeedId, 1, 1, 0n, 0n, 1, 1n, 1n, 2, 1n, 1n, MS_TIMESTAMP, 1n]
      );
      const wrap = (blob: string) =>
        abiCoder.encode(
          ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
          [mockReportContext, blob, [], [], "0x" + "0".repeat(64)]
        );

      const v5 = decodeReport(wrap(v5Blob), mockV5FeedId) as DecodedV5Report;
      const v10 = decodeReport(wrap(v10Blob), mockV10FeedId) as DecodedV10Report;

      expect(v5.timestamp).toBe(MS_TIMESTAMP);
      expect(v10.activationDateTime).toBe(MS_TIMESTAMP);
    });
  });

  describe("v2 reports", () => {
    it("should decode valid v2 report", () => {
      const decoded = decodeReport(mockV2FullReport, mockV2FeedId) as DecodedV2Report;
      expect(decoded).toStrictEqual({
        version: "V2",
        ...commonFields(mockV2FeedId),
        price: 50000000000000000000n,
      });
    });
  });

  describe("v3 reports", () => {
    it("should decode valid v3 report", () => {
      const decoded = decodeReport(mockV3FullReport, mockV3FeedId) as DecodedV3Report;
      expect(decoded).toStrictEqual({
        version: "V3",
        ...commonFields(mockV3FeedId),
        price: 50000000000000000000n,
        bid: 49000000000000000000n,
        ask: 51000000000000000000n,
      });
    });

    it("should handle malformed v3 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV3FeedId)).toThrow();
    });
  });

  describe("v4 reports", () => {
    it("should decode valid v4 report", () => {
      const decoded = decodeReport(mockV4FullReport, mockV4FeedId) as DecodedV4Report;
      expect(decoded).toStrictEqual({
        version: "V4",
        ...commonFields(mockV4FeedId),
        price: 50000000000000000000n,
        marketStatus: 2,
      });
    });

    it("should handle malformed v4 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV4FeedId)).toThrow();
    });
  });

  describe("v5 reports", () => {
    it("should decode valid v5 report", () => {
      const decoded = decodeReport(mockV5FullReport, mockV5FeedId) as DecodedV5Report;
      expect(decoded).toStrictEqual({
        version: "V5",
        ...commonFields(mockV5FeedId),
        rate: 1234567890000000000n,
        timestamp: V5_TIMESTAMP,
        duration: 3600,
      });
    });
  });

  describe("v6 reports", () => {
    it("should decode valid v6 report", () => {
      const decoded = decodeReport(mockV6FullReport, mockV6FeedId) as DecodedV6Report;
      expect(decoded).toStrictEqual({
        version: "V6",
        ...commonFields(mockV6FeedId),
        price: 50000000000000000000n,
        price2: 51000000000000000000n,
        price3: 52000000000000000000n,
        price4: 53000000000000000000n,
        price5: 54000000000000000000n,
      });
    });
  });

  describe("v7 reports", () => {
    it("should decode valid v7 report", () => {
      const decoded = decodeReport(mockV7FullReport, mockV7FeedId) as DecodedV7Report;
      expect(decoded).toStrictEqual({
        version: "V7",
        ...commonFields(mockV7FeedId),
        exchangeRate: 987654321000000000n,
      });
    });
  });

  describe("v8 reports", () => {
    it("should decode valid v8 report", () => {
      const decoded = decodeReport(mockV8FullReport, mockV8FeedId) as DecodedV8Report;
      expect(decoded).toStrictEqual({
        version: "V8",
        ...commonFields(mockV8FeedId),
        lastUpdateTimestamp: V8_LAST_UPDATE_TIMESTAMP,
        midPrice: 60000000000000000000n,
        marketStatus: 2,
      });
    });

    it("should preserve nanosecond-precision lastUpdateTimestamp for v8 reports", () => {
      const nsTimestamp = 1790587056509123457n; // exceeds Number.MAX_SAFE_INTEGER
      const reportBlob = abiCoder.encode(
        ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "uint64", "int192", "uint32"],
        [
          mockV8FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          nsTimestamp,
          60000000000000000000n,
          2,
        ]
      );
      const fullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          reportBlob,
          ["0x0000000000000000000000000000000000000000000000000000000000000007"],
          ["0x0000000000000000000000000000000000000000000000000000000000000008"],
          "0x0000000000000000000000000000000000000000000000000000000000000009",
        ]
      );

      const decoded = decodeReport(fullReport, mockV8FeedId) as DecodedV8Report;

      expect(decoded.lastUpdateTimestamp).toBe(nsTimestamp);
    });

    it("should handle malformed v8 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV8FeedId)).toThrow();
    });

    it("should validate market status for v8 reports", () => {
      // Create invalid market status blob
      const invalidMarketStatusBlob = abiCoder.encode(
        ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "uint64", "int192", "uint32"],
        [
          mockV8FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          BigInt(Math.floor(Date.now() / 1000)),
          60000000000000000000n,
          99, // Invalid market status
        ]
      );

      const invalidFullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          invalidMarketStatusBlob,
          ["0x0000000000000000000000000000000000000000000000000000000000000007"],
          ["0x0000000000000000000000000000000000000000000000000000000000000008"],
          "0x0000000000000000000000000000000000000000000000000000000000000009",
        ]
      );

      expect(() => decodeReport(invalidFullReport, mockV8FeedId)).toThrow("Invalid market status");
    });
  });

  describe("v9 reports", () => {
    it("should decode valid v9 report", () => {
      const decoded = decodeReport(mockV9FullReport, mockV9FeedId) as DecodedV9Report;
      expect(decoded).toStrictEqual({
        version: "V9",
        ...commonFields(mockV9FeedId),
        navPerShare: 1050000000000000000n,
        navDate: Number(V9_NAV_DATE),
        aum: 100000000000000000000000n,
        ripcord: 0,
      });
    });

    it("should handle malformed v9 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV9FeedId)).toThrow();
    });

    it("should handle ripcord flag validation for v9 reports", () => {
      // Test normal ripcord (0)
      const normalDecoded = decodeReport(mockV9FullReport, mockV9FeedId) as DecodedV9Report;
      expect(normalDecoded.ripcord).toBe(0);

      // Test paused ripcord (1)
      const pausedRipcordBlob = abiCoder.encode(
        ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "uint64", "int192", "uint32"],
        [
          mockV9FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          1050000000000000000n,
          BigInt(Math.floor(Date.now() / 1000)),
          100000000000000000000000n,
          1, // Paused ripcord
        ]
      );

      const pausedFullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          pausedRipcordBlob,
          ["0x000000000000000000000000000000000000000000000000000000000000000a"],
          ["0x000000000000000000000000000000000000000000000000000000000000000b"],
          "0x000000000000000000000000000000000000000000000000000000000000000c",
        ]
      );

      const pausedDecoded = decodeReport(pausedFullReport, mockV9FeedId) as DecodedV9Report;
      expect(pausedDecoded.ripcord).toBe(1);
    });

    it("should reject invalid ripcord values for v9 reports", () => {
      // Test invalid ripcord (2) - should throw error
      const invalidRipcordBlob = abiCoder.encode(
        ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "uint64", "int192", "uint32"],
        [
          mockV9FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          1050000000000000000n,
          BigInt(Math.floor(Date.now() / 1000)),
          100000000000000000000000n,
          2, // Invalid ripcord value
        ]
      );

      const invalidFullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          invalidRipcordBlob,
          ["0x000000000000000000000000000000000000000000000000000000000000000a"],
          ["0x000000000000000000000000000000000000000000000000000000000000000b"],
          "0x000000000000000000000000000000000000000000000000000000000000000c",
        ]
      );

      expect(() => decodeReport(invalidFullReport, mockV9FeedId)).toThrow(
        "Invalid ripcord value: 2. Must be 0 (normal) or 1 (paused)"
      );
    });
  });

  describe("v10 reports", () => {
    it("should decode valid v10 report", () => {
      const decoded = decodeReport(mockV10FullReport, mockV10FeedId) as DecodedV10Report;
      expect(decoded).toStrictEqual({
        version: "V10",
        ...commonFields(mockV10FeedId),
        lastUpdateTimestamp: V10_LAST_UPDATE_TIMESTAMP,
        price: 75000000000000000000n,
        marketStatus: 2,
        currentMultiplier: 1000000000000000000n,
        newMultiplier: 1100000000000000000n,
        activationDateTime: V10_ACTIVATION_DATE_TIME,
        tokenizedPrice: 150000000000000000000n,
      });
    });

    it("should handle malformed v10 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV10FeedId)).toThrow();
    });

    it("should validate market status for v10 reports", () => {
      // Create invalid market status blob
      const invalidMarketStatusBlob = abiCoder.encode(
        [
          "bytes32",
          "uint32",
          "uint32",
          "uint192",
          "uint192",
          "uint32",
          "uint64",
          "int192",
          "uint32",
          "int192",
          "int192",
          "uint32",
          "int192",
        ],
        [
          mockV10FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          BigInt(Math.floor(Date.now() / 1000)),
          75000000000000000000n,
          99, // Invalid market status
          1000000000000000000n,
          1100000000000000000n,
          Math.floor(Date.now() / 1000) + 86400,
          150000000000000000000n,
        ]
      );

      const invalidFullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          invalidMarketStatusBlob,
          ["0x000000000000000000000000000000000000000000000000000000000000000d"],
          ["0x000000000000000000000000000000000000000000000000000000000000000e"],
          "0x000000000000000000000000000000000000000000000000000000000000000f",
        ]
      );

      expect(() => decodeReport(invalidFullReport, mockV10FeedId)).toThrow("Invalid market status");
    });

    it("should preserve nanosecond-precision lastUpdateTimestamp for v10 reports", () => {
      const nsTimestamp = 1790587056509123457n; // exceeds Number.MAX_SAFE_INTEGER
      const reportBlob = abiCoder.encode(
        [
          "bytes32",
          "uint32",
          "uint32",
          "uint192",
          "uint192",
          "uint32",
          "uint64",
          "int192",
          "uint32",
          "int192",
          "int192",
          "uint32",
          "int192",
        ],
        [
          mockV10FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          nsTimestamp,
          75000000000000000000n,
          2,
          1000000000000000000n,
          1100000000000000000n,
          Math.floor(Date.now() / 1000) + 86400,
          150000000000000000000n,
        ]
      );
      const fullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          reportBlob,
          ["0x0000000000000000000000000000000000000000000000000000000000000007"],
          ["0x0000000000000000000000000000000000000000000000000000000000000008"],
          "0x0000000000000000000000000000000000000000000000000000000000000009",
        ]
      );

      const decoded = decodeReport(fullReport, mockV10FeedId) as DecodedV10Report;

      expect(decoded.lastUpdateTimestamp).toBe(nsTimestamp);
    });
  });

  describe("v11 reports", () => {
    it("should decode valid v11 report", () => {
      const decoded = decodeReport(mockV11FullReport, mockV11FeedId) as DecodedV11Report;
      expect(decoded).toStrictEqual({
        version: "V11",
        ...commonFields(mockV11FeedId),
        mid: 103000000000000000000n,
        lastSeenTimestampNs: V11_LAST_SEEN_TIMESTAMP_NS,
        bid: 101000000000000000000n,
        bidVolume: 10001n,
        ask: 105000000000000000000n,
        askVolume: 10002n,
        lastTradedPrice: 104000000000000000000n,
        marketStatus: 2,
      });
    });

    it("should handle malformed v11 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV11FeedId)).toThrow();
    });
  });

  describe("v12 reports", () => {
    it("should decode valid v12 report", () => {
      const decoded = decodeReport(mockV12FullReport, mockV12FeedId) as DecodedV12Report;
      expect(decoded).toStrictEqual({
        version: "V12",
        ...commonFields(mockV12FeedId),
        navPerShare: 1050000000000000000n,
        nextNavPerShare: 1060000000000000000n,
        navDate: Number(V12_NAV_DATE),
        ripcord: 0,
      });
    });

    it("should handle malformed v12 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV12FeedId)).toThrow();
    });

    it("should handle ripcord flag validation for v12 reports", () => {
      // Test normal ripcord (0)
      const normalDecoded = decodeReport(mockV12FullReport, mockV12FeedId) as DecodedV12Report;
      expect(normalDecoded.ripcord).toBe(0);

      // Test paused ripcord (1)
      const pausedRipcordBlob = abiCoder.encode(
        ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "int192", "uint64", "uint32"],
        [
          mockV12FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          1050000000000000000n,
          1060000000000000000n,
          BigInt(Math.floor(Date.now() / 1000)),
          1, // Paused ripcord
        ]
      );

      const pausedFullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          pausedRipcordBlob,
          ["0x000000000000000000000000000000000000000000000000000000000000000a"],
          ["0x000000000000000000000000000000000000000000000000000000000000000b"],
          "0x000000000000000000000000000000000000000000000000000000000000000c",
        ]
      );

      const pausedDecoded = decodeReport(pausedFullReport, mockV12FeedId) as DecodedV12Report;
      expect(pausedDecoded.ripcord).toBe(1);
    });

    it("should reject invalid ripcord values for v12 reports", () => {
      // Test invalid ripcord (2) - should throw error
      const invalidRipcordBlob = abiCoder.encode(
        ["bytes32", "uint32", "uint32", "uint192", "uint192", "uint32", "int192", "int192", "uint64", "uint32"],
        [
          mockV12FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          1050000000000000000n,
          1060000000000000000n,
          BigInt(Math.floor(Date.now() / 1000)),
          2, // Invalid ripcord value
        ]
      );

      const invalidFullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          invalidRipcordBlob,
          ["0x000000000000000000000000000000000000000000000000000000000000000a"],
          ["0x000000000000000000000000000000000000000000000000000000000000000b"],
          "0x000000000000000000000000000000000000000000000000000000000000000c",
        ]
      );

      expect(() => decodeReport(invalidFullReport, mockV12FeedId)).toThrow(
        "Invalid ripcord value: 2. Must be 0 (normal) or 1 (paused)"
      );
    });
  });

  describe("v13 reports", () => {
    it("should decode valid v13 report", () => {
      const decoded = decodeReport(mockV13FullReport, mockV13FeedId) as DecodedV13Report;
      expect(decoded).toStrictEqual({
        version: "V13",
        ...commonFields(mockV13FeedId),
        bestAsk: 75000000000000000000n,
        bestBid: 78000000000000000000n,
        askVolume: 10000,
        bidVolume: 11000,
        lastTradedPrice: 76000000000000000000n,
      });
    });

    it("should handle malformed v13 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV13FeedId)).toThrow();
    });
  });

  describe("v15 reports", () => {
    it("should decode valid v15 report", () => {
      const decoded = decodeReport(mockV15FullReport, mockV15FeedId) as DecodedV15Report;

      expect(decoded.version).toBe("V15");
      expect(decoded.feedID).toBe(mockV15FeedId);
      expect(decoded.nativeFee).toBe(1000000000000000000n);
      expect(decoded.linkFee).toBe(2000000000000000000n);
      expect(decoded.expiresAt).toBeGreaterThan(decoded.observationsTimestamp);
      expect(decoded.adaptiveRate).toBe(137250000000000000000n);
      expect(decoded.referenceRate).toBe(211500000000000000000n);
      expect(decoded.marketRate).toBe(95125000000000000000n);
    });

    it("should decode negative values", () => {
      const blob = abiCoder.encode(
        ["bytes32", "uint64", "uint64", "uint192", "uint192", "uint64", "int192", "int192", "int192"],
        [mockV15FeedId, 1, 1, 0n, 0n, 2, -1n, -2n, -3n]
      );
      const fullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          blob,
          ["0x0000000000000000000000000000000000000000000000000000000000000013"],
          ["0x0000000000000000000000000000000000000000000000000000000000000014"],
          "0x0000000000000000000000000000000000000000000000000000000000000015",
        ]
      );
      const decoded = decodeReport(fullReport, mockV15FeedId) as DecodedV15Report;

      expect(decoded.adaptiveRate).toBe(-1n);
      expect(decoded.referenceRate).toBe(-2n);
      expect(decoded.marketRate).toBe(-3n);
    });

    it("should decode millisecond timestamps above 2^32", () => {
      const msFeedId = "0x100f" + "7".repeat(60);
      const ms = 1759800000000;
      const blob = abiCoder.encode(
        ["bytes32", "uint64", "uint64", "uint192", "uint192", "uint64", "int192", "int192", "int192"],
        [msFeedId, ms, ms + 1000, 0n, 0n, ms + 2000, 1n, 2n, 3n]
      );
      const fullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          blob,
          ["0x0000000000000000000000000000000000000000000000000000000000000013"],
          ["0x0000000000000000000000000000000000000000000000000000000000000014"],
          "0x0000000000000000000000000000000000000000000000000000000000000015",
        ]
      );
      const decoded = decodeReport(fullReport, msFeedId) as DecodedV15Report;

      expect(decoded.validFromTimestamp).toBe(ms);
      expect(decoded.observationsTimestamp).toBe(ms + 1000);
      expect(decoded.expiresAt).toBe(ms + 2000);
    });

    it("should reject a short v15 report blob", () => {
      const blob = abiCoder.encode(
        ["bytes32", "uint64", "uint64", "uint192", "uint192", "uint64", "int192", "int192"],
        [mockV15FeedId, 1, 1, 0n, 0n, 2, 1n, 2n]
      );
      const fullReport = abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          blob,
          ["0x0000000000000000000000000000000000000000000000000000000000000013"],
          ["0x0000000000000000000000000000000000000000000000000000000000000014"],
          "0x0000000000000000000000000000000000000000000000000000000000000015",
        ]
      );
      expect(() => decodeReport(fullReport, mockV15FeedId)).toThrow();
    });

    it("should handle malformed v15 report", () => {
      expect(() => decodeReport("0xinvalid", mockV15FeedId)).toThrow();
    });
  });

  describe("v14 reports", () => {
    it("should decode valid v14 report", () => {
      const decoded = decodeReport(mockV14FullReport, mockV14FeedId) as DecodedV14Report;

      expect(decoded).toBeDefined();
      expect(decoded.version).toBe("V14");
      expect(decoded.nativeFee).toBeDefined();
      expect(decoded.linkFee).toBeDefined();
      expect(decoded.expiresAt).toBeDefined();
      expect(decoded.midPrice).toBeDefined();
      expect(decoded.bidPrice).toBeDefined();
      expect(decoded.askPrice).toBeDefined();
      expect(decoded.expiryTime).toBeDefined();
      expect(decoded.firstDayOfNotice).toBeDefined();
      expect(decoded.lastSeenTimestampNs).toBeDefined();
      expect(decoded.marketStatus).toBeDefined();
      expect(decoded.contractMonth).toBeDefined();
      expect(decoded.goldmanRollPrice).toBeDefined();
      expect(decoded.currentBusinessDay).toBeDefined();
      expect(decoded.interpolatedGoldmanRollPrice).toBeDefined();
    });

    it("should handle malformed v14 report", () => {
      const malformedReport = "0xinvalid";
      expect(() => decodeReport(malformedReport, mockV14FeedId)).toThrow();
    });

    it("should decode all v14 fields correctly", () => {
      const decoded = decodeReport(mockV14FullReport, mockV14FeedId) as DecodedV14Report;

      // Verify field types
      expect(typeof decoded.midPrice).toBe("bigint");
      expect(typeof decoded.bidPrice).toBe("bigint");
      expect(typeof decoded.askPrice).toBe("bigint");
      expect(typeof decoded.expiryTime).toBe("bigint");
      expect(typeof decoded.firstDayOfNotice).toBe("bigint");
      expect(typeof decoded.lastSeenTimestampNs).toBe("bigint");
      expect(typeof decoded.marketStatus).toBe("number");
      expect(typeof decoded.contractMonth).toBe("number");
      expect(typeof decoded.goldmanRollPrice).toBe("bigint");
      expect(typeof decoded.currentBusinessDay).toBe("number");
      expect(typeof decoded.interpolatedGoldmanRollPrice).toBe("bigint");

      // Verify values round-trip from the encoded blob
      expect(decoded.midPrice).toBe(100000000000000000000n);
      expect(decoded.bidPrice).toBe(99000000000000000000n);
      expect(decoded.askPrice).toBe(101000000000000000000n);
      expect(decoded.expiryTime).toBe(1790035200n);
      expect(decoded.firstDayOfNotice).toBe(1700000005n);
      expect(decoded.lastSeenTimestampNs).toBe(1700000000000000000n);
      expect(decoded.marketStatus).toBe(2);
      expect(decoded.contractMonth).toBe(1);
      expect(decoded.goldmanRollPrice).toBe(102000000000000000000n);
      expect(decoded.currentBusinessDay).toBe(3);
      expect(decoded.interpolatedGoldmanRollPrice).toBe(103000000000000000000n);
    });

    // Build a full V14 report, overriding expiryTime and/or contractMonth.
    const buildV14FullReport = (expiryTime: bigint, contractMonth: number) => {
      const blob = abiCoder.encode(
        [
          "bytes32",
          "uint32",
          "uint32",
          "uint192",
          "uint192",
          "uint32",
          "int192",
          "int192",
          "int192",
          "uint64",
          "uint64",
          "uint64",
          "uint32",
          "uint32",
          "int192",
          "uint32",
          "int192",
        ],
        [
          mockV14FeedId,
          VALID_FROM,
          OBSERVATIONS,
          1000000000000000000n,
          2000000000000000000n,
          EXPIRES_AT,
          100000000000000000000n,
          99000000000000000000n,
          101000000000000000000n,
          expiryTime,
          1700000005n,
          1700000000000000000n,
          2,
          contractMonth,
          102000000000000000000n,
          3,
          103000000000000000000n,
        ]
      );
      return abiCoder.encode(
        ["bytes32[3]", "bytes", "bytes32[]", "bytes32[]", "bytes32"],
        [
          mockReportContext,
          blob,
          ["0x0000000000000000000000000000000000000000000000000000000000000013"],
          ["0x0000000000000000000000000000000000000000000000000000000000000014"],
          "0x0000000000000000000000000000000000000000000000000000000000000015",
        ]
      );
    };

    it.each([0, 13, 100, 4294967295])("should reject contract month %s, outside the valid 1-12 range", month => {
      const report = buildV14FullReport(1790035200n, month);
      expect(() => decodeReport(report, mockV14FeedId)).toThrow("Invalid contract month");
    });

    it.each([0n, 1790035200n, 18446744073709551615n])(
      "should decode expiry time %s as a UNIX timestamp in epoch seconds",
      expiryTime => {
        const report = buildV14FullReport(expiryTime, 1);
        const decoded = decodeReport(report, mockV14FeedId) as DecodedV14Report;
        expect(decoded.expiryTime).toBe(expiryTime);
      }
    );
  });

  describe("edge cases", () => {
    it("should handle empty report", () => {
      expect(() => decodeReport("", mockV3FeedId)).toThrow();
    });

    it("should handle non-hex input", () => {
      expect(() => decodeReport("not-hex", mockV3FeedId)).toThrow();
    });

    it("should handle invalid version", () => {
      const invalidFeedId = "0x0009" + "1".repeat(60);
      expect(() => decodeReport(mockV3FullReport, invalidFeedId)).toThrow();
    });
  });
});
