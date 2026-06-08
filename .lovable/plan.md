
# Landing Page Riba d'Olt — Plano

Página única, autónoma, focada em conversão de investimento imobiliário, replicando a identidade visual do site CFS (https://site-cfs.figueiredosoarescelso.workers.dev).

## Identidade visual a replicar

Extraída do site CFS:
- **Paleta**: fundo creme/off-white (~#f6f1e6), verde escuro institucional (~#2d5a2d) como primário, texto antracite quase preto, branco para superfícies sobre imagem.
- **Tipografia**: serif editorial para títulos (estilo "Cormorant"/"Playfair"/"Instrument Serif" — usarei pair `instrument-serif-work-sans` que casa com o tom editorial), sans-serif limpa para corpo.
- **Logo CFS**: quadrado verde com "CFS" + tagline "Figueiredo Soares Celso" + sub-marca "BOA VISTA". Vou recriar via SVG/CSS (quadrado verde + tipografia) para fidelidade sem dependência externa.
- **Tom**: muito espaço em branco, hero com imagem grande, títulos serif enormes, botões retangulares (CTA primário verde sólido, secundário creme outline).

Tokens em `src/styles.css` (oklch): `--background` creme, `--primary` verde profundo, `--accent` creme escuro, `--foreground` quase preto. Substituo a paleta default por estes valores. Importo as fontes Google ("Instrument Serif" + "Work Sans") via `<link>` no head do root.

## Estrutura da página (rota única `/`)

Tudo dentro de `src/routes/index.tsx`, com componentes auxiliares em `src/components/ribadolt/`:

1. **Header** — logo CFS reconstruído + nav minimalista (link "Voltar ao Site Principal" também presente aqui).
2. **Hero** — imagem aérea conceitual de Cabo Verde/Boa Vista (gerada com `imagegen` em `src/assets/`), título serif "Riba d'Olt — Investimento premium frente ao Atlântico", subtítulo, dois botões:
   - "Descarregar Dossier" (primário verde) — link âncora para `#contacto` (ou download de placeholder PDF).
   - "Falar com um Consultor" (secundário) — scroll suave para `#contacto`.
3. **O Projeto** — eyebrow "O Projeto" + 3 cards:
   - Localização privilegiada em Sal Rei, Boa Vista
   - Conceito arquitetónico contemporâneo frente ao oceano
   - Gestão hoteleira opcional com retorno garantido
4. **Indicadores de Investimento** — banda em fundo verde escuro com 4 métricas grandes em serif: `+8%` rentabilidade anual, `+35%` valorização projetada, `T1–T3` tipologias, `48` unidades.
5. **Formulário de Contacto** (`#contacto`) — layout 2 colunas (lado esquerdo: copy "Reserve a sua unidade"; lado direito: form). Campos: Nome*, Email*, Telefone*, Valor a investir (select: até 150k / 150–300k / 300–500k / 500k+), Mensagem (textarea opcional). Submissão local com toast "Pedido enviado" (sem backend nesta fase — apenas frontend, conforme escopo de landing page). Validação básica HTML5.
6. **Footer** — logo + link grande "← Voltar ao Site Principal" → `https://site-cfs.figueiredosoarescelso.workers.dev`, copyright CFS.

## SEO

`head()` da rota com title "Riba d'Olt — Investimento Imobiliário Premium em Boa Vista | CFS", description focada em conversão, og:title, og:description, og:image (a imagem hero gerada).

## Imagens

Gero com `imagegen` (standard, jpg) em `src/assets/`:
- `ribadolt-hero.jpg` (1920×1080) — vista aérea conceitual de Boa Vista, tons quentes de areia e Atlântico turquesa, ao pôr-do-sol, estilo cinematográfico premium.
- (Opcional) 3 imagens pequenas para os cards do "O Projeto" se ajudarem a composição — decidirei durante o build se aliviam ou poluem.

## Detalhes técnicos

- Framework: TanStack Start já existente; uso `src/routes/index.tsx` (substituindo o placeholder).
- Componentes shadcn existentes: `Button`, `Card`, `Input`, `Label`, `Textarea`, `Select`, `Sonner` (toast).
- Animações leves: fade-in on scroll via CSS (sem libs novas) ou pequenas transições Tailwind — sem Motion para manter escopo enxuto.
- Responsivo mobile-first: grids colapsam para 1 coluna, hero título reduz em mobile, header com menu compacto (sem hambúrguer — só logo + link de voltar).
- Acessibilidade: labels associados, contraste AA, alt em imagens, foco visível.

## O que NÃO faço

- Não crio backend nem persistência do formulário (escopo é landing page autónoma frontend).
- Não toco em rotas/arquivos não relacionados.
- Não adiciono dependências novas (uso apenas o que já está instalado + Google Fonts via `<link>`).

## Premissas (assumidas, posso ajustar)

- Métricas "+8% rentabilidade / +35% valorização / T1-T3 / 48 unidades" são as fornecidas pelo utilizador — uso literalmente.
- "Descarregar Dossier" sem PDF real → faço o botão fazer scroll para o formulário com pré-seleção/contexto "pedido de dossier" (alternativa: link `#` com toast "Em breve"). Vou pelo scroll para o form, que serve a conversão.
- Identidade CFS: paleta creme + verde escuro + serif editorial é o que extraí visualmente; se preferires hex específicos, indica.
