/**
 * Decodes real signed V3 reports from the testnet. The expected values do not come from
 * an encoder, so this test is independent of ox and ethers.
 */
import { describe, expect, it } from "@jest/globals";
import { decodeReport } from "../../../src";
import fixture from "./fixtures/testnet-v3-reports.json";

describe("testnet V3 reports", () => {
  for (const report of fixture.reports) {
    it(`decodes ${report.feedID.slice(0, 18)}...`, () => {
      expect(decodeReport(report.fullReport, report.feedID)).toStrictEqual({
        version: "V3",
        feedID: report.feedID,
        validFromTimestamp: report.validFromTimestamp,
        observationsTimestamp: report.observationsTimestamp,
        nativeFee: BigInt(report.nativeFee),
        linkFee: BigInt(report.linkFee),
        expiresAt: report.expiresAt,
        price: BigInt(report.price),
        bid: BigInt(report.bid),
        ask: BigInt(report.ask),
      });
    });
  }
});
