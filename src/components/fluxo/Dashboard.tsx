import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Brain, Droplets, LogOut, Search, Sparkles, Trash2, Wallet } from "lucide-react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { diagnose, summarize } from "@/lib/finance/ai-parser";
import { ALL_CATEGORIES, EXPENSE_CATEGORIES, type DraftTransaction, type ProfileFilter, type Transaction } from "@/lib/finance/types";
import type { AppUser } from "@/lib/auth-supabase";
import { AIImportDialog } from "./AIImportDialog";
import { DiagnosisView } from "./DiagnosisView";
import { Logo } from "./LoginScreen";
import { brl, fmtDate } from "./format";

interface Props {
  user: AppUser;
  txs: Transaction[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onAdd: (d: DraftTransaction[]) => void;
  onDelete: (id: string) => void;
  onSignOut: () => void;
}

export function Dashboard({ user, txs, loading, error, onRetry, onAdd, onDelete, onSignOut }: Props) {
  const [profile, setProfile] = useState<ProfileFilter>("geral");
  const [q, setQ] = useState("");
  const [type, setType] = useState("todos");
  const [cat, setCat] = useState("todas");
  const [aiOpen, setAiOpen] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);

  const month = new Date().toISOString().slice(0, 7);
  const scoped = useMemo(() => txs.filter((t) => profile === "geral" || t.profile === profile), [txs, profile]);
  const monthTxs = useMemo(() => scoped.filter((t) => t.date.startsWith(month)), [scoped, month]);
  const s = summarize(monthTxs);
  const chart = EXPENSE_CATEGORIES.map((c) => ({ name: c.replace("/Empresa", "").replace("/Contas", ""), full: c, value: s.byCategory[c] ?? 0 }));
  const list = scoped
    .filter((t) => (type === "todos" || t.type === type) && (cat === "todas" || t.category === cat) && t.description.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));

  const cards = [
    { label: "Total de Entradas", value: brl(s.income), icon: ArrowUpRight, tone: "text-income" },
    { label: "Total de Gastos", value: brl(s.expense), icon: ArrowDownRight, tone: "text-expense" },
    { label: "Saldo Real", value: brl(s.balance), icon: Wallet, tone: s.balance >= 0 ? "text-income" : "text-expense" },
    { label: "Maior Ralo de Gastos", value: s.topCategory ? s.topCategory.name : "—", sub: s.topCategory ? brl(s.topCategory.value) : "", icon: Droplets, tone: "text-warning" },
  ];

  return (
    <div className="min-h-screen bg-muted/40">
      <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Logo />
          <ToggleGroup type="single" value={profile} onValueChange={(v) => v && setProfile(v as ProfileFilter)} variant="outline" size="sm" className="order-3 w-full sm:order-none sm:mx-auto sm:w-auto" aria-label="Perfil">
            <ToggleGroupItem value="geral" className="flex-1">Visão Geral</ToggleGroupItem>
            <ToggleGroupItem value="pf" className="flex-1">Pessoal (CPF)</ToggleGroupItem>
            <ToggleGroupItem value="pj" className="flex-1">Empresa (PJ)</ToggleGroupItem>
          </ToggleGroup>
          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <span className="hidden text-sm text-muted-foreground md:inline">Olá, {user.name}</span>
            <a
  href="https://buy.stripe.com/test_9B66oHbHxdht2Fm4Dg9MY00"
  target="_blank"
  rel="noopener noreferrer"
  className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
>
  Plano Pro (R$ 15,99/mês)
</a>
            <Button variant="ghost" size="icon" onClick={onSignOut} aria-label="Sair"><LogOut className="size-4" /></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <div className="grid grid-cols-1 gap-3 sm:flex sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">Resumo do mês</h1>
            <p className="text-sm text-muted-foreground">{new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Button variant="outline" onClick={() => setDiagOpen(true)}><Brain className="size-4" />Diagnóstico da IA</Button>
            <Button onClick={() => setAiOpen(true)}><Sparkles className="size-4" />Lançar com IA</Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((c) => (
            <Card key={c.label} className="gap-2 py-4">
              <CardHeader className="flex flex-row items-center justify-between px-4"><CardTitle className="text-xs font-medium text-muted-foreground">{c.label}</CardTitle><c.icon className={`size-4 ${c.tone}`} /></CardHeader>
              <CardContent className="px-4"><p className={`truncate text-lg font-bold sm:text-2xl ${c.tone}`}>{c.value}</p>{c.sub && <p className="text-xs text-muted-foreground">{c.sub}</p>}</CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">Gastos por categoria</CardTitle></CardHeader>
            <CardContent className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} layout="vertical" margin={{ left: 8, right: 8 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v) => brl(Number(v))} cursor={{ fill: "var(--muted)" }} />
                  <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                    {chart.map((c) => <Cell key={c.full} fill={c.full === s.topCategory?.name ? "var(--warning)" : "var(--primary)"} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader><CardTitle className="text-base">Transações recentes</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                <div className="relative"><Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" /><Input className="pl-8" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar transações" /></div>
                <Select value={type} onValueChange={setType}><SelectTrigger aria-label="Tipo"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos</SelectItem><SelectItem value="entrada">Entradas</SelectItem><SelectItem value="saida">Saídas</SelectItem></SelectContent></Select>
                <Select value={cat} onValueChange={setCat}><SelectTrigger aria-label="Categoria"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todas">Todas categorias</SelectItem>{ALL_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
              </div>
              <ul className="max-h-96 divide-y overflow-y-auto">
                {loading && <li className="py-8 text-center text-sm text-muted-foreground">Carregando transações…</li>}
                {error && !loading && (
                  <li className="flex flex-col items-center gap-2 py-8 text-center">
                    <p className="text-sm text-destructive">Não foi possível carregar as transações.</p>
                    <p className="text-xs text-muted-foreground">{error}</p>
                    <Button variant="outline" size="sm" onClick={onRetry}>Tentar novamente</Button>
                  </li>
                )}
                {!loading && !error && list.length === 0 && <li className="py-8 text-center text-sm text-muted-foreground">Nenhuma transação encontrada.</li>}
                {list.map((t) => (
                  <li key={t.id} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{t.description}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><span>{fmtDate(t.date)}</span><Badge variant="secondary">{t.category}</Badge><Badge variant="outline">{t.profile === "pj" ? "PJ" : "CPF"}</Badge></div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className={`text-sm font-semibold ${t.type === "entrada" ? "text-income" : "text-expense"}`}>{t.type === "entrada" ? "+" : "−"}{brl(t.amount)}</span>
                      <Button size="icon" variant="ghost" aria-label={`Excluir ${t.description}`} onClick={() => onDelete(t.id)}><Trash2 className="size-4" /></Button>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>

      <AIImportDialog open={aiOpen} onOpenChange={setAiOpen} defaultProfile={profile === "pj" ? "pj" : "pf"} onSave={onAdd} />
      <Dialog open={diagOpen} onOpenChange={setDiagOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Brain className="size-5 text-primary" />Diagnóstico da IA</DialogTitle></DialogHeader>
          <DiagnosisView d={diagnose(monthTxs)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
