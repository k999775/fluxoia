export type TxType = "entrada" | "saida";
export type Profile = "pf" | "pj";
export type ProfileFilter = Profile | "geral";
export type Category =
  | "Alimentação"
  | "Transporte"
  | "Moradia/Contas"
  | "Lazer"
  | "Operacional/Empresa"
  | "Receitas"
  | "Outros";

export const EXPENSE_CATEGORIES: Category[] = [
  "Alimentação",
  "Transporte",
  "Moradia/Contas",
  "Lazer",
  "Operacional/Empresa",
  "Outros",
];
export const ALL_CATEGORIES: Category[] = [...EXPENSE_CATEGORIES, "Receitas"];

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // always positive
  type: TxType;
  category: Category;
  profile: Profile;
}

export type DraftTransaction = Omit<Transaction, "id">;

export interface Diagnosis {
  headline: string;
  alerts: string[];
  tips: string[];
}
