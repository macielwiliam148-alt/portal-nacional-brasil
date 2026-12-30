# Satélite de Mané Imperial — motor cartográfico próprio

Esta pasta documenta a implementação independente do visualizador. O trabalho ocorre na branch `feat/satelite-engine-foundation`; a branch principal e o portal de produção permanecem intactos.

## Arquitetura

- **Frontend cartográfico:** aplicação própria, sem iframe da interface do RulerCraft.
- **Base geográfica:** tiles raster do Dynmap, consumidos diretamente como imagens quando a rota pública for validada.
- **Dados dinâmicos:** endpoint de atualização Dynmap para mundo, jogadores e markers, somente se estiver publicamente acessível.
- **Dados territoriais:** fonte separada (plugin/API/exportação autorizada). O Dynmap não deve ser tratado como fonte automática de cidades, reivindicações, residentes ou diplomacia.
- **Camadas próprias:** cidades, nomes, jogadores, marcadores personalizados, fronteiras e figurinhas/ícones ilustrados.
- **Biblioteca de ícones:** capitais, cidades, vilas, castelos, portos, estações, estradas, comércio, governo, monumentos, recursos, eventos e pontos de interesse.
- **Marcadores:** título, categoria, descrição, coordenadas X/Z; criar, mover, editar, ocultar e excluir.
- **Estilo:** paleta creme, verde-floresta e dourado; símbolos legíveis em diferentes níveis de zoom e legenda.

## Descoberta técnica do Dynmap

A configuração pública do RulerCraft informa:
- Mundo: `RulerEarth`.
- Centro: X=4000, Z=-7500.
- Mapa Earth: prefixo `flat`, formato JPG, `mapzoomout=5`, `mapzoomin=2`, `tilescale=0`.
- Mapa Biomes: prefixo `biomes`, `mapzoomout=4`, `mapzoomin=0`.
- Matriz `worldtomap` do Earth: Xmap=2X e Ymap=-2Z+1.

A configuração consultada confirma a projeção e os limites de zoom, mas não revela de forma conclusiva o valor efetivo de `url.tiles` nem prova que os JPGs estejam acessíveis pelo caminho padrão.

## Projeção e zoom do protótipo

O arquivo `satellite-v2.html` usa Leaflet com `L.CRS.Simple`. A conversão correta derivada da matriz pública do Dynmap é:

- `lng = 2 * X`
- `lat = 2 * Z - 1`
- Inversa: `X = lng / 2`, `Z = (lat + 1) / 2`

O mapa Earth usa zoom Leaflet de -5 a +2: cinco níveis de afastamento abaixo do zoom-base 0 e dois níveis de aproximação acima dele. Biomes usa -4 a 0. Em zoom negativo, o nome do tile recebe o prefixo `z_` repetido conforme o nível de afastamento. As coordenadas de tile do Leaflet já incorporam a escala do zoom; por isso, não devem ser multiplicadas novamente por `2^zoomOutLevel`. Com a latitude derivada da matriz, o índice Y do tile Leaflet já acompanha o sentido Y do mapa Dynmap; portanto, o código usa `ty = c.y` (sem inverter o sinal). O índice de diretório agrupa tiles em blocos de 32×32.

## Diagnóstico no navegador

O botão de engrenagem abre um teste 3×3 de imagens ao redor do centro atual. Ele informa quantas imagens carregaram e mostra os caminhos solicitados. O teste usa o carregamento de imagem do navegador, portanto não depende de ler os bytes da imagem via JavaScript.

O padrão de armazenamento em arquivos do Dynmap costuma usar `tiles/<world>/<prefix>/<chunkX>_<chunkY>/<zoomPrefix><x>_<y>.<format>`. Entretanto, o host pode configurar outra rota ou outro backend. O caminho `/tiles/` continua pendente de confirmação no navegador.

## Regras de integração

