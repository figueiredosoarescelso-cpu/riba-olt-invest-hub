import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { MapPin, Building2, ConciergeBell, ArrowRight, ArrowLeft, Check, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CfsLogo } from "@/components/ribadolt/Logo";
import { ContactForm } from "@/components/ribadolt/ContactForm";
import heroImgDefault from "@/assets/ribadolt-hero.jpg";

const MAIN_SITE = "https://cfs.cv";

type HeroData = {
  eyebrow: string; title: string; subtitle: string;
  ctaPrimary: string; ctaSecondary: string; image?: string;
};
type ProjectCard = { title: string; body: string; image?: string };
type ProjectData = { eyebrow: string; heading: string; cards: ProjectCard[] };
type IndicatorsData = {
  eyebrow: string; heading?: string; body?: string;
  items: { value: string; label: string }[];
};
type ContactData = {
  eyebrow: string; title: string; body: string;
  email?: string; phone?: string;
};

const DEFAULTS = {
  hero: {
    eyebrow: "Sal Rei · Boa Vista · Cabo Verde",
    title: "Riba d'Olt. Onde o Atlântico se torna património.",
    subtitle: "48 apartamentos premium T1–T3, frente ao oceano.",
    ctaPrimary: "Descarregar Dossier",
    ctaSecondary: "Falar com um Consultor",
  } as HeroData,
  project: {
    eyebrow: "O Projeto",
    heading: "Um residencial pensado do mar para dentro.",
    cards: [
      { title: "Sal Rei, Boa Vista", body: "A poucos minutos da Praia da Estoril." },
      { title: "Conceito contemporâneo", body: "Linhas puras, materiais nobres." },
      { title: "Gestão hoteleira opcional", body: "Programa de rentabilização." },
    ],
  } as ProjectData,
  indicators: {
    eyebrow: "Indicadores de Investimento",
    heading: "Números que sustentam a decisão.",
    body: "Valores estimados com base no plano de comercialização e estudo de mercado da CFS para a Ilha da Boa Vista.",
    items: [
      { value: "+8%", label: "Rentabilidade anual estimada" },
      { value: "+35%", label: "Valorização a 5 anos" },
      { value: "T1–T3", label: "Tipologias" },
      { value: "48", label: "Unidades" },
    ],
  } as IndicatorsData,
  contact: {
    eyebrow: "Contacto",
    title: "Reserve a sua unidade no Riba d'Olt.",
    body: "Preencha o formulário e um consultor especializado da CFS contactá-lo-á em 24 horas.",
    email: "investimento@cfs.cv",
    phone: "+238 251 00 00",
  } as ContactData,
};

const contentQueryOptions = queryOptions({
  queryKey: ["site_content"],
  queryFn: async () => {
    const fallbackContent = {
      hero: DEFAULTS.hero,
      project: DEFAULTS.project,
      indicators: DEFAULTS.indicators,
      contact: DEFAULTS.contact,
    };

    let data: { key: string; value: unknown }[] | null = null;
    try {
      const { supabase } = await import("@/integrations/supabase/client");
      const response = await supabase.from("site_content").select("key, value");
      data = response.data;
    } catch (error) {
      console.error("Failed to load site content, using defaults", error);
      return fallbackContent;
    }

    const map: Record<string, any> = {};
    data?.forEach((r) => { map[r.key] = r.value; });
    return {
      hero: { ...DEFAULTS.hero, ...(map.hero ?? {}) } as HeroData,
      project: { ...DEFAULTS.project, ...(map.project ?? {}) } as ProjectData,
      indicators: { ...DEFAULTS.indicators, ...(map.indicators ?? {}) } as IndicatorsData,
      contact: { ...DEFAULTS.contact, ...(map.contact ?? {}) } as ContactData,
    };
  },
  staleTime: 60_000,
});

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQueryOptions),
  component: RibaDOltLanding,
});

function useContent() {
  return useSuspenseQuery(contentQueryOptions).data;
}

