/** Supabase-backed persistence for transactions (table: transacoes). */
import { supabase } from "@/integrations/supabase/client";
import type { Category, DraftTransaction, Profile, Transaction, TxType } from "./types";

interface Row {
  id: string;
  user_id: string;
  descricao: string;
  valor: number;
  tipo: string;
  categoria: string;
  perfil: string;
  data: string;
}

function toTransaction(row: Row): Transaction {
  return {
    id: row.id,
    date: row.data,
    description: row.descricao,
    amount: Number(row.valor),
    type: row.tipo as TxType,
    category: row.categoria as Category,
    profile: row.perfil as Profile,
  };
}

export async function fetchTransactions(): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from("transacoes")
    .select("id, user_id, descricao, valor, tipo, categoria, perfil, data")
    .order("data", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as Row[]).map(toTransaction);
}

export async function insertTransactions(drafts: DraftTransaction[]): Promise<Transaction[]> {
  if (drafts.length === 0) return [];
  const payload = drafts.map((d) => ({
    descricao: d.description,
    valor: d.amount,
    tipo: d.type,
    categoria: d.category,
    perfil: d.profile,
    data: d.date,
  }));
  const { data, error } = await supabase.from("transacoes").insert(payload).select();
  if (error) throw new Error(error.message);
  return (data as Row[]).map(toTransaction);
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from("transacoes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
