import { describe, expect, it } from "@jest/globals";
import { decodeReport, getReportVersion, MarketStatus, ReportDecodingError } from "../../../src/decoder";

describe("decoder subpath", () => {
  it("exports the decoder API from one entry point", () => {
    expect(typeof decodeReport).toBe("function");
    expect(getReportVersion("0x0003" + "0".repeat(60))).toBe("V3");
    expect(MarketStatus.ACTIVE).toBe(2);
    expect(new ReportDecodingError("decode failed")).toBeInstanceOf(Error);
  });
});
