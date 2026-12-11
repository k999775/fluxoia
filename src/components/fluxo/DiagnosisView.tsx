import { AlertTriangle, Lightbulb } from "lucide-react";
import type { Diagnosis } from "@/lib/finance/types";

export function DiagnosisView({ d }: { d: Diagnosis }) {
  return (
    <div className="space-y-4 text-sm">
      <p className="font-medium">{d.headline}</p>
      {d.alerts.length > 0 && (
        <ul className="space-y-2">{d.alerts.map((a) => <li key={a} className="flex gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />{a}</li>)}</ul>
      )}
      <ul className="space-y-2">{d.tips.map((t) => <li key={t} className="flex gap-2"><Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />{t}</li>)}</ul>
    </div>
  );
}
