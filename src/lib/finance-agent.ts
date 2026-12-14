import {
  ACCOUNTS,
  CATEGORIES,
  MONTH_LABEL,
  SYNC_DATE,
  TRANSACTIONS,
  type Category,
  type McpServer,
  type Transaction,
} from "./finance-data";

export type Tone = "positive" | "negative" | "muted";
export type Cell = { text: string; tone?: Tone; numeric?: boolean };
export type AlertLevel = "alto" | "medio" | "info";

export type Block =
  | { kind: "table"; title: string; columns: string[]; rows: Cell[][]; footer?: Cell[] }
  | { kind: "bars"; title: string; items: { label: string; value: string; pct: number }[] }
  | { kind: "alerts"; items: { level: AlertLevel; title: string; detail: string }[] };

export type McpCall = { server: McpServer; tool: string };
export type AgentReply = { text: string; blocks: Block[]; calls: McpCall[] };

/** Limites dos alertas inteligentes. */
export const ALERT_RULES = {
  dueSoonDays: 7,
  categoryShare: 0.3,
  largePurchase: 400,
};

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatBRL = (v: number) => brl.format(v).replace(/\u00a0/g, " ");
export const formatDate = (iso: string) => {
  const [y = "", m = "", d = ""] = iso.split("-");
  return `${d}/${m}/${y}`;
};
const pct = (v: number) => `${(v * 100).toFixed(1).replace(".", ",")}%`;
const daysBetween = (fromIso: string, toIso: string) =>
  Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86_400_000);

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const has = (q: string, words: string[]) => words.some((w) => q.includes(w));

// ---------- análises ----------
const expenses = () => TRANSACTIONS.filter((t) => t.amount < 0);
const sum = (list: Transaction[]) => list.reduce((acc, t) => acc + t.amount, 0);

export function getSummary() {
  const income = sum(TRANSACTIONS.filter((t) => t.amount > 0));
  const spent = Math.abs(sum(expenses()));
  const byCategory = CATEGORIES.filter((c) => c !== "Salário")
    .map((category) => {
      const total = Math.abs(sum(expenses().filter((t) => t.category === category)));
      return { category, total, share: spent ? total / spent : 0 };
    })
    .sort((a, b) => b.total - a.total);
  const largest = [...expenses()].sort((a, b) => a.amount - b.amount)[0];
  return {
    income,
    spent,
    net: income - spent,
    savingsRate: income ? (income - spent) / income : 0,
    byCategory,
    largest,
  };
}

export function getNetWorth() {
  return ACCOUNTS.reduce((acc, a) => acc + (a.kind === "cartao" ? -a.amount : a.amount), 0);
}

export function getAlerts() {
  const items: { level: AlertLevel; title: string; detail: string }[] = [];
  const card = ACCOUNTS.find((a) => a.kind === "cartao");
  const checking = ACCOUNTS.find((a) => a.kind === "corrente");
  const s = getSummary();

  if (card?.dueDate) {
    const days = daysBetween(SYNC_DATE, card.dueDate);
    const covers = checking && checking.amount >= card.amount;
    items.push({
      level: days <= ALERT_RULES.dueSoonDays ? "alto" : "info",
      title: `Fatura do cartão vence em ${days} dias`,
      detail: `${formatBRL(card.amount)} com vencimento em ${formatDate(card.dueDate)}. ${
        covers
          ? `O saldo da Conta Corrente (${formatBRL(checking.amount)}) cobre o valor.`
          : "O saldo da Conta Corrente não cobre o valor — considere transferir da Poupança."
      }`,
    });
  }

  for (const c of s.byCategory) {
    if (c.share > ALERT_RULES.categoryShare) {
      items.push({
        level: "medio",
        title: `Gastos elevados em ${c.category}`,
        detail: `${formatBRL(c.total)} no mês — ${pct(c.share)} de todas as despesas.`,
      });
    }
  }

  for (const t of expenses()) {
    if (Math.abs(t.amount) >= ALERT_RULES.largePurchase) {
      items.push({
        level: "medio",
        title: `Compra de valor alto: ${t.description}`,
        detail: `${formatBRL(Math.abs(t.amount))} em ${formatDate(t.date)} (${t.category}).`,
      });
    }
  }

  const subs = expenses().filter((t) => t.category === "Assinaturas");
  if (subs.length) {
    items.push({
      level: "info",
      title: `${subs.length} assinaturas recorrentes ativas`,
      detail: `${subs.map((t) => t.description).join(" e ")} somam ${formatBRL(Math.abs(sum(subs)))} por mês.`,
    });
  }

  items.push({
    level: "info",
    title: "Mês no azul",
    detail: `Você gastou ${formatBRL(s.spent)} de ${formatBRL(s.income)} recebidos — sobra de ${pct(s.savingsRate)} da renda.`,
  });

  return items;
}

