/*
# Create transacoes table (multi-user, owner-scoped)

1. New Tables
- `transacoes`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, not null, defaults to the authenticated user, references auth.users)
  - `descricao` (text, not null) — transaction description
  - `valor` (numeric, not null, positive) — amount
  - `tipo` (text, not null) — "entrada" (income) or "saida" (expense)
  - `categoria` (text, not null) — category name
  - `perfil` (text, not null) — "pf" (personal) or "pj" (business)
  - `data` (date, not null) — transaction date
  - `criado_em` (timestamp, default now())
2. Security
- Enable RLS on `transacoes`.
- Grant CRUD to `authenticated` only (the app requires sign-in).
- Owner-scoped policies: each authenticated user can only see and change their own rows.
- Separate policies for SELECT, INSERT, UPDATE, DELETE (no FOR ALL).
*/

CREATE TABLE IF NOT EXISTS public.transacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  descricao text NOT NULL,
  valor numeric(12,2) NOT NULL CHECK (valor > 0),
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida')),
  categoria text NOT NULL,
  perfil text NOT NULL CHECK (perfil IN ('pf','pj')),
  data date NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transacoes_user_data ON public.transacoes (user_id, data DESC);

ALTER TABLE public.transacoes ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.transacoes TO authenticated;

DROP POLICY IF EXISTS "select_own_transacoes" ON public.transacoes;
CREATE POLICY "select_own_transacoes" ON public.transacoes FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_transacoes" ON public.transacoes;
CREATE POLICY "insert_own_transacoes" ON public.transacoes FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_transacoes" ON public.transacoes;
CREATE POLICY "update_own_transacoes" ON public.transacoes FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_transacoes" ON public.transacoes;
CREATE POLICY "delete_own_transacoes" ON public.transacoes FOR DELETE
TO authenticated USING (auth.uid() = user_id);
