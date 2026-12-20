# Satélite de Mané Imperial — motor cartográfico próprio

Esta pasta inicia a implementação independente do visualizador. Ela não substitui a página de teste existente e não altera a branch principal.

## Arquitetura

- **Frontend cartográfico:** aplicação própria, sem iframe da interface do RulerCraft.
- **Base geográfica:** tiles raster gerados pelo Dynmap, consumidos diretamente como imagens quando a URL e o esquema de tiles forem confirmados.
- **Dados dinâmicos:** endpoint de atualização Dynmap para mundo/jogadores/markers, somente se estiver publicamente acessível.
- **Dados de cidades e territórios:** fonte separada (plugin/API/exportação autorizada). Não presumir que o Dynmap publique cidades, reivindicações, residentes ou diplomacia.
- **Camadas do Satélite:** cidades, nomes, jogadores, marcadores personalizados, fronteiras e figurinhas/ícones ilustrados; cada camada pode ser ligada/desligada.
- **Biblioteca de figurinhas:** conjunto de ícones visuais selecionáveis para representar capitais, cidades, vilas, castelos, portos, aeroportos, estações, estradas, comércio, governo, monumentos, recursos, eventos e pontos de interesse.
- **Figurinhas de jogadores:** cabeças/skins do Minecraft com nome e estado online, quando esses dados estiverem disponíveis.
- **Marcadores ilustrados personalizados:** permitir escolher um ícone da biblioteca ou enviar uma imagem PNG/WebP, definir título, categoria, descrição e coordenadas X/Z; mover, editar, ocultar e excluir.
- **Estilo visual:** ícones com silhuetas legíveis em diferentes níveis de zoom; agrupamento automático quando muitos marcadores estiverem próximos; legenda para mostrar o significado de cada símbolo.

## Descoberta técnica confirmada

O Dynmap documenta:
- configuração pública em `up/configuration`;
- atualização por mundo via URL configurável, por padrão `up/world/{world}/{timestamp}`;
- diretórios de tiles e markers configuráveis;
- markers organizados em conjuntos, com ícones, áreas e polilinhas.

Referências:
- https://dynmap.wiki.gg/wiki/Configuration.txt
- https://dynmap.wiki.gg/wiki/Using_Markers

## Integração da projeção e dos tiles (20/12/2026)

A implementação de `satellite-v2.html` agora segue o comportamento do código-fonte público do Dynmap (`HDProjection`, `HDMapType` e `DynmapTileLayer`), em vez de tratar o zoom Leaflet como se fosse diretamente o prefixo do tile.

Para o mapa Earth do RulerCraft, a configuração pública informa `mapzoomout=5`, `mapzoomin=2`, `tilescale=0`, `tileSize=128` e matriz `worldtomap` com Xmap=2X e Ymap=-2Z. A transformação de coordenadas do mundo para o Leaflet CRS.Simple é, portanto:

- `lng = X / 16`
- `lat = -4 - Z / 16`

O zoom Leaflet segue o intervalo 0–7 (5 níveis nativos de zoom-out + 2 níveis de zoom-in). Para cada tile, o motor calcula `zoomOutLevel = max(0, mapzoomout - leafletZoom)`, multiplica as coordenadas de tile por `2^zoomOutLevel`, inverte Y para o sistema HD e aplica o prefixo `z_` repetido conforme o nível de zoom-out. Biomes usa `mapzoomout=4` e `mapzoomin=0`.

## Diagnóstico de tiles no navegador

O protótipo agora tem um botão de diagnóstico (ícone de engrenagem) que solicita um conjunto 3×3 de tiles em torno do centro atual e informa quantas imagens carregaram, exibindo também os caminhos usados. Isso permite verificar a entrega de imagens no próprio navegador do usuário, mesmo quando ferramentas externas não conseguem ler a resposta binária.

O cliente Dynmap obtém a rota-base por `url.tiles`; quando ela não é sobrescrita, o armazenamento FileTree usa `tiles/`, enquanto outros armazenamentos podem fornecer endpoints diferentes (por exemplo, PHP para SQLite/MySQL). O JSON público de configuração consultado não expõe o valor efetivo de `url.tiles`, então a rota `/tiles/` permanece uma hipótese a confirmar no browser.

**Ainda pendente:** validar em navegador se o host realmente serve os JPGs em `/tiles/RulerEarth/flat/...` e confirmar a posição visual com um ponto conhecido. A configuração pública e o código-fonte do Dynmap confirmam a matemática e o padrão de nomes, mas não comprovam que o host disponibilize diretamente cada arquivo de tile.

## Regras de integração

1. Não carregar a página HTML do Dynmap em iframe.
2. Não adivinhar o padrão de URL dos tiles. Ler a configuração real e validar uma imagem tile HTTP 200 antes de criar o adaptador.
3. Não exibir jogadores/cidades fictícios como dados reais.
4. Tratar CORS: se o host não permitir acesso cross-origin, usar um proxy backend próprio apenas para recursos públicos permitidos; nunca armazenar credenciais do servidor no navegador.
5. Não iniciar requisições agressivas nem tentar renderização completa do mundo. Carregar somente a área visível e aplicar cache.
6. Manter a versão atual do Satélite e o portal principal intactos até o novo motor passar nos testes.

## Etapas

- [x] Criar branch isolada de desenvolvimento.
- [x] Registrar arquitetura e fontes de dados esperadas.
- [ ] Validar endpoint de configuração e atualização do RulerCraft.
- [ ] Validar uma URL real de tile para Earth (a configuração foi lida; o host não permitiu confirmar a resposta binária do JPG pelas ferramentas disponíveis).
- [x] Criar protótipo separado `satellite-v2.html`, sem iframe, com mapa Leaflet/CRS.Simple, zoom/pan próprios e conversão X/Z baseada na matriz pública `worldtomap`.
- [x] Conectar os editores locais existentes: geometrias e marcadores passam a ser desenhados sobre a superfície cartográfica do protótipo.
- [ ] Confirmar tiles reais, ajuste fino de zoom/prefixo e posicionamento com pontos conhecidos.
- [ ] Adicionar overlays para jogadores e markers nativos reais.
- [ ] Conectar dados territoriais somente quando houver fonte verificável.
- [ ] Testar desempenho em tablet e desktop.
\n\n## Protótipo independente (20/12/2026)\n\nO arquivo `../satellite-v2.html` inicia um motor de mapa próprio. Ele não carrega o HTML do Dynmap em iframe: usa Leaflet para controlar a navegação e solicita imagens de tiles diretamente. Também lê os registros locais já criados pelos editores anteriores e os desenha como polígonos, linhas e marcadores georreferenciados.\n\n**Limitação atual:** o endereço/padrão exato dos tiles ainda não foi confirmado com uma resposta HTTP de imagem. Portanto, a página é um protótipo técnico e pode mostrar aviso de tiles indisponíveis até validarmos a URL com o servidor. A interface própria, a navegação e as camadas locais já estão implementadas no código, mas isso não equivale a mapa publicado ou totalmente funcional.\n\n\n**Validação pendente:** abrir `satellite-v2.html` em um ambiente publicado e verificar se a requisição do tile central retorna imagem. Se falhar, conferir a rota pública configurada em `url.tiles`, o armazenamento (`file`, SQLite ou MySQL) e as permissões do host; não presumir que o caminho padrão seja público.\n