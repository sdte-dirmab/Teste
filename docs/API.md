# API Reference

## Endpoints

### Autenticação

Todos os endpoints (exceto `/health`) requerem um token JWT válido no header:

```
Authorization: Bearer {jwt_token}
```

### POST /api/vendas

Criar uma nova venda com múltiplos itens.

**Request**:
```json
{
  "usuario_id": "550e8400-e29b-41d4-a716-446655440000",
  "valor_total": 1500.00,
  "cliente": "João Silva",
  "itens": [
    {
      "produto_id": "550e8400-e29b-41d4-a716-446655440001",
      "quantidade": 2,
      "preco_unitario": 750.00
    }
  ]
}
```

**Response** (201):
```json
{
  "success": true,
  "venda_id": "550e8400-e29b-41d4-a716-446655440099",
  "message": "Venda registrada com sucesso"
}
```

**Erros**:
- 400: Dados inválidos
- 401: Não autenticado
- 500: Erro interno

### GET /api/vendas

Listar vendas recentes (últimas 100).

**Query Parameters**:
- `limit` (opcional): Número de registros (padrão: 100)
- `offset` (opcional): Deslocamento (padrão: 0)

**Response** (200):
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "data": "2024-01-15T10:30:00Z",
    "valor_total": 1500.00,
    "cliente": "João Silva",
    "usuario_id": "550e8400-e29b-41d4-a716-446655440100",
    "status": "concluida",
    "created_at": "2024-01-15T10:30:00Z"
  }
]
```

### GET /api/vendas/{id}

Obter detalhes de uma venda específica com todos os itens.

**Response** (200):
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "data": "2024-01-15T10:30:00Z",
  "valor_total": 1500.00,
  "cliente": "João Silva",
  "usuario_id": "550e8400-e29b-41d4-a716-446655440100",
  "status": "concluida",
  "itens": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440010",
      "venda_id": "550e8400-e29b-41d4-a716-446655440000",
      "produto_id": "550e8400-e29b-41d4-a716-446655440001",
      "quantidade": 2,
      "preco_unitario": 750.00,
      "subtotal": 1500.00
    }
  ]
}
```

**Erros**:
- 404: Venda não encontrada

### GET /api/produtos

Listar todos os produtos ativos com estoque.

**Query Parameters**:
- `ativo` (opcional): Filtrar ativos (padrão: true)

**Response** (200):
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "nome": "Notebook Dell",
    "descricao": "Notebook Dell Inspiron 15",
    "preco": 3500.00,
    "estoque_atual": 5,
    "estoque_minimo": 2,
    "ativo": true,
    "created_at": "2024-01-01T00:00:00Z"
  }
]
```

### GET /api/estoque/alerta

Listar produtos com estoque abaixo do mínimo.

**Response** (200):
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "nome": "Mouse Logitech",
    "estoque_atual": 3,
    "estoque_minimo": 10,
    "quantidade_necessaria": 7
  }
]
```

### GET /api/health

Verificar saúde do serviço (sem autenticação).

**Response** (200):
```json
{
  "status": "ok"
}
```

## Códigos HTTP

| Código | Significado |
|--------|------------|
| 200 | OK |
| 201 | Criado com sucesso |
| 400 | Requisição inválida |
| 401 | Não autenticado |
| 403 | Sem permissão |
| 404 | Não encontrado |
| 429 | Rate limit excedido |
| 500 | Erro interno do servidor |

## Rate Limiting

- **Limite**: 100 requisições por minuto por IP
- **Header**: `X-RateLimit-Remaining`
- **Resposta**: 429 Too Many Requests

## Erros

Todos os erros seguem este formato:

```json
{
  "error": "Descrição do erro",
  "code": "ERROR_CODE"
}
```

## Exemplos de Uso

### JavaScript/Fetch

```javascript
// Criar venda
const response = await fetch('https://seu-worker.workers.dev/api/vendas', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    usuario_id: userId,
    valor_total: 1500,
    cliente: 'João',
    itens: [
      {
        produto_id: prodId,
        quantidade: 2,
        preco_unitario: 750
      }
    ]
  })
});

const result = await response.json();
console.log(result);
```

### cURL

```bash
# Listar produtos
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://seu-worker.workers.dev/api/produtos

# Criar venda
curl -X POST https://seu-worker.workers.dev/api/vendas \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "usuario_id": "...",
    "valor_total": 1500,
    "itens": [...]
  }'
```

## Webhook (Futuro)

Próximas versões terão webhooks para eventos:
- `venda.criada`
- `estoque.alerta`
- `usuario.criado`

## Versionamento

API atual: v1
Base URL: `/api/`

Futuras versões usarão `/api/v2/`
