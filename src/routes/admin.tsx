import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/use-session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CfsLogo } from "@/components/ribadolt/Logo";
import { LogOut, Trash2, Mail, ArrowLeft, Upload, Plus } from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Administração — Riba d'Olt" }] }),
  component: AdminPage,
});

type Hero = { eyebrow: string; title: string; subtitle: string; ctaPrimary: string; ctaSecondary: string; image?: string };
type ProjectCard = { title: string; body: string; image?: string };
type ProjectData = { eyebrow: string; heading: string; cards: ProjectCard[] };
type Indicator = { value: string; label: string };
type IndicatorsData = { eyebrow: string; heading: string; body: string; items: Indicator[] };
type Contact = { eyebrow: string; title: string; body: string; email: string; phone: string };

type Lead = {
  id: string; nome: string; email: string; telefone: string;
  valor: string | null; mensagem: string | null; created_at: string; read_at: string | null;
};

function AdminPage() {
  const { session, isAdmin, loading } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !session) navigate({ to: "/login" });
  }, [loading, session, navigate]);

  if (loading) return <FullScreen>A verificar sessão...</FullScreen>;
  if (!session) return null;
  if (!isAdmin)
    return (
      <FullScreen>
        <p className="text-foreground">Esta conta não tem permissões de administrador.</p>
        <Button variant="outline" className="mt-4 rounded-none" onClick={() => supabase.auth.signOut()}>Sair</Button>
      </FullScreen>
    );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 md:px-10">
          <div className="flex items-center gap-6">
            <Link to="/"><CfsLogo /></Link>
            <span className="hidden text-xs uppercase tracking-[0.3em] text-muted-foreground md:inline">
              Painel de administração
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/" className="hidden items-center gap-2 text-xs uppercase tracking-[0.22em] text-muted-foreground hover:text-primary md:inline-flex">
              <ArrowLeft className="h-3.5 w-3.5" /> Ver site
            </Link>
            <Button variant="outline" size="sm" className="rounded-none"
              onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/login" }); }}>
              <LogOut className="h-4 w-4 mr-2" /> Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10 md:px-10">
        <Tabs defaultValue="content">
          <TabsList className="rounded-none">
            <TabsTrigger value="content" className="rounded-none">Conteúdo</TabsTrigger>
            <TabsTrigger value="leads" className="rounded-none">Pedidos</TabsTrigger>
          </TabsList>
          <TabsContent value="content" className="mt-8"><ContentEditor /></TabsContent>
          <TabsContent value="leads" className="mt-8"><LeadsTable /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function FullScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-muted-foreground text-sm">
      {children}
    </div>
  );
}

