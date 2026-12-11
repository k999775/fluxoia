/**
 * Local heuristic "AI". Same signatures a real AI call will use later:
 * swap the bodies for server functions calling the AI Gateway.
 */
import type { Category, Diagnosis, DraftTransaction, Profile, Transaction, TxType } from "./types";

const KEYWORDS: Array<[Category, RegExp]> = [
  ["Alimentação", /almo[cç]o|janta|lanche|ifood|restaurante|mercado|padaria|caf[eé]|pizza|supermercado|comida/i],
  ["Transporte", /uber|99|gasolina|combust|[oô]nibus|metr[oô]|estacionamento|ped[aá]gio|t[aá]xi/i],
  ["Moradia/Contas", /aluguel|luz|energia|[aá]gua|internet|condom[ií]nio|g[aá]s|telefone|celular|conta/i],
  ["Lazer", /cinema|netflix|spotify|show|bar|viagem|jogo|streaming|festa/i],
  ["Operacional/Empresa", /fornecedor|das|mei|imposto|nota fiscal|nf|contador|software|hospedagem|anúncio|anuncio|ads|estoque|material/i],
];
const INCOME = /recebi|receb|entrada|cliente|venda|vendi|sal[aá]rio|pix recebido|cr[eé]dito|transfer[eê]ncia recebida|faturei/i;
const EXPENSE = /paguei|pago|gastei|compra|comprei|pix enviado|d[eé]bito|sa[ií]da|transfer[eê]ncia enviada/i;
const PJ_HINT = /cliente|fornecedor|das|mei|cnpj|nota fiscal|nf|imposto|contador|estoque|venda|software|hospedagem|ads|an[uú]ncio/i;

export function categorize(text: string, type: TxType): Category {
  if (type === "entrada") return "Receitas";
  for (const [cat, re] of KEYWORDS) if (re.test(text)) return cat;
  return "Outros";
}

export function guessProfile(text: string, fallback: Profile): Profile {
  return PJ_HINT.test(text) ? "pj" : fallback;
}

