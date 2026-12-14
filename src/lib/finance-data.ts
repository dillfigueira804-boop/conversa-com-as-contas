// Dados bancários fictícios pré-carregados (simulação de Open Finance via MCP).
export type AccountKind = "corrente" | "poupanca" | "cartao";
export type McpServer = "Pluggy Open Finance" | "Plaid Sandbox";

export type Account = {
  id: string;
  kind: AccountKind;
  name: string;
  institution: string;
  /** Saldo disponível; para o cartão, o valor da fatura atual (dívida). */
  amount: number;
  source: McpServer;
  dueDate?: string;
};

export type Category = "Alimentação" | "Transporte" | "Assinaturas" | "Salário" | "Lazer";

export type Transaction = {
  id: string;
  date: string; // ISO yyyy-mm-dd
  description: string;
  category: Category;
  /** Negativo = gasto, positivo = entrada. */
  amount: number;
  accountId: string;
};

/** Data de referência da sincronização simulada. */
export const SYNC_DATE = "2026-12-14";
export const MONTH_LABEL = "dezembro de 2026";

export const ACCOUNTS: Account[] = [
  {
    id: "cc",
    kind: "corrente",
    name: "Conta Corrente",
    institution: "Banco Aurora",
    amount: 4850,
    source: "Pluggy Open Finance",
  },
  {
    id: "pp",
    kind: "poupanca",
    name: "Poupança",
    institution: "Banco Aurora",
    amount: 12300,
    source: "Pluggy Open Finance",
  },
  {
    id: "cr",
    kind: "cartao",
    name: "Cartão de Crédito",
    institution: "Lumen Visa",
    amount: 1420.5,
    source: "Plaid Sandbox",
    dueDate: "2026-12-20",
  },
];

export const TRANSACTIONS: Transaction[] = [
  { id: "t01", date: "2026-12-05", description: "Salário — TechNova Ltda.", category: "Salário", amount: 6500, accountId: "cc" },
  { id: "t02", date: "2026-12-06", description: "Supermercado Pão de Açúcar", category: "Alimentação", amount: -386.4, accountId: "cr" },
  { id: "t03", date: "2026-12-07", description: "Uber — corrida", category: "Transporte", amount: -42.9, accountId: "cr" },
  { id: "t04", date: "2026-12-08", description: "Netflix", category: "Assinaturas", amount: -55.9, accountId: "cr" },
  { id: "t05", date: "2026-12-09", description: "iFood", category: "Alimentação", amount: -78.5, accountId: "cr" },
  { id: "t06", date: "2026-12-10", description: "Posto Shell — combustível", category: "Transporte", amount: -250, accountId: "cc" },
  { id: "t07", date: "2026-12-10", description: "Spotify", category: "Assinaturas", amount: -21.9, accountId: "cr" },
  { id: "t08", date: "2026-12-11", description: "Cinemark", category: "Lazer", amount: -64, accountId: "cr" },
  { id: "t09", date: "2026-12-12", description: "Restaurante Outback", category: "Alimentação", amount: -214.8, accountId: "cr" },
  { id: "t10", date: "2026-12-13", description: "Ingresso de show — Sympla", category: "Lazer", amount: -480, accountId: "cr" },
];

export const CATEGORIES: Category[] = ["Alimentação", "Transporte", "Assinaturas", "Salário", "Lazer"];
