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
- [ ] Descobrir e validar uma URL real de tile para Earth.
- [ ] Implementar renderização por tiles e transformação coordenadas Minecraft ↔ tela.
- [ ] Adicionar overlays para jogadores e markers reais.
- [ ] Conectar dados territoriais somente quando houver fonte verificável.
- [ ] Testar desempenho em tablet e desktop.