function parseAmount(raw: string): number {
  // "1.234,56" | "1234.56" | "850"
  let s = raw.replace(/[^\d.,]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

const AMOUNT_RE = /(?:r\$\s*)?(-?\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|-?\d+(?:[.,]\d{1,2})?)/i;

function cleanDescription(text: string): string {
  return (
    text
      .replace(AMOUNT_RE, "")
      .replace(/r\$/gi, "")
      .replace(/\b(recebi|paguei|gastei|de|com|no|na|em|reais)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim() || "Lançamento"
  );
}

/** "recebi 850 cliente, paguei 120 internet, 38 almoço" -> transactions */
export function parseQuickText(input: string, today: string, defaultProfile: Profile): DraftTransaction[] {
  const parts = input.split(/[,;\n]+|\se\s/).map((p) => p.trim()).filter(Boolean);
  const out: DraftTransaction[] = [];
  let lastType: TxType = "saida";
  for (const part of parts) {
    const m = part.match(AMOUNT_RE);
    if (!m || !m[1]) continue;
    const amount = Math.abs(parseAmount(m[1]));
    if (amount <= 0) continue;
    let type: TxType = lastType;
    if (INCOME.test(part)) type = "entrada";
    else if (EXPENSE.test(part)) type = "saida";
    else type = "saida";
    lastType = type;
    const description = cleanDescription(part);
    out.push({
      date: today,
      description: description.charAt(0).toUpperCase() + description.slice(1),
      amount,
      type,
      category: categorize(part, type),
      profile: guessProfile(part, defaultProfile),
    });
  }
  return out;
}

const DATE_RE = /(\d{2})\/(\d{2})(?:\/(\d{2,4}))?/;

/** Lines pasted from Pix history / bank statement. */
export function parseStatement(input: string, today: string, defaultProfile: Profile): DraftTransaction[] {
  const year = today.slice(0, 4);
  const out: DraftTransaction[] = [];
  for (const rawLine of input.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    const withoutDate = line.replace(DATE_RE, " ");
    const amounts = [...withoutDate.matchAll(new RegExp(AMOUNT_RE.source, "gi"))];
    const am = amounts.find((a) => a[1] && /[.,]\d{2}$|r\$/i.test(a[0])) ?? amounts[amounts.length - 1];
    if (!am || !am[1]) continue;
    const value = parseAmount(am[1]);
    if (value === 0) continue;
    const d = line.match(DATE_RE);
    let date = today;
    if (d && d[1] && d[2]) {
      const y = d[3] ? (d[3].length === 2 ? `20${d[3]}` : d[3]) : year;
      date = `${y}-${d[2]}-${d[1]}`;
    }
    let type: TxType;
    if (am[1].startsWith("-") || /-\s*r\$/i.test(line)) type = "saida";
    else if (INCOME.test(line)) type = "entrada";
    else if (EXPENSE.test(line)) type = "saida";
    else type = "saida";
    const description =
      withoutDate.replace(am[0], "").replace(/r\$|[-+]/gi, " ").replace(/\s+/g, " ").trim() || "Movimentação";
    out.push({
      date,
      description,
      amount: Math.abs(value),
      type,
      category: categorize(line, type),
      profile: guessProfile(line, defaultProfile),
    });
  }
  return out;
}

export interface Summary {
  income: number;
  expense: number;
  balance: number;
  byCategory: Record<string, number>;
  topCategory: { name: string; value: number } | null;
}

export function summarize(txs: Pick<Transaction, "amount" | "type" | "category">[]): Summary {
  let income = 0;
  let expense = 0;
  const byCategory: Record<string, number> = {};
  for (const t of txs) {
    if (t.type === "entrada") income += t.amount;
    else {
      expense += t.amount;
      byCategory[t.category] = (byCategory[t.category] ?? 0) + t.amount;
    }
  }
  let topCategory: Summary["topCategory"] = null;
  for (const [name, value] of Object.entries(byCategory)) {
    if (!topCategory || value > topCategory.value) topCategory = { name, value };
  }
  return { income, expense, balance: income - expense, byCategory, topCategory };
}

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function diagnose(txs: Transaction[]): Diagnosis {
  const s = summarize(txs);
  const alerts: string[] = [];
  const tips: string[] = [];
  if (txs.length === 0) {
    return { headline: "Ainda não há lançamentos neste período.", alerts: [], tips: ["Use “Lançar com IA” para registrar seus primeiros gastos."] };
  }
  const headline =
    s.balance >= 0
      ? `Você fechou o período com saldo positivo de ${brl(s.balance)}.`
      : `Atenção: você gastou ${brl(-s.balance)} a mais do que entrou.`;
  if (s.income > 0 && s.expense / s.income > 0.9) alerts.push(`Seus gastos consomem ${Math.round((s.expense / s.income) * 100)}% das entradas.`);
  if (s.topCategory && s.expense > 0) {
    const pct = Math.round((s.topCategory.value / s.expense) * 100);
    if (pct >= 30) alerts.push(`${s.topCategory.name} é seu maior ralo: ${pct}% dos gastos (${brl(s.topCategory.value)}).`);
  }
  const food = s.byCategory["Alimentação"] ?? 0;
  const smallFood = txs.filter((t) => t.type === "saida" && t.category === "Alimentação" && t.amount < 60).length;
  if (smallFood >= 4) alerts.push(`${smallFood} gastos pequenos com alimentação somam ${brl(food)} — o efeito “cafezinho”.`);
  const leisure = s.byCategory["Lazer"] ?? 0;
  if (s.income > 0 && leisure / s.income > 0.15) alerts.push(`Lazer passou de 15% das suas entradas.`);
  const pjInPf = txs.filter((t) => t.profile === "pf" && t.category === "Operacional/Empresa").length;
  if (pjInPf > 0) alerts.push(`${pjInPf} gasto(s) com cara de empresa estão no perfil pessoal. Separe CPF e CNPJ.`);

  if (food > 0) tips.push(`Planejar marmitas 3x por semana pode cortar até ${brl(food * 0.3)} em alimentação.`);
  if ((s.byCategory["Moradia/Contas"] ?? 0) > 0) tips.push("Revise planos de internet e celular: renegociar costuma render 10–20% de desconto.");
  if (s.balance > 0) tips.push(`Reserve ${brl(s.balance * 0.5)} (metade do saldo) para sua reserva de emergência.`);
  tips.push("Defina um teto mensal para a categoria campeã de gastos e acompanhe aqui toda semana.");
  return { headline, alerts, tips };
}
