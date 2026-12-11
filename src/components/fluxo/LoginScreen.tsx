import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Props {
  onSignIn: (email: string, password: string) => void;
  onSignUp: (email: string, password: string, name?: string) => void;
  checking?: boolean;
}

export function LoginScreen({ onSignIn, onSignUp, checking }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = (mode: "entrar" | "cadastro") => async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "entrar") onSignIn(email, password);
      else onSignUp(email, password, name || undefined);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-graphite p-12 text-graphite-foreground lg:flex">
        <Logo light />
        <div>
          <h1 className="text-4xl font-bold leading-tight">Seu dinheiro organizado <span className="text-primary">sem planilha</span>.</h1>
          <p className="mt-4 max-w-md text-graphite-foreground/70">Digite como você fala ou cole o extrato do Pix. A IA separa, categoriza e mostra onde economizar — no CPF e no CNPJ.</p>
        </div>
        <p className="text-sm text-graphite-foreground/50">© FluxoIA</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <Tabs defaultValue="entrar">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="entrar">Entrar</TabsTrigger>
              <TabsTrigger value="cadastro">Criar conta</TabsTrigger>
            </TabsList>
            {(["entrar", "cadastro"] as const).map((tab) => (
              <TabsContent key={tab} value={tab}>
                <form onSubmit={submit(tab)} className="mt-6 space-y-4">
                  {tab === "cadastro" && (
                    <div className="space-y-2"><Label htmlFor="name">Nome</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
                  )}
                  <div className="space-y-2"><Label htmlFor={`email-${tab}`}>E-mail</Label><Input id={`email-${tab}`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                  <div className="space-y-2"><Label htmlFor={`pw-${tab}`}>Senha</Label><Input id={`pw-${tab}`} type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                  {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
                  <Button type="submit" className="w-full" disabled={busy || checking}>{checking ? "A carregar…" : busy ? "Aguarde…" : tab === "entrar" ? "Entrar" : "Criar minha conta"}</Button>
                </form>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </div>
  );
}

export function Logo({ light }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><Sparkles className="size-4" /></span>
      <span className={`text-lg font-bold ${light ? "" : "text-foreground"}`}>Fluxo<span className="text-primary">IA</span></span>
    </div>
  );
}