// ---------- blocos ----------
const money = (v: number, signed = false): Cell => ({
  text: signed && v > 0 ? `+${formatBRL(v)}` : formatBRL(v),
  numeric: true,
  ...(signed ? { tone: v >= 0 ? ("positive" as const) : ("negative" as const) } : {}),
});

const accountName = (id: string) => ACCOUNTS.find((a) => a.id === id)?.name ?? id;

function balancesBlock(): Block {
  return {
    kind: "table",
    title: "Saldos das contas",
    columns: ["Conta", "Instituição", "Origem", "Valor"],
    rows: ACCOUNTS.map((a) => [
      { text: a.kind === "cartao" ? `${a.name} (fatura atual)` : a.name },
      { text: a.institution, tone: "muted" as const },
      { text: a.source, tone: "muted" as const },
      a.kind === "cartao"
        ? { text: `-${formatBRL(a.amount)}`, numeric: true, tone: "negative" as const }
        : money(a.amount),
    ]),
    footer: [{ text: "Patrimônio líquido" }, { text: "" }, { text: "" }, money(getNetWorth())],
  };
}

function statementBlock(category?: Category): Block {
  const list = TRANSACTIONS.filter((t) => !category || t.category === category).sort(
    (a, b) =>
      CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.date.localeCompare(b.date),
  );
  return {
    kind: "table",
    title: category ? `Extrato — ${category}` : "Extrato por categoria",
    columns: ["Data", "Descrição", "Categoria", "Conta", "Valor"],
    rows: list.map((t) => [
      { text: formatDate(t.date).slice(0, 5), tone: "muted" as const },
      { text: t.description },
      { text: t.category },
      { text: accountName(t.accountId), tone: "muted" as const },
      money(t.amount, true),
    ]),
    footer: [
      { text: `${list.length} ${list.length === 1 ? "lançamento" : "lançamentos"}` },
      { text: "" },
      { text: "" },
      { text: "Total" },
      money(sum(list), true),
    ],
  };
}

function categoryBars(): Block {
  const s = getSummary();
  return {
    kind: "bars",
    title: "Despesas por categoria",
    items: s.byCategory.map((c) => ({
      label: c.category,
      value: `${formatBRL(c.total)} · ${pct(c.share)}`,
      pct: Math.round(c.share * 100),
    })),
  };
}

function summaryBlock(): Block {
  const s = getSummary();
  return {
    kind: "table",
    title: `Resumo mensal — ${MONTH_LABEL}`,
    columns: ["Indicador", "Valor"],
    rows: [
      [{ text: "Receitas" }, money(s.income, true)],
      [{ text: "Despesas" }, money(-s.spent, true)],
      [{ text: "Sobra do mês" }, money(s.net, true)],
      [{ text: "Percentual da renda poupado" }, { text: pct(s.savingsRate), numeric: true }],
      ...(s.largest
        ? [
            [
              { text: `Maior gasto (${s.largest.description})` },
              money(s.largest.amount, true),
            ],
          ]
        : []),
    ],
  };
}

// ---------- roteamento de intenção ----------
const CATEGORY_WORDS: Record<Category, string[]> = {
  Alimentação: ["alimenta", "comida", "mercado", "restaurante", "ifood"],
  Transporte: ["transporte", "uber", "combust", "gasolina"],
  Assinaturas: ["assinatura", "netflix", "spotify", "streaming"],
  Salário: ["salario", "renda", "receita", "recebi"],
  Lazer: ["lazer", "cinema", "show", "diversao"],
};

