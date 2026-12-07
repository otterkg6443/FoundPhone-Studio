import { describe, it, expect } from "vitest";
import { registry } from "./registry";
import { catalogSkins } from "./skins/catalog";
import { makeItem, validateWork } from "./schema";
import { createWork } from "./demo";
import { getFields } from "./fields";
import { healthTypes, recordFor } from "./skins/CalibratedSystemApps";
describe("independent app coverage and authored attributes", () => {
  it("removes period tracking from the Health app", () => {
    expect(healthTypes.map((type) => type.id)).toEqual([
      "activity",
      "sleep",
      "steps",
    ]);
    expect(recordFor([], "cycle")).toBeUndefined();
  });

  it("handles an empty or unknown Health category without crashing", () => {
    expect(recordFor([], "")).toBeUndefined();
    expect(recordFor([], "unknown")).toBeUndefined();
    expect(recordFor([], "activity")).toBeUndefined();
    expect(
      recordFor(
        [makeItem({ title: "今日步数", meta: { metric: "步数" } })],
        "steps",
      )?.title,
    ).toBe("今日步数");
  });

  it("routes all 47 built-in app identities through dedicated screens", () => {
    const previous = [
      "wechat",
      "whatsapp",
      "instagram",
      "calculator",
      "settings", "appstore",
    ];
    expect(Object.keys(catalogSkins)).toHaveLength(44);
    for (const app of registry)
      expect(previous.includes(app.id) || app.id in catalogSkins).toBe(true);
  });
  it("defaults new metadata safely when reading legacy item records", () => {
    const w = JSON.parse(JSON.stringify(createWork()));
    for (const items of Object.values(w.data) as Record<string, unknown>[][])
      for (const i of items) { delete i.meta; delete i.avatar; }
    expect(validateWork(w).data.notes[0].meta).toEqual({});
    expect(validateWork(w).data.wechat[0].avatar).toBe("");
  });
  it("roundtrips authored amounts, status, server and position data", () => {
    const w = createWork();
    w.data.alipay = [
      makeItem({
        title: "书店收款",
        meta: { amount: "-38.00", status: "交易成功", merchant: "城南旧书店" },
      }),
    ];
    w.data.discord = [
      makeItem({ meta: { server: "夜班", status: "离线" }, folder: "线索" }),
    ];
    const copy = validateWork(JSON.parse(JSON.stringify(w)));
    expect(copy.data.alipay[0].meta.amount).toBe("-38.00");
    expect(copy.data.discord[0].meta.server).toBe("夜班");
    expect(getFields("alipay").some((f) => f.key === "amount")).toBe(true);
  });
  it("rejects non-string or oversized authored attribute values", () => {
    expect(() =>
      makeItem({ meta: { amount: 42 } as unknown as Record<string, string> }),
    ).toThrow();
    expect(() => makeItem({ meta: { url: "x".repeat(2001) } })).toThrow();
  });
});
