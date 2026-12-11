import { useState } from "react";
import { Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { diagnose, parseQuickText, parseStatement } from "@/lib/finance/ai-parser";
import type { Diagnosis, DraftTransaction, Profile } from "@/lib/finance/types";
import { brl, fmtDate, todayISO } from "./format";
import { DiagnosisView } from "./DiagnosisView";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; defaultProfile: Profile; onSave: (d: DraftTransaction[]) => void }

export function AIImportDialog({ open, onOpenChange, defaultProfile, onSave }: Props) {
  const [tab, setTab] = useState("texto");
  const [text, setText] = useState("");
  const [statement, setStatement] = useState("");
  const [drafts, setDrafts] = useState<DraftTransaction[]>([]);
  const [diag, setDiag] = useState<Diagnosis | null>(null);

  const reset = () => { setDrafts([]); setDiag(null); };
  const analyze = () => {
    if (tab === "texto") { setDrafts(parseQuickText(text, todayISO(), defaultProfile)); setDiag(null); }
    else {
      const d = parseStatement(statement, todayISO(), defaultProfile);
      setDrafts(d);
      setDiag(diagnose(d.map((x, i) => ({ ...x, id: String(i) }))));
    }
  };
  const save = () => { onSave(drafts); setText(""); setStatement(""); reset(); onOpenChange(false); };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles className="size-5 text-primary" />Lançar com IA</DialogTitle>
          <DialogDescription>Escreva do seu jeito ou cole o extrato. Revise antes de salvar.</DialogDescription>
        </DialogHeader>
        <Tabs value={tab} onValueChange={(v) => { setTab(v); reset(); }}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="texto">Lançamento rápido</TabsTrigger>
            <TabsTrigger value="extrato">Colar extrato</TabsTrigger>
          </TabsList>
          <TabsContent value="texto" className="space-y-3">
            <Textarea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="recebi 850 cliente, paguei 120 internet, 38 almoço" aria-label="Frases dos lançamentos" />
          </TabsContent>
          <TabsContent value="extrato" className="space-y-3">
            <Textarea rows={7} value={statement} onChange={(e) => setStatement(e.target.value)} className="font-mono text-xs" aria-label="Linhas do extrato"
              placeholder={"05/12 Pix recebido Maria Souza R$ 1.250,00\n06/12 Pix enviado Uber -R$ 23,40\n07/12 Débito Supermercado Dia -R$ 187,90\n08/12 DAS MEI -R$ 75,90"} />
          </TabsContent>
        </Tabs>
        <Button onClick={analyze} disabled={tab === "texto" ? !text.trim() : !statement.trim()}><Sparkles className="size-4" />Analisar com IA</Button>

        {drafts.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">{drafts.length} transação(ões) identificada(s)</p>
            <ul className="divide-y rounded-lg border">
              {drafts.map((d, i) => (
                <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{d.description}</p>
                    <div className="mt-1 flex flex-wrap gap-1 text-xs text-muted-foreground">
                      <span>{fmtDate(d.date)}</span>
                      <Badge variant="secondary">{d.category}</Badge>
                      <Badge variant="outline">{d.profile === "pj" ? "PJ" : "Pessoal"}</Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${d.type === "entrada" ? "text-income" : "text-expense"}`}>{d.type === "entrada" ? "+" : "−"}{brl(d.amount)}</span>
                    <Button size="icon" variant="ghost" aria-label="Remover" onClick={() => setDrafts(drafts.filter((_, j) => j !== i))}><Trash2 className="size-4" /></Button>
                  </div>
                </li>
              ))}
            </ul>
            {diag && <div className="rounded-lg bg-accent p-4"><p className="mb-2 text-sm font-semibold">Diagnóstico Inteligente do Mês</p><DiagnosisView d={diag} /></div>}
            <Button className="w-full" onClick={save}>Salvar {drafts.length} lançamento(s)</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