1. Não carregar a página do Dynmap em iframe.
2. Não afirmar que os tiles estão funcionando antes de confirmar o carregamento de uma imagem real.
3. Não exibir jogadores, cidades ou fronteiras fictícios como dados reais.
4. Se houver restrição de acesso cross-origin, avaliar um proxy próprio apenas para recursos públicos autorizados; nunca colocar credenciais do servidor no navegador.
5. Carregar apenas a área visível e aplicar cache; evitar requisições excessivas.
6. Manter a versão atual do portal e a branch principal intactas até o novo motor passar nos testes.

## Etapas

- [x] Criar branch isolada de desenvolvimento.
- [x] Registrar arquitetura e fontes de dados esperadas.
- [x] Criar protótipo separado `satellite-v2.html`, sem iframe.
- [x] Integrar camadas locais de geometrias e marcadores.
- [x] Implementar diagnóstico de carregamento de tiles no navegador.
- [x] Corrigir a projeção X/Z a partir da matriz pública do Dynmap.
- [x] Alinhar os níveis de zoom Earth e Biomes com a configuração pública.
- [ ] Confirmar a URL pública efetiva dos tiles e carregar imagens reais.
- [ ] Validar o alinhamento com pontos conhecidos do mundo.
- [ ] Integrar jogadores e markers nativos reais, se publicados pelo servidor.
- [ ] Conectar dados territoriais a uma fonte verificável.
- [ ] Testar desempenho em tablet e desktop.
- [ ] Implementar a projeção 3D separadamente, sem misturá-la à transformação plana.


## Inspeção da configuração pública do Dynmap (30/12/2026)

Foi possível consultar publicamente `https://map.rulercraft.com/up/configuration`. A resposta confirma:

- Mundo: `RulerEarth`; nome exibido: `RulerEarth`.
- Mapa padrão: `flat` (título Earth); segundo mapa: `biomes` (Biomes); terceiro mapa: `surface` (3D).
- Centro publicado: X=4000, Y=64, Z=-7500.
- Intervalo de atualização anunciado pelo servidor: `updaterate=3000` ms.
- Matriz Earth publicada: X de mapa = 2X de mundo; Y de mapa = -2Z + 1, compatível com a conversão utilizada no protótipo.
- O componente público de jogadores está habilitado na configuração, com faces e saúde dos jogadores.

O cliente de jogadores foi ajustado para seguir o protocolo incremental padrão do Dynmap: primeira consulta com timestamp zero e consultas seguintes usando o `timestamp` recebido na resposta. A frequência do painel foi ajustada para 3 segundos, em linha com o `updaterate` anunciado. Isso é uma implementação baseada na configuração pública e no protocolo documentado do Dynmap, **não é prova de que o endpoint de atualização aceite chamadas do nosso domínio**.

### O que está confirmado e o que ainda depende do navegador

- [x] A página pública do mapa responde.
- [x] A configuração pública responde e confirma mundo, camadas, centro, matriz e intervalo de atualização.
- [x] O código do Satélite consulta o endpoint incremental com timestamp e tenta atualizar a cada 3 segundos.
- [ ] Validar no navegador se `/up/world/RulerEarth/{timestamp}` aceita acesso cross-origin (CORS).
- [ ] Receber e conferir posições reais de jogadores.
- [ ] Confirmar carregamento de tiles do terreno a partir do domínio público.
- [ ] Verificar se os tiles mudam quando o mundo é atualizado.

## Atualização automática experimental de jogadores (30/12/2026)

O painel **Jogadores do servidor** agora executa uma consulta ao abrir e repete a tentativa a cada 30 segundos enquanto o painel permanecer aberto. Ao fechar o painel ou trocar de seção, o temporizador é interrompido; a página em segundo plano não dispara novas consultas. Requisições simultâneas são evitadas e a chamada continua sem credenciais e sem cache.

