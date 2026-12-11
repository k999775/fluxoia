import { describe, expect, it } from "vitest";
import { parseQuickText, parseStatement, summarize } from "@/lib/finance/ai-parser";

describe("parseQuickText", () => {
  it("splits the example phrase into 3 categorized transactions", () => {
    const r = parseQuickText("recebi 850 cliente, paguei 120 internet, 38 almoço", "2026-12-11", "pf");
    expect(r).toHaveLength(3);
    expect(r[0]).toMatchObject({ amount: 850, type: "entrada", profile: "pj" });
    expect(r[1]).toMatchObject({ amount: 120, type: "saida", category: "Moradia/Contas" });
    expect(r[2]).toMatchObject({ amount: 38, type: "saida", category: "Alimentação" });
  });
});

describe("parseStatement", () => {
  it("reads date, sign and value from statement lines", () => {
    const r = parseStatement("05/12 Pix recebido Maria R$ 1.250,00\n06/12 Uber -R$ 23,40", "2026-12-11", "pf");
    expect(r[0]).toMatchObject({ date: "2026-12-05", amount: 1250, type: "entrada" });
    expect(r[1]).toMatchObject({ date: "2026-12-06", amount: 23.4, type: "saida", category: "Transporte" });
  });
});

describe("summarize", () => {
  it("computes balance and biggest expense category", () => {
    const s = summarize([
      { amount: 1000, type: "entrada", category: "Receitas" },
      { amount: 300, type: "saida", category: "Lazer" },
      { amount: 100, type: "saida", category: "Transporte" },
    ]);
    expect(s.balance).toBe(600);
    expect(s.topCategory).toEqual({ name: "Lazer", value: 300 });
  });
});
