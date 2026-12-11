import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { LoginScreen } from "@/components/fluxo/LoginScreen";
import { Dashboard } from "@/components/fluxo/Dashboard";
import { getSessionUser, signIn, signOut, signUp, type AppUser } from "@/lib/auth-supabase";
import { deleteTransaction, fetchTransactions, insertTransactions } from "@/lib/finance/store";
import type { DraftTransaction, Transaction } from "@/lib/finance/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FluxoIA — Organizador financeiro inteligente" },
      { name: "description", content: "Controle entradas, gastos e extratos do CPF e do CNPJ com IA, sem planilhas." },
      { property: "og:title", content: "FluxoIA — Organizador financeiro inteligente" },
      { property: "og:description", content: "Controle entradas, gastos e extratos do CPF e do CNPJ com IA, sem planilhas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [txsLoading, setTxsLoading] = useState(false);
  const [txsError, setTxsError] = useState<string | null>(null);

  // Render the login screen immediately; restore an existing session in the
  // background only if it resolves fast. The preview auth broker can stall its
  // first read indefinitely, so never wait on it before rendering.
  useEffect(() => {
    let active = true;
    getSessionUser()
      .then((u) => {
        if (active && u) setUser(u);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadTxs = useCallback(async () => {
    setTxsLoading(true);
    setTxsError(null);
    try {
      setTxs(await fetchTransactions());
    } catch (err) {
      setTxsError(err instanceof Error ? err.message : "Erro ao carregar transações.");
    } finally {
      setTxsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) loadTxs();
  }, [user, loadTxs]);

  const handleAdd = async (drafts: DraftTransaction[]) => {
    try {
      const created = await insertTransactions(drafts);
      setTxs((prev) => [...created, ...prev]);
      toast.success(`${drafts.length} lançamento(s) salvo(s)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar lançamento(s).");
    }
  };

  const handleDelete = async (id: string) => {
    const prev = txs;
    setTxs((cur) => cur.filter((t) => t.id !== id));
    try {
      await deleteTransaction(id);
    } catch (err) {
      setTxs(prev);
      toast.error(err instanceof Error ? err.message : "Erro ao excluir transação.");
    }
  };

  const handleSignIn = async (email: string, password: string) => {
    try {
      setUser(await signIn(email, password));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao entrar.");
    }
  };

  const handleSignUp = async (email: string, password: string, name?: string) => {
    try {
      setUser(await signUp(email, password, name));
      toast.success("Conta criada com sucesso!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Falha ao criar conta.");
    }
  };

  const handleSignOut = async () => {
    await signOut();
    setUser(null);
    setTxs([]);
  };

  if (!user) return <LoginScreen onSignIn={handleSignIn} onSignUp={handleSignUp} checking={checking} />;
  return (
    <Dashboard
      user={user}
      txs={txs}
      loading={txsLoading}
      error={txsError}
      onRetry={loadTxs}
      onAdd={handleAdd}
      onDelete={handleDelete}
      onSignOut={handleSignOut}
    />
  );
}
