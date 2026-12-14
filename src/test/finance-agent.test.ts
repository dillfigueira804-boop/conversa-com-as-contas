import { describe, expect, it } from "vitest";
import { answer, getAlerts, getNetWorth, getSummary } from "@/lib/finance-agent";
import { ACCOUNTS, TRANSACTIONS } from "@/lib/finance-data";

const tableText = (q: string) =>
  answer(q)
    .blocks.flatMap((b) => (b.kind === "table" ? [...b.rows, b.footer ?? []] : []))
    .flat()
    .map((c) => c.text);

describe("dados pré-carregados", () => {
  it("tem 3 contas com os valores pedidos e 10 transações", () => {
    expect(ACCOUNTS.map((a) => a.amount)).toEqual([4850, 12300, 1420.5]);
    expect(TRANSACTIONS).toHaveLength(10);
  });
});

describe("agente financeiro", () => {
  it("mostra os três saldos e o patrimônio líquido", () => {
    const cells = tableText("Qual é o meu saldo?");
    expect(cells).toContain("R$ 4.850,00");
    expect(cells).toContain("R$ 12.300,00");
    expect(cells).toContain("-R$ 1.420,50");
    expect(getNetWorth()).toBeCloseTo(15729.5);
  });

  it("calcula o resumo mensal a partir das transações", () => {
    const s = getSummary();
    expect(s.income).toBe(6500);
    expect(s.spent).toBeCloseTo(1594.4);
    expect(s.byCategory[0]?.category).toBe("Alimentação");
    expect(s.byCategory[0]?.total).toBeCloseTo(679.7);
  });

  it("filtra o extrato pela categoria perguntada", () => {
    const r = answer("Quanto gastei com alimentação?");
    expect(r.text).toContain("R$ 679,70");
    const block = r.blocks[0];
    expect(block?.kind === "table" && block.rows.length).toBe(3);
  });

  it("alerta o vencimento da fatura e os gastos elevados", () => {
    const alerts = getAlerts();
    expect(alerts[0]).toMatchObject({ level: "alto", title: "Fatura do cartão vence em 6 dias" });
    expect(alerts.map((a) => a.title)).toContain("Gastos elevados em Alimentação");
    expect(answer("Quando vence a fatura?").blocks[0]?.kind).toBe("alerts");
  });
});