async function uploadImage(file: File, prefix: string): Promise<string | null> {
  const ext = file.name.split(".").pop() || "jpg";
  const path = `${prefix}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("site-images").upload(path, file, { upsert: true });
  if (error) { toast.error("Erro no upload", { description: error.message }); return null; }
  const { data } = supabase.storage.from("site-images").getPublicUrl(path);
  return data.publicUrl;
}

function ImageField({ label, value, prefix, onChange }: {
  label: string; value?: string; prefix: string; onChange: (url: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <div className="flex items-start gap-4">
        {value && <img src={value} alt="" className="h-24 w-32 object-cover border border-border" />}
        <div className="flex flex-col gap-2">
          <input ref={ref} type="file" accept="image/*" hidden
            onChange={async (e) => {
              const file = e.target.files?.[0]; if (!file) return;
              setBusy(true);
              const url = await uploadImage(file, prefix);
              setBusy(false);
              if (url) { onChange(url); toast.success("Imagem carregada"); }
            }} />
          <Button type="button" variant="outline" size="sm" className="rounded-none"
            disabled={busy} onClick={() => ref.current?.click()}>
            <Upload className="h-4 w-4 mr-2" />
            {busy ? "A carregar..." : value ? "Substituir" : "Carregar imagem"}
          </Button>
          {value && (
            <Button type="button" variant="ghost" size="sm" className="rounded-none text-xs"
              onClick={() => onChange("")}>Remover</Button>
          )}
        </div>
      </div>
    </div>
  );
}

function ContentEditor() {
  const [hero, setHero] = useState<Hero | null>(null);
  const [project, setProject] = useState<ProjectData | null>(null);
  const [indicators, setIndicators] = useState<IndicatorsData | null>(null);
  const [contact, setContact] = useState<Contact | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("site_content").select("key,value");
      data?.forEach((row) => {
        const v = row.value as Record<string, unknown>;
        if (row.key === "hero") setHero({
          eyebrow: "", title: "", subtitle: "", ctaPrimary: "", ctaSecondary: "",
          ...v,
        } as Hero);
        if (row.key === "project") setProject({
          eyebrow: "O Projeto", heading: "", cards: [],
          ...v,
        } as ProjectData);
        if (row.key === "indicators") setIndicators({
          eyebrow: "", heading: "", body: "", items: [],
          ...v,
        } as IndicatorsData);
        if (row.key === "contact") setContact({
          eyebrow: "", title: "", body: "", email: "", phone: "",
          ...v,
        } as Contact);
      });
    })();
  }, []);

  const save = async (key: string, value: unknown) => {
    setSaving(key);
    const { error } = await supabase
      .from("site_content")
      .upsert({ key, value: value as never, updated_at: new Date().toISOString() }, { onConflict: "key" });
    setSaving(null);
    if (error) toast.error("Erro ao guardar", { description: error.message });
    else toast.success("Guardado");
  };

  if (!hero || !project || !indicators || !contact)
    return <p className="text-sm text-muted-foreground">A carregar...</p>;

  return (
    <div className="grid gap-10">
      {/* HERO */}
      <Section title="Hero (topo)">
        <ImageField label="Imagem de fundo" value={hero.image} prefix="hero"
          onChange={(url) => setHero({ ...hero, image: url })} />
        <Field label="Eyebrow (texto pequeno)" value={hero.eyebrow} onChange={(v) => setHero({ ...hero, eyebrow: v })} />
        <Field label="Título principal" value={hero.title} onChange={(v) => setHero({ ...hero, title: v })} textarea />
        <Field label="Subtítulo" value={hero.subtitle} onChange={(v) => setHero({ ...hero, subtitle: v })} textarea />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Botão primário" value={hero.ctaPrimary} onChange={(v) => setHero({ ...hero, ctaPrimary: v })} />
          <Field label="Botão secundário" value={hero.ctaSecondary} onChange={(v) => setHero({ ...hero, ctaSecondary: v })} />
        </div>
        <Button disabled={saving === "hero"} onClick={() => save("hero", hero)} className="rounded-none w-fit">
          {saving === "hero" ? "A guardar..." : "Guardar Hero"}
        </Button>
      </Section>

      {/* PROJECT */}
      <Section title="O Projeto (3 cartões)">
        <Field label="Eyebrow" value={project.eyebrow} onChange={(v) => setProject({ ...project, eyebrow: v })} />
        <Field label="Título da secção" value={project.heading} onChange={(v) => setProject({ ...project, heading: v })} textarea />
        <div className="grid gap-4">
          {project.cards.map((c, i) => (
            <div key={i} className="border border-border p-4 grid gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Cartão #{i + 1}</span>
                <Button variant="ghost" size="sm" className="rounded-none text-xs"
                  onClick={() => {
                    const cards = project.cards.filter((_, j) => j !== i);
                    setProject({ ...project, cards });
                  }}>
                  <Trash2 className="h-3 w-3 mr-1" /> Eliminar
                </Button>
              </div>
              <ImageField label="Imagem" value={c.image} prefix={`project-${i}`}
                onChange={(url) => {
                  const cards = [...project.cards]; cards[i] = { ...cards[i], image: url };
                  setProject({ ...project, cards });
                }} />
              <Field label="Título" value={c.title}
                onChange={(v) => {
                  const cards = [...project.cards]; cards[i] = { ...cards[i], title: v };
                  setProject({ ...project, cards });
                }} />
              <Field label="Descrição" textarea value={c.body}
                onChange={(v) => {
                  const cards = [...project.cards]; cards[i] = { ...cards[i], body: v };
                  setProject({ ...project, cards });
                }} />
            </div>
          ))}
          <Button variant="outline" size="sm" className="rounded-none w-fit"
            onClick={() => setProject({ ...project, cards: [...project.cards, { title: "", body: "" }] })}>
            <Plus className="h-4 w-4 mr-2" /> Adicionar cartão
          </Button>
        </div>
        <Button disabled={saving === "project"} onClick={() => save("project", project)} className="rounded-none w-fit">
          {saving === "project" ? "A guardar..." : "Guardar Projeto"}
        </Button>
      </Section>

      {/* INDICATORS */}
      <Section title="Indicadores">
        <Field label="Eyebrow" value={indicators.eyebrow}
          onChange={(v) => setIndicators({ ...indicators, eyebrow: v })} />
        <Field label="Título da secção" value={indicators.heading}
          onChange={(v) => setIndicators({ ...indicators, heading: v })} textarea />
        <Field label="Texto descritivo" value={indicators.body}
          onChange={(v) => setIndicators({ ...indicators, body: v })} textarea />
        <div className="grid gap-4 md:grid-cols-2">
          {indicators.items.map((item, i) => (
            <div key={i} className="border border-border p-4 grid gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Indicador #{i + 1}</span>
                <Button variant="ghost" size="sm" className="rounded-none text-xs"
                  onClick={() => {
                    const items = indicators.items.filter((_, j) => j !== i);
                    setIndicators({ ...indicators, items });
                  }}>
                  <Trash2 className="h-3 w-3 mr-1" />
                </Button>
              </div>
              <Field label="Valor" value={item.value}
                onChange={(v) => {
                  const items = [...indicators.items]; items[i] = { ...items[i], value: v };
                  setIndicators({ ...indicators, items });
                }} />
              <Field label="Etiqueta" value={item.label}
                onChange={(v) => {
                  const items = [...indicators.items]; items[i] = { ...items[i], label: v };
                  setIndicators({ ...indicators, items });
                }} />
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" className="rounded-none w-fit"
          onClick={() => setIndicators({ ...indicators, items: [...indicators.items, { value: "", label: "" }] })}>
          <Plus className="h-4 w-4 mr-2" /> Adicionar indicador
        </Button>
        <Button disabled={saving === "indicators"} onClick={() => save("indicators", indicators)} className="rounded-none w-fit">
          {saving === "indicators" ? "A guardar..." : "Guardar Indicadores"}
        </Button>
      </Section>

      {/* CONTACT */}
      <Section title="Contacto">
        <Field label="Eyebrow" value={contact.eyebrow} onChange={(v) => setContact({ ...contact, eyebrow: v })} />
        <Field label="Título" value={contact.title} onChange={(v) => setContact({ ...contact, title: v })} textarea />
        <Field label="Texto" value={contact.body} onChange={(v) => setContact({ ...contact, body: v })} textarea />
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Email para receber pedidos (botão 'Solicitar Dossier')"
            value={contact.email}
            onChange={(v) => setContact({ ...contact, email: v })}
          />
          <Field
            label="Telefone WhatsApp (usado pelo botão verde) — ex: +238 991 23 45"
            value={contact.phone}
            onChange={(v) => setContact({ ...contact, phone: v })}
          />
        </div>
        <p className="text-xs text-muted-foreground -mt-2">
          O número de WhatsApp é convertido automaticamente (apenas dígitos) e abre conversa em wa.me/&lt;número&gt;. Inclua o indicativo do país (ex: 238 para Cabo Verde).
        </p>
        <Button disabled={saving === "contact"} onClick={() => save("contact", contact)} className="rounded-none w-fit">
          {saving === "contact" ? "A guardar..." : "Guardar Contacto"}
        </Button>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border border-border bg-card p-6 md:p-8 grid gap-5">
      <h2 className="font-serif text-2xl text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, value, onChange, textarea }: {
  label: string; value: string; onChange: (v: string) => void; textarea?: boolean;
}) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {textarea
        ? <Textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} />
        : <Input value={value} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}

function LeadsTable() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("leads").select("*").order("created_at", { ascending: false });
    if (error) toast.error(error.message);
    setLeads((data as Lead[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const remove = async (id: string) => {
    if (!confirm("Eliminar este pedido?")) return;
    const { error } = await supabase.from("leads").delete().eq("id", id);
    if (error) return toast.error(error.message);
    setLeads((l) => l.filter((x) => x.id !== id));
  };

  if (loading) return <p className="text-sm text-muted-foreground">A carregar pedidos...</p>;
  if (leads.length === 0)
    return <p className="text-sm text-muted-foreground">Ainda não há pedidos recebidos.</p>;

  return (
    <div className="grid gap-3">
      {leads.map((l) => (
        <article key={l.id} className="border border-border bg-card p-5 grid gap-3 md:grid-cols-[1fr_auto]">
          <div className="grid gap-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h3 className="font-serif text-lg text-foreground">{l.nome}</h3>
              <span className="text-xs text-muted-foreground">
                {new Date(l.created_at).toLocaleString("pt-PT")}
              </span>
              {l.valor && (
                <span className="text-[10px] uppercase tracking-[0.25em] text-primary border border-primary px-2 py-0.5">
                  {l.valor}
                </span>
              )}
            </div>
            <div className="text-sm text-muted-foreground">
              <a href={`mailto:${l.email}`} className="hover:text-primary">{l.email}</a>
              {" · "}
              <a href={`tel:${l.telefone}`} className="hover:text-primary">{l.telefone}</a>
            </div>
            {l.mensagem && <p className="mt-2 text-sm text-foreground/90">{l.mensagem}</p>}
          </div>
          <div className="flex md:flex-col gap-2">
            <Button asChild variant="outline" size="sm" className="rounded-none">
              <a href={`mailto:${l.email}`}><Mail className="h-4 w-4 mr-2" />Responder</a>
            </Button>
            <Button variant="outline" size="sm" className="rounded-none" onClick={() => remove(l.id)}>
              <Trash2 className="h-4 w-4 mr-2" />Eliminar
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}
