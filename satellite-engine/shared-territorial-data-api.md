# Contrato de dados territoriais compartilhados

**Estado: especificação — ainda não implementado nem conectado a um backend.**

Este documento define a integração para que cidades, fronteiras e regiões publicadas sejam iguais para todos os visitantes do Satélite de Mané Imperial. O frontend atual ainda grava esses registros no `localStorage`; isso é armazenamento individual e não deve ser confundido com sincronização pública.

## 1. Objetivos e limites

- Leitura pública, sem login, apenas dos dados com estado `published`.
- Escrita restrita a administradores/editoras autorizados pelo backend.
- Uma revisão central dos dados, com controle de concorrência para evitar sobrescrita silenciosa.
- Validação de todos os campos no servidor. O navegador nunca é autoridade para permissões.
- Não incluir jogadores online nem dados privados de contas neste catálogo territorial.
- Não publicar coordenadas de exemplo como se fossem dados reais.

## 2. Modelo canônico

A API deve devolver um documento versionado:

```json
{
  "schemaVersion": 1,
  "revision": 1,
  "updatedAt": "2026-12-30T00:00:00.000Z",
  "cities": [
    {
      "id": "city-unique-id",
      "name": "Nome confirmado",
      "x": 0,
      "z": 0,
      "category": "capital",
      "description": "",
      "status": "published"
    }
  ],
  "markers": [
    {
      "id": "marker-unique-id",
      "name": "Nome confirmado",
      "x": 0,
      "z": 0,
      "category": "poi",
      "icon": "📍",
      "image": null,
      "status": "published"
    }
  ],
  "geometries": [
    {
      "id": "geometry-unique-id",
      "name": "Nome confirmado",
      "type": "border",
      "typeLabel": "Fronteira",
      "color": "#c6a45a",
      "points": [{"x": 0, "z": 0}, {"x": 10, "z": 10}],
      "closed": false,
      "status": "published"
    }
  ]
}
```

Os valores numéricos acima são apenas exemplos de formato, não locais reais. As geometrias existentes no protótipo usam `points`, `closed`, `color`, `type` e `updatedAt`; cidades usam `id`, `name`, `x`, `z`, `category` e `description`. Os marcadores usam `id`, `name`, `x`, `z`, `category`, `icon` e opcionalmente `image`. A migração deve preservar IDs e dados existentes, validar e normalizar os campos antes de publicar.

Tipos de geometria previstos: `border`, `region`, `area`, `road`, `rail`, `trade` e `water`. A UI atual usa `area` e `region` como polígonos fechados; a API deve preservar o campo `closed` em vez de inferir a forma somente pelo nome do tipo.

## 3. API proposta

Base path: `/api/v1`.

| Método e rota | Acesso | Comportamento |
|---|---|---|
| `GET /map-data` | Público | Retorna o snapshot publicado, `schemaVersion`, `revision` e `updatedAt`. |
| `PUT /admin/map-data` | Editor autenticado | Valida e substitui o snapshot completo somente se `If-Match` corresponder à revisão atual. |
| `GET /health` | Público | Estado básico da API, sem expor segredos ou detalhes internos. |

Exemplo de atualização: enviar `If-Match: "revision-12"` e o documento completo. Se outro editor já publicou uma revisão, responder `409 Conflict` com a revisão atual; não sobrescrever automaticamente. Após sucesso, retornar a nova revisão e timestamp.

Erros devem usar códigos HTTP claros: `400` para documento inválido, `401` para sessão ausente, `403` para usuário sem permissão, `409` para conflito de revisão, `413` para payload acima do limite e `429` para excesso de requisições.

## 4. Persistência e segurança

Estrutura mínima sugerida no banco:

- `map_snapshots`: uma linha por revisão, com `revision`, `schema_version`, JSON validado, autor e data.
- `map_editors`: identidade do usuário e papel `viewer`/`editor`/`admin`, administrada no servidor.
- `map_audit_log`: autor, ação, revisão anterior/nova e timestamp; nunca registrar tokens ou segredos.

Requisitos obrigatórios:
1. HTTPS em produção.
2. Autenticação e autorização verificadas no backend em cada escrita.
3. Segredos e credenciais somente em variáveis de ambiente do servidor; nunca no HTML ou JavaScript público.
4. CORS limitado aos domínios reais do portal e do preview.
5. Limites de tamanho, quantidade de pontos, comprimento de texto e frequência de gravação.
6. Validar números finitos, coordenadas dentro de limites configurados, IDs únicos, tipos permitidos e cores em formato hexadecimal.
7. Fazer backup do snapshot antes de cada publicação e manter histórico de revisões.
8. Sanitizar texto na renderização; não aceitar HTML arbitrário em `image` ou descrição.
9. Não permitir que um visitante comum publique conteúdo apenas alterando o JavaScript local.

## 5. Migração do protótipo

1. Fazer exportação JSON pelo painel atual de Backup e transferência.
2. Implementar leitura pública de `GET /api/v1/map-data` e renderizar o snapshot retornado.
3. Manter os dados locais como rascunho/importação, sem tratá-los como compartilhados.
4. Criar um fluxo administrativo de publicação que envie o snapshot validado com controle de revisão.
5. Em caso de API indisponível, informar claramente que os dados públicos não foram carregados; não apresentar o rascunho local como catálogo oficial.
6. Só depois de testes, migrar e publicar os dados aprovados.

## 6. Testes de aceitação

- Dois navegadores/dispositivos recebem exatamente a mesma revisão publicada.
- Visitante sem sessão consegue ler, mas não consegue gravar.
- Editor autenticado consegue publicar uma cidade, uma geometria e um marcador válidos.
- Tentativas de gravar coordenadas inválidas, IDs duplicados, tipos desconhecidos e payload excessivo são rejeitadas.
- Duas edições concorrentes não apagam uma à outra; uma recebe conflito `409`.
- Falha de rede não apaga nem substitui o snapshot publicado.
- Backup e restauração preservam os dados e a revisão.
- A interface diferencia claramente dados publicados, rascunhos locais e erro de sincronização.

## 7. Pendências que continuam abertas

- [ ] Escolher e provisionar o backend compartilhado (serviço próprio ou banco/API gerenciada).
- [ ] Configurar domínio, HTTPS, CORS e variáveis de ambiente.
- [ ] Implementar autenticação e papéis de editor/administrador.
- [ ] Implementar endpoints, persistência, histórico e auditoria.
- [ ] Adaptar o frontend para leitura pública e publicação autenticada.
- [ ] Testar sincronização entre dispositivos e conflitos.
- [ ] Confirmar a URL pública efetiva dos tiles do terreno e carregar imagens reais.
- [ ] Validar alinhamento do terreno com pontos conhecidos.

**Nenhuma das pendências acima está marcada como concluída por esta especificação.**
