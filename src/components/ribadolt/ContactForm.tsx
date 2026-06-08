import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const leadSchema = z.object({
  nome: z.string().trim().min(1, "Nome obrigatório").max(200, "Nome demasiado longo"),
  email: z
    .string()
    .trim()
    .min(3)
    .max(255, "Email demasiado longo")
    .email("Email inválido"),
  telefone: z
    .string()
    .trim()
    .min(3, "Telefone obrigatório")
    .max(40, "Telefone demasiado longo")
    .regex(/^[+0-9 ()\-]+$/, "Telefone inválido"),
  mensagem: z
    .string()
    .trim()
    .min(1, "Mensagem obrigatória")
    .max(2000, "Mensagem demasiado longa"),
});

export function ContactForm() {
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const parsed = leadSchema.safeParse({
      nome: String(fd.get("nome") ?? ""),
      email: String(fd.get("email") ?? ""),
      telefone: String(fd.get("telefone") ?? ""),
      mensagem: String(fd.get("mensagem") ?? ""),
    });
    if (!parsed.success) {
      setSubmitting(false);
      toast.error("Verifique os dados", {
        description: parsed.error.issues[0]?.message ?? "Dados inválidos",
      });
      return;
    }

    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Erro ao enviar");
      }

      (e.target as HTMLFormElement).reset();
      toast.success("Pedido enviado", {
        description: "Um consultor da CFS irá contactá-lo em breve.",
      });
    } catch (err) {
      toast.error("Não foi possível enviar", {
        description: err instanceof Error ? err.message : "Verifique os dados e tente novamente.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="nome">Nome *</Label>
        <Input id="nome" name="nome" required />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="email">Email *</Label>
          <Input id="email" name="email" type="email" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="telefone">Telefone *</Label>
          <Input id="telefone" name="telefone" type="tel" required />
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="mensagem">Mensagem *</Label>
        <Textarea id="mensagem" name="mensagem" rows={4} required />
      </div>
      <Button
        type="submit"
        size="lg"
        variant="outline"
        disabled={submitting}
        className="mt-2 h-12 rounded-none border-primary text-sm uppercase tracking-[0.2em] text-primary hover:bg-primary hover:text-primary-foreground"
      >
        {submitting ? "A enviar..." : "Enviar pedido"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Os seus dados são tratados confidencialmente pela CFS e usados apenas para o contactar
        sobre o investimento Riba d'Olt.
      </p>
    </form>
  );
}
