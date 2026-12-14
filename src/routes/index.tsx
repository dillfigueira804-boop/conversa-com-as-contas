import { createFileRoute } from "@tanstack/react-router";
import { ArrowUp, CreditCard, Landmark, PiggyBank, Plug, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { ReplyBlock } from "@/components/ReplyBlocks";
import { QUICK_QUESTIONS, answer, formatBRL, formatDate, type AgentReply } from "@/lib/finance-agent";
import { ACCOUNTS, SYNC_DATE, TRANSACTIONS, type AccountKind } from "@/lib/finance-data";
import { cn } from "@/lib/utils";

const TITLE = "Agente Financeiro Open Finance (MCP)";
const DESCRIPTION =
  "Converse com um agente financeiro que consulta saldos, extrato, resumo mensal e alertas via MCP (Plaid Sandbox e Pluggy Open Finance) em dados de demonstração.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "agent"; text: string; reply?: AgentReply };

const WELCOME: Message = {
  id: 0,
  role: "agent",
  text: `Olá! Sou o seu agente financeiro. Conectei via MCP ao Plaid Sandbox e ao Pluggy Open Finance e carreguei ${ACCOUNTS.length} contas e ${TRANSACTIONS.length} transações recentes. O que você quer saber?`,
};

const ACCOUNT_ICON: Record<AccountKind, typeof Landmark> = {
  corrente: Landmark,
  poupanca: PiggyBank,
  cartao: CreditCard,
};

function Logo() {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
      <svg viewBox="0 0 64 64" className="size-6" aria-hidden>
        <path
          d="M14 44l11-13 9 7 14-18"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="20" r="5" fill="currentColor" />
      </svg>
    </span>
  );
}

function AccountCards({ className }: { className?: string }) {
  return (
    <ul className={className}>
      {ACCOUNTS.map((a) => {
        const Icon = ACCOUNT_ICON[a.kind];
        return (
          <li key={a.id} className="min-w-52 shrink-0 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{a.name}</span>
            </div>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{formatBRL(a.amount)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {a.kind === "cartao" && a.dueDate
                ? `Fatura atual · vence ${formatDate(a.dueDate)}`
                : `${a.institution} · saldo disponível`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Index() {
  const [messages, setMessages] = useState<Message[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, pending]);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  function ask(question: string) {
    const text = question.trim();
    if (!text || pending) return;
    setMessages((m) => [...m, { id: nextId.current++, role: "user", text }]);
    setInput("");
    setPending(true);
    // Atraso curto para simular a ida e volta da consulta MCP.
    timer.current = setTimeout(() => {
      const reply = answer(text);
      setMessages((m) => [...m, { id: nextId.current++, role: "agent", text: reply.text, reply }]);
      setPending(false);
    }, 650);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    ask(input);
  }

  return (
    <div className="flex h-dvh flex-col bg-background lg:flex-row" style={{ backgroundImage: "var(--gradient-glow)" }}>
      {/* Painel lateral */}
      <aside className="hidden w-80 shrink-0 flex-col gap-6 overflow-y-auto border-r border-border bg-sidebar p-5 lg:flex">
        <div className="flex items-center gap-3">
          <Logo />
          <p className="text-sm font-semibold leading-tight">
            Agente Financeiro
            <span className="block font-normal text-muted-foreground">Open Finance (MCP)</span>
          </p>
        </div>

        <section aria-labelledby="mcp-title">
          <h2 id="mcp-title" className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Conexões MCP
          </h2>
          <ul className="space-y-2 text-sm">
            {["Plaid Sandbox", "Pluggy Open Finance"].map((server) => (
              <li key={server} className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
                <span className="flex min-w-0 items-center gap-2">
                  <Plug className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="truncate">{server}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-positive">
                  <span className="size-1.5 rounded-full bg-positive" aria-hidden />
                  Conectado
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">
            Ambiente simulado · dados fictícios sincronizados em {formatDate(SYNC_DATE)}
          </p>
        </section>

        <section aria-labelledby="contas-title">
          <h2 id="contas-title" className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Contas
          </h2>
          <AccountCards className="space-y-2" />
        </section>
      </aside>

      {/* Chat */}
      <main className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="border-b border-border px-4 py-3 sm:px-6">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
            <span className="lg:hidden">
              <Logo />
            </span>
            <span className="hidden size-9 place-items-center rounded-xl bg-secondary lg:grid">
              <Sparkles className="size-4 text-primary" aria-hidden />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold">{TITLE}</h1>
              <p className="truncate text-xs text-muted-foreground">
                Simulação · Plaid Sandbox e Pluggy Open Finance · dados fictícios
              </p>
            </div>
          </div>
          <AccountCards className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:hidden" />
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto" role="log" aria-live="polite" aria-label="Conversa">
          <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6 sm:px-6">
            {messages.map((m) =>
              m.role === "user" ? (
                <div
                  key={m.id}
                  className="max-w-[85%] self-end rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground"
                >
                  {m.text}
                </div>
              ) : (
                <article key={m.id} className="flex w-full min-w-0 flex-col gap-3" data-testid="agent-message">
                  {m.reply && m.reply.calls.length > 0 && (
                    <ul className="flex flex-wrap gap-1.5">
                      {m.reply.calls.map((c) => (
                        <li
                          key={c.server + c.tool}
                          className="flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 font-mono text-[11px] text-muted-foreground"
                        >
                          <Plug className="size-3 text-primary" aria-hidden />
                          {c.server} · {c.tool}
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="max-w-[60ch] leading-relaxed">{m.text}</p>
                  {m.reply?.blocks.map((b, i) => <ReplyBlock key={i} block={b} />)}
                </article>
              ),
            )}
            {pending && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden />
                Consultando dados via MCP…
              </p>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <div className="border-t border-border bg-background/80 backdrop-blur-sm">
          <div className="mx-auto max-w-3xl px-4 py-3 sm:px-6">
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-3 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Perguntas rápidas">
              {QUICK_QUESTIONS.map((q) => (
                <li key={q} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => ask(q)}
                    disabled={pending}
                    className="rounded-full border border-border bg-card px-3.5 py-1.5 text-sm transition-colors hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
                  >
                    {q}
                  </button>
                </li>
              ))}
            </ul>
            <form
              onSubmit={onSubmit}
              className="flex items-center gap-2 rounded-2xl border border-input bg-card p-1.5 pl-4 focus-within:border-ring"
            >
              <label htmlFor="pergunta" className="sr-only">
                Sua pergunta
              </label>
              <input
                id="pergunta"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pergunte sobre saldos, gastos, fatura…"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-2 outline-hidden placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={pending || !input.trim()}
                aria-label="Enviar pergunta"
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition-opacity",
                  "disabled:opacity-40",
                )}
              >
                <ArrowUp className="size-5" aria-hidden />
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
