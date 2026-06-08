import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CfsLogo } from "@/components/ribadolt/Logo";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Acesso administrador — Riba d'Olt" }] }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/admin" });
    });
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/admin` },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Conta criada. Verifique o email para confirmar.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) return toast.error(error.message);
      navigate({ to: "/admin" });
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/admin",
    });
    if (result.error) {
      setBusy(false);
      toast.error(result.error.message ?? "Falha no Google");
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/admin" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-6 md:px-10">
        <Link to="/"><CfsLogo /></Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md border border-border bg-card p-8 md:p-10">
          <span className="text-xs uppercase tracking-[0.3em] text-primary">Área restrita</span>
          <h1 className="mt-3 font-serif text-3xl text-foreground">
            {mode === "login" ? "Iniciar sessão" : "Criar conta"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Acesso reservado a administradores CFS.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email}
                onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Palavra-passe</Label>
              <Input id="password" type="password" required minLength={6} value={password}
                onChange={(e) => setPassword(e.target.value)} />
            </div>
            <Button type="submit" disabled={busy}
              className="h-11 rounded-none text-xs uppercase tracking-[0.22em]">
              {busy ? "A processar..." : mode === "login" ? "Entrar" : "Criar conta"}
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> ou <span className="h-px flex-1 bg-border" />
          </div>

          <Button type="button" variant="outline" disabled={busy} onClick={handleGoogle}
            className="w-full h-11 rounded-none text-xs uppercase tracking-[0.22em]">
            Continuar com Google
          </Button>

          <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")}
            className="mt-6 w-full text-xs text-muted-foreground hover:text-primary">
            {mode === "login"
              ? "Não tem conta? Criar conta de administrador"
              : "Já tem conta? Iniciar sessão"}
          </button>
        </div>
      </main>
    </div>
  );
}