function RibaDOltLanding() {
  const { hero, contact } = useContent();
  const waNumber = (contact.phone ?? "").replace(/\D/g, "");
  const waValid = waNumber.length >= 8;
  const waHref = waValid
    ? `https://api.whatsapp.com/send?phone=${waNumber}`
    : "#contacto";
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="pb-24 md:pb-20">
        <Hero />
        <Project />
        <Indicators />
        <Contact />
      </main>
      <Footer />
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 px-4 py-3 md:px-10">
          <Button
            size="lg"
            onClick={() => document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth" })}
            className="h-12 flex-1 rounded-none px-4 text-xs uppercase tracking-[0.2em] sm:flex-none sm:px-7"
          >
            <FileDown className="h-4 w-4" />
            Mais informações
          </Button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={waValid ? "Abrir conversa no WhatsApp" : "Configure o número de WhatsApp no admin"}
            onClick={(e) => {
              if (!waValid) {
                e.preventDefault();
                document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition-transform hover:scale-105"
          >
            <svg viewBox="0 0 32 32" className="h-6 w-6" fill="currentColor" aria-hidden="true">
              <path d="M19.11 17.205c-.372 0-1.088 1.39-1.518 1.39a.63.63 0 0 1-.315-.1c-.802-.402-1.504-.817-2.163-1.447-.545-.516-1.146-1.29-1.46-1.963a.426.426 0 0 1-.073-.215c0-.33.99-.945.99-1.49 0-.143-.73-2.09-.832-2.335-.143-.372-.214-.487-.6-.487-.187 0-.36-.043-.53-.043-.302 0-.53.115-.746.315-.688.645-1.032 1.318-1.06 2.264v.114c-.015.99.472 1.977 1.017 2.79 1.23 1.82 2.612 3.41 4.59 4.404.616.302 2.035.946 2.722.946.515 0 1.39-.216 1.762-.56.275-.258.42-.66.42-1.018 0-.142-.03-.27-.06-.4-.107-.36-1.86-1.165-2.146-1.165zm-2.96 7.245c-1.69 0-3.34-.486-4.778-1.348L7.4 24.296l1.247-3.612a8.84 8.84 0 0 1-1.752-5.297c0-4.882 4.022-8.85 8.95-8.85 4.928 0 8.95 3.968 8.95 8.85 0 4.882-4.022 8.85-8.95 8.85zm0-19.59C9.953 4.86 4.96 9.6 4.96 15.387c0 1.97.546 3.91 1.58 5.59L4 26.498l5.708-1.49a12.96 12.96 0 0 0 6.396 1.65h.006c6.232 0 11.43-5.04 11.43-10.83 0-2.81-1.198-5.45-3.197-7.42-2-1.97-4.66-3.054-7.512-3.054z"/>
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}

function Header() {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-10">
        <CfsLogo />
        <nav className="hidden items-center gap-8 text-xs uppercase tracking-[0.2em] text-foreground md:flex">
          <button type="button" onClick={() => document.getElementById("projeto")?.scrollIntoView({ behavior: "smooth" })} className="transition-colors hover:text-primary">O Projeto</button>
          <button type="button" onClick={() => document.getElementById("indicadores")?.scrollIntoView({ behavior: "smooth" })} className="transition-colors hover:text-primary">Indicadores</button>
          <button type="button" onClick={() => document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth" })} className="transition-colors hover:text-primary">Contacto</button>
        </nav>
        <a href={MAIN_SITE}
          className="hidden items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground transition-colors hover:text-primary md:inline-flex">
          <ArrowLeft className="h-3.5 w-3.5" />
          Site do Promotor
        </a>
      </div>
    </header>
  );
}

function Hero() {
  const hero = useContent().hero;
  return (
    <section className="relative px-4 pt-28 pb-12 md:px-10 md:pt-32">
      <div className="relative mx-auto max-w-7xl overflow-hidden">
        <div className="relative h-[78vh] min-h-[560px] w-full overflow-hidden bg-primary/20">
          <img src={hero.image || heroImgDefault} alt="Riba d'Olt — Boa Vista"
            width={1920} height={1080} className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" />
          <div className="relative flex h-full flex-col justify-end p-8 md:p-14">
            <span className="mb-6 text-xs uppercase tracking-[0.3em] text-white/85">{hero.eyebrow}</span>
            <h1 className="max-w-3xl font-serif text-5xl leading-[1.02] text-white md:text-7xl lg:text-[5.5rem]">
              {hero.title}
            </h1>
            <p className="mt-6 max-w-xl text-base text-white/85 md:text-lg">{hero.subtitle}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

const fallbackIcons = [MapPin, Building2, ConciergeBell];

function Project() {
  const data = useContent().project;
  return (
    <section id="projeto" className="px-6 py-24 md:px-10 md:py-32">
      <div className="mx-auto max-w-7xl">
        <div className="mb-16 max-w-3xl">
          <span className="text-xs uppercase tracking-[0.3em] text-primary">{data.eyebrow}</span>
          <h2 className="mt-5 font-serif text-4xl leading-[1.05] text-foreground md:text-6xl">
            {data.heading}
          </h2>
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          {data.cards.map((p, i) => {
            const Icon = fallbackIcons[i % fallbackIcons.length];
            return (
              <article key={i}
                className="group flex flex-col border border-border bg-card overflow-hidden transition-colors hover:border-primary">
                {p.image
                  ? <div className="w-full overflow-hidden bg-muted">
                      <img src={p.image} alt={p.title} className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.02]" />
                    </div>
                  : <div className="p-8 pb-0"><Icon className="h-7 w-7 text-primary" strokeWidth={1.4} /></div>}
                <div className="px-8 py-6 flex flex-col gap-3">
                  <h3 className="font-serif text-2xl text-foreground md:text-3xl">{p.title}</h3>
                  {p.body && <p className="text-sm leading-relaxed text-muted-foreground">{p.body}</p>}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Indicators() {
  const data = useContent().indicators;
  return (
    <section id="indicadores" className="bg-primary px-6 py-16 text-primary-foreground md:px-10 md:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <span className="text-xs uppercase tracking-[0.3em] opacity-70">{data.eyebrow}</span>
            <h2 className="mt-4 font-serif text-3xl leading-[1.1] md:text-4xl">{data.heading}</h2>
          </div>
          <p className="max-w-sm text-sm opacity-80">{data.body}</p>
        </div>
        <ul className="grid gap-4 md:gap-5">
          {data.items.map((m, i) => (
            <li key={i} className="flex items-start gap-4">
              <span className="mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 ring-1 ring-primary-foreground/30">
                <Check className="h-4 w-4" strokeWidth={2.5} />
              </span>
              <span className="font-serif text-xl leading-snug md:text-2xl">{m.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Contact() {
  const data = useContent().contact;
  return (
    <section id="contacto" className="px-6 py-24 md:px-10 md:py-32">
      <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1fr_1.1fr]">
        <div className="lg:pr-10">
          <span className="text-xs uppercase tracking-[0.3em] text-primary">{data.eyebrow}</span>
          <h2 className="mt-5 font-serif text-4xl leading-[1.05] text-foreground md:text-6xl">{data.title}</h2>
          <p className="mt-6 max-w-md text-base text-muted-foreground">{data.body}</p>
          <div className="mt-10 space-y-4 border-t border-border pt-8 text-sm text-muted-foreground">
            <div>
              <div className="text-[11px] uppercase tracking-[0.25em] text-foreground">Departamento de Investimento</div>
              <div className="mt-1">{data.email}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.25em] text-foreground">Atendimento direto</div>
              <div className="mt-1">{data.phone}</div>
            </div>
          </div>
        </div>
        <div className="border border-border bg-card p-8 md:p-12">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border bg-card pb-24 md:pb-20">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-6 py-12 md:flex-row md:items-center md:justify-between md:px-10">
        <CfsLogo />
        <a href={MAIN_SITE}
          className="group inline-flex items-center gap-3 text-sm uppercase tracking-[0.22em] text-foreground transition-colors hover:text-primary">
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Ir para o Site do Promotor
          <ArrowRight className="h-4 w-4 opacity-0" />
        </a>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} CFS — Construções Figueiredo e Soares, S.A. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
}
