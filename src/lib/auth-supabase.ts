import { supabase } from "@/integrations/supabase/client";

export interface AppUser {
  id: string;
  name: string;
  email: string;
}

function nameFromEmail(email: string): string {
  return email.split("@")[0] || "Você";
}

export async function getSessionUser(): Promise<AppUser | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  const user = data.session?.user;
  if (!user) return null;
  return {
    id: user.id,
    email: user.email ?? "",
    name: (user.user_metadata?.["name"] as string | undefined) || nameFromEmail(user.email ?? ""),
  };
}

export async function signIn(email: string, password: string): Promise<AppUser> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  const user = data.user;
  if (!user) throw new Error("Usuário não encontrado.");
  return {
    id: user.id,
    email: user.email ?? email,
    name: (user.user_metadata?.["name"] as string | undefined) || nameFromEmail(user.email ?? email),
  };
}

export async function signUp(email: string, password: string, name?: string): Promise<AppUser> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    ...(name ? { options: { data: { name } } } : {}),
  });
  if (error) {
    if (error.message.toLowerCase().includes("already registered")) {
      throw new Error("Este e-mail já está cadastrado. Tente entrar.");
    }
    throw new Error(error.message);
  }
  if (!data.session) {
    throw new Error("Conta criada, mas não foi possível entrar automaticamente. Faça login.");
  }
  const user = data.user;
  if (!user) throw new Error("Não foi possível criar a conta.");
  return {
    id: user.id,
    email: user.email ?? email,
    name: name || nameFromEmail(user.email ?? email),
  };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}