const PLUGGY_ACCOUNTS: McpCall = { server: "Pluggy Open Finance", tool: "accounts.list" };
const PLAID_BALANCE: McpCall = { server: "Plaid Sandbox", tool: "accounts.balance.get" };
const PLAID_TX: McpCall = { server: "Plaid Sandbox", tool: "transactions.get" };
const PLUGGY_TX: McpCall = { server: "Pluggy Open Finance", tool: "transactions.list" };
const PLAID_LIAB: McpCall = { server: "Plaid Sandbox", tool: "liabilities.get" };

export function answer(question: string): AgentReply {
  const q = normalize(question).trim();
  const s = getSummary();

  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai)\b/.test(q) && q.length < 25) {
    return {
      text: "Olá! Posso mostrar seus saldos, o extrato por categoria, o resumo do mês ou os alertas das suas contas. O que você quer ver?",
      blocks: [],
      calls: [],
    };
  }

  if (has(q, ["alerta", "aviso", "vence", "vencimento", "fatura", "elevad", "atencao", "risco"])) {
    const alerts = getAlerts();
    const urgent = alerts.filter((a) => a.level !== "info").length;
    return {
      text: `Analisei suas contas e transações e encontrei ${urgent} ${urgent === 1 ? "ponto" : "pontos"} de atenção.`,
      blocks: [{ kind: "alerts", items: alerts }],
      calls: [PLAID_LIAB, PLUGGY_TX],
    };
  }

  const category = CATEGORIES.find((c) => has(q, CATEGORY_WORDS[c]));
  if (category) {
    const list = TRANSACTIONS.filter((t) => t.category === category);
    const total = sum(list);
    const share = s.byCategory.find((c) => c.category === category)?.share;
    return {
      text:
        category === "Salário"
          ? `Você recebeu ${formatBRL(total)} em ${MONTH_LABEL}.`
          : `Você gastou ${formatBRL(Math.abs(total))} com ${category} em ${MONTH_LABEL}${
              share !== undefined ? ` — ${pct(share)} das suas despesas` : ""
            }.`,
      blocks: [statementBlock(category)],
      calls: [PLAID_TX, PLUGGY_TX],
    };
  }

  if (has(q, ["extrato", "transac", "lancamento", "categoria", "movimenta", "compras"])) {
    return {
      text: `Aqui estão as ${TRANSACTIONS.length} transações mais recentes, agrupadas por categoria.`,
      blocks: [statementBlock(), categoryBars()],
      calls: [PLAID_TX, PLUGGY_TX],
    };
  }

  if (has(q, ["resumo", "mensal", "mes", "gast", "despesa", "economi", "sobr"])) {
    const top = s.byCategory[0];
    return {
      text: `Em ${MONTH_LABEL} você recebeu ${formatBRL(s.income)} e gastou ${formatBRL(s.spent)}.${
        top ? ` A maior categoria de despesa foi ${top.category}.` : ""
      }`,
      blocks: [summaryBlock(), categoryBars()],
      calls: [PLAID_TX, PLUGGY_TX],
    };
  }

  if (has(q, ["saldo", "conta", "quanto tenho", "poupanca", "corrente", "cartao", "patrimonio", "dinheiro"])) {
    return {
      text: `Você tem ${formatBRL(getNetWorth())} de patrimônio líquido, somando as contas e descontando a fatura do cartão.`,
      blocks: [balancesBlock()],
      calls: [PLUGGY_ACCOUNTS, PLAID_BALANCE],
    };
  }

  return {
    text: "Não encontrei isso nos dados conectados. Posso responder sobre saldos, extrato por categoria, resumo mensal de gastos e alertas — experimente uma das perguntas rápidas abaixo.",
    blocks: [],
    calls: [],
  };
}

export const QUICK_QUESTIONS = [
  "Qual é o meu saldo?",
  "Mostre o extrato por categoria",
  "Resumo mensal de gastos",
  "Tenho algum alerta?",
  "Quanto gastei com alimentação?",
  "Quando vence a fatura?",
];