A atualização automática é apenas uma melhoria de comportamento do cliente. **Ela não confirma que o endpoint esteja acessível**: o navegador ainda precisa conseguir consultar `/up/world/RulerEarth/0), superar a política CORS e receber os campos `players` com `x/z`. Se falhar, o painel informa o erro e tenta novamente na próxima janela de 30 segundos enquanto estiver aberto.

- [x] Consultar jogadores automaticamente ao abrir o painel.
- [x] Repetir a consulta em intervalo de 30 segundos enquanto o painel estiver aberto.
- [x] Interromper as consultas ao fechar/trocar de painel ou quando a página estiver oculta.
- [ ] Confirmar uma resposta real do servidor no navegador.
- [ ] Validar o formato de nomes e coordenadas retornados.
- [ ] Confirmar atualização de posições em mais de um ciclo.

## Consulta experimental de jogadores (20/12/2026)

O painel **Jogadores do servidor** foi adicionado ao protótipo. Ao ser acionado, ele tenta consultar o endpoint padrão de atualização do Dynmap para `RulerEarth` e, se a resposta estiver acessível e trouxer uma lista `players` com coordenadas `x/z`, desenha marcadores temporários no mapa e permite centralizar a visualização em cada jogador.

A consulta é manual: não há polling automático nem requisições contínuas. A chamada não envia credenciais (`credentials: omit`). O recurso é experimental porque ainda não foi possível confirmar a resposta do endpoint pelas ferramentas externas e a política CORS do servidor pode impedir a consulta a partir do domínio do portal. Se o acesso falhar, o protótipo informa o erro e mantém as camadas locais funcionando.

- [x] Adicionar painel e ação manual de consulta de jogadores.
- [ ] Confirmar resposta JSON real e formato de coordenadas no navegador.
- [ ] Validar CORS ou definir uma integração pública permitida.
- [ ] Implementar atualização incremental usando o timestamp retornado pelo servidor, após validar o formato real.


## Cadastro experimental de cidades (30/12/2026)

O protótipo `satellite-v2.html` agora inclui um painel **Cidades e assentamentos**. É possível cadastrar nome, categoria, descrição opcional e coordenadas X/Z; os registros aparecem como símbolos no mapa, podem ser centralizados pela lista e removidos. A busca superior também aceita o nome exato de uma cidade cadastrada.

Os registros são guardados em `localStorage` no dispositivo do visitante. Portanto, esta etapa é um editor local para validar a experiência e **não constitui ainda um cadastro público compartilhado**. Não foram inseridas cidades nem coordenadas fictícias.

- [x] Criar painel de cidades e assentamentos.
- [x] Cadastrar e remover cidades com coordenadas X/Z.
- [x] Desenhar os registros cadastrados no mapa.
- [x] Centralizar o mapa pela lista e pela busca por nome.
- [ ] Integrar uma fonte territorial pública e verificável para disponibilizar um catálogo compartilhado de cidades.


## Backup e transferência dos dados locais (30/12/2026)

O painel **Backup e transferência** foi adicionado ao protótipo. Ele exporta cidades, marcadores e geometrias locais para um arquivo JSON versionado (schemaVersion 1), e permite importar esse arquivo em outro navegador/aparelho. A importação valida a estrutura básica e pede confirmação antes de substituir os dados locais atuais.

- [x] Exportar cidades, marcadores e geometrias em JSON.
- [x] Importar backup JSON em outro dispositivo.
- [x] Validar campos e limitar o tamanho do arquivo a 2 MB.
- [x] Atualizar as camadas do mapa após a importação.
- [ ] Criar armazenamento compartilhado no servidor para todos os visitantes.
- [ ] Testar a exportação e importação em Android e desktop.


## Camadas territoriais compartilhadas — contrato inicial (30/12/2026)

Foi criado o documento [shared-territorial-data-api.md](./shared-territorial-data-api.md), que especifica o modelo canônico de cidades, marcadores e geometrias, rotas públicas e administrativas, controle de revisão, segurança, migração e testes de aceitação.

**Esta é uma especificação, não uma implementação.** O protótipo continua usando `localStorage`; nenhum backend foi provisionado, nenhum endpoint compartilhado foi conectado e nenhuma fronteira/cidade foi publicada para todos os visitantes.

- [x] Definir o contrato e o modelo de dados da API compartilhada.
- [ ] Provisionar o backend e o banco de dados.
- [ ] Implementar leitura pública e publicação autenticada.
- [ ] Validar sincronização em mais de um dispositivo.
- [ ] Confirmar os tiles reais do terreno e validar o alinhamento.
