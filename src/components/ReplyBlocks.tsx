import { AlertTriangle, BellRing, Info } from "lucide-react";
import type { AlertLevel, Block, Cell } from "@/lib/finance-agent";
import { cn } from "@/lib/utils";

const toneClass = (c: Cell) =>
  cn(
    c.numeric && "text-right font-mono text-xs tabular-nums whitespace-nowrap sm:text-sm",
    c.tone === "positive" && "text-positive",
    c.tone === "negative" && "text-destructive",
    c.tone === "muted" && "text-muted-foreground",
  );

const ALERT_STYLE: Record<AlertLevel, { label: string; className: string; Icon: typeof Info }> = {
  alto: { label: "Urgente", className: "border-destructive/40 bg-destructive/10 text-destructive", Icon: BellRing },
  medio: { label: "Atenção", className: "border-warning/40 bg-warning/10 text-warning", Icon: AlertTriangle },
  info: { label: "Informativo", className: "border-border bg-muted text-muted-foreground", Icon: Info },
};

export function ReplyBlock({ block }: { block: Block }) {
  if (block.kind === "table") {
    const hide = (i: number) => (block.hideOnMobile?.includes(i) ? "hidden sm:table-cell" : "");
    return (
      <figure className="overflow-hidden rounded-xl border border-border bg-background/60">
        <figcaption className="border-b border-border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {block.title}
        </figcaption>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] sm:text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                {block.columns.map((col, i) => (
                  <th
                    key={col}
                    scope="col"
                    className={cn("px-2 py-2 font-medium sm:px-4", i === block.columns.length - 1 && "text-right", hide(i))}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r} className="border-t border-border">
                  {row.map((cell, c) => (
                    <td key={c} className={cn("px-2 py-2.5 sm:px-4", toneClass(cell), hide(c))}>
                      {cell.text}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {block.footer && (
              <tfoot>
                <tr className="border-t border-border bg-muted/60 font-semibold">
                  <td
                    colSpan={block.columns.length - 1 - (block.hideOnMobile?.length ?? 0)}
                    className="px-2 py-2.5 sm:px-4"
                  >
                    {block.footer[0].text}
                  </td>
                  {block.hideOnMobile?.map((i) => <td key={i} className="hidden sm:table-cell" />)}
                  <td className={cn("px-2 py-2.5 sm:px-4", toneClass(block.footer[1]))}>
                    {block.footer[1].text}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </figure>
    );
  }

  if (block.kind === "bars") {
    return (
      <figure className="rounded-xl border border-border bg-background/60 p-4">
        <figcaption className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {block.title}
        </figcaption>
        <ul className="space-y-3">
          {block.items.map((item) => (
            <li key={item.label}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span>{item.label}</span>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">{item.value}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${item.pct}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </figure>
    );
  }

  return (
    <ul className="space-y-2">
      {block.items.map((item) => {
        const style = ALERT_STYLE[item.level];
        return (
          <li key={item.title} className={cn("flex gap-3 rounded-xl border p-3.5", style.className)}>
            <style.Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider">{style.label}</p>
              <p className="mt-0.5 font-medium text-foreground">{item.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{item.detail}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
