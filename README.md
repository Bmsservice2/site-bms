# Novo site institucional — BMS Service

Página única (one-page) estática, sem dependências de build. Basta publicar o conteúdo
da pasta `site/` em qualquer hospedagem (ou abrir `index.html` no navegador).

## Estrutura

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Página completa, seções comentadas, SEO (title, meta description, Open Graph, Schema.org) |
| `css/styles.css` | Estilos com a identidade visual BMS (variáveis CSS), mobile-first |
| `js/main.js` | Menu mobile, animações leves de entrada, ano automático no rodapé |

## Seções da página

Header fixo · Hero com vídeo institucional (placeholder) · Quem é a BMS · Três níveis de
atuação · Metodologia BMS (4 pilares, PMEs) · Projetos corporativos (médias/grandes) ·
Software e IA · Dores e soluções · Cases · Depoimentos (5 vídeos de clientes em carrossel coverflow) ·
CTA final · Footer · Botão flutuante de WhatsApp.

## Material real já integrado

- **Logo oficial** (colorida no header, branca no footer) — extraída do site atual (`assets/img/logo-bms*.png`).
- **Fotos dos cases** (Ambev, Bio-Manguinhos, SuperVia, TIM, CBMERJ, GE Energy) e **fotos de serviços** (cabeamento, service desk, segurança) — extraídas do site atual (`assets/img/`).
- **Instagram oficial** no footer e no Schema.org.
- **Carrossel de logos de clientes** em uma só cor (grayscale via CSS, cor no hover), com loop contínuo e pausa ao passar o mouse. Logos reais em `assets/img/clientes/`: Ambev, TIM, Petrobras, Globo, Roche, GE, Unimed, Bio-Manguinhos/Fiocruz, SuperVia, CSN, Granado, Firjan, MPF, IRKO e ACRJ (fontes: Wikimedia Commons e sites das próprias empresas). CSN é branca e usa a classe `inv` (inversão via CSS); Granado é SVG recolorido.
- **Vídeo institucional atual** (YouTube qPpNBe-Eg44, o mesmo do site atual) rodando em loop mudo como plano de fundo do hero em tela cheia (modelo Satisloh), com link "assistir com som". Para trocar pelo vídeo novo, basta substituir o ID nas duas posições da URL do iframe.
- **Tipografia**: Instrument Sans (títulos) + Inter (textos); título do CTA final com o mesmo tratamento do título do hero.
- **Design system** (revisão premium): tokens CSS em `:root` para escala tipográfica fluida (`--text-*`), movimento (`--ease`, `--dur-*`) e ritmo de seções (`--section-pad`); sistema de botões com 4 variantes (primary/green/outline/ghost) com hover, active, focus-visible, seta e brilho; header fixo transparente sobre o hero que ganha fundo branco+blur ao rolar, recolhe ao descer e volta ao subir, com scrollspy (item ativo sublinhado em verde) e troca automática de logo (branca↔colorida); menu mobile com abertura animada e links em cascata; animações de entrada com stagger em cards/listas/títulos, contadores animados nos números institucionais e sublinhado verde varrendo palavras-chave do H1 e do CTA final. Tudo respeita `prefers-reduced-motion`.

## Pendências que dependem de material real da BMS

1. **Logo em alta resolução/SVG** — as versões atuais vieram do site (280px e 651px); para retina/impressão, ideal receber o arquivo fonte.
2. **Vídeo institucional novo** — o hero já roda o vídeo atual do YouTube; quando houver produção nova, trocar o ID no iframe.
3. ~~**Vídeos de depoimentos**~~ — feito: 5 vídeos (Edson/Grupo Irko, Rafael Machado/Pronep, João Branco/Clínica HE, Raphael Felix/Infotec, Dr. Thales Arruda/Método E21) em `assets/video/depoimentos/`, comprimidos para web (MP4 H.264 720p + pôster).
4. **Logos oficiais dos clientes** para a faixa monocromática (hoje são wordmarks em texto; trocar por SVG/PNG com `filter: grayscale` — instruções no comentário da seção).
5. **Validar o card do case Roche** — usa a foto "GE Energy" do site atual (comentário `TODO` no código).
6. **Dados complementares dos cases** PRONEP, IRKO e ACRJ (números validados, escopo, resultados).
7. **Outras redes sociais** (LinkedIn, YouTube) — bloco pronto no footer.
8. **Imagem Open Graph** (1200×630) para compartilhamento em WhatsApp/LinkedIn.
9. **Formulário de contato / CRM** — hoje os CTAs apontam para WhatsApp e e-mail; trocar por formulário integrado (RD Station, HubSpot etc.) se desejado.
10. **Analytics** — inserir GA4/pixels (instruções comentadas em `js/main.js`).
