# Arquitetura do Sistema

## Visão Geral

O sistema é construído em uma arquitetura serverless de 3 camadas:

```
┌─────────────────────────────────────┐
│         Frontend (React)             │
│  - Interface do Usuário              │
│  - Gerenciamento de Estado           │
│  - Autenticação Local                │
└─────────────┬───────────────────────┘
              │ HTTP/REST
┌─────────────▼───────────────────────┐
│  Cloudflare Workers (Borda Global)  │
│  - Validações                        │
│  - Regras de Negócio                 │
│  - Rate Limiting                     │
│  - Cache                             │
└─────────────┬───────────────────────┘
              │ API REST
┌─────────────▼───────────────────────┐
│  Supabase (PostgreSQL)               │
│  - Armazenamento de Dados            │
│  - Autenticação (Auth)               │
│  - RLS (Segurança)                   │
│  - Funções SQL                       │
└─────────────────────────────────────┘
```

## Componentes

### 1. Frontend (React)

**Localização**: `/frontend`

**Responsabilidades**:
- Interface do usuário
- Coleta de dados
- Validação de formulários (básica)
- Autenticação com Supabase Auth
- Gerenciamento de estado local

**Tecnologias**:
- React 18
- React Router
- Supabase JS Client
- Axios para requisições HTTP

**Fluxo de Autenticação**:
1. Usuário faz login
2. Supabase Auth valida credenciais
3. JWT token retornado
4. Frontend armazena token localmente
5. Token enviado em cada requisição ao Worker

### 2. Cloudflare Worker (Backend)

**Localização**: `/worker`

**Responsabilidades**:
- Receber requisições do Frontend
- Validar dados
- Aplicar regras de negócio
- Intermediar com Supabase
- Gerenciar transações complexas
- Rate limiting e cache

**Endpoints Principais**:

#### POST /api/vendas
Criar nova venda
```json
{
  "usuario_id": "uuid",
  "valor_total": 1000.00,
  "cliente": "João Silva",
  "itens": [
    {
      "produto_id": "uuid",
      "quantidade": 2,
      "preco_unitario": 500.00
    }
  ]
}
```

#### GET /api/vendas
Listar vendas recentes

#### GET /api/produtos
Listar produtos disponíveis

#### GET /api/estoque/alerta
Produtos com estoque baixo

### 3. Supabase (Banco de Dados)

**Localização**: `/supabase`

**Componentes**:

#### PostgreSQL
- Armazenamento persistente
- Relações entre tabelas
- Índices para performance
- Triggers para automação

#### Auth
- Autenticação de usuários
- Gerenciamento de sessões
- Perfis de usuário
- JWT tokens

#### RLS (Row Level Security)
- Controle de acesso por linha
- Operadores veem apenas suas vendas
- Admin vê tudo

#### REST API
- Gerada automaticamente
- Disponível em `/rest/v1/`
- Requer API Key

## Fluxo de Dados - Exemplo: Registrar Venda

```
1. Usuário preenche formulário no Frontend
   └─> Clica em "Finalizar Venda"

2. Frontend valida dados localmente
   └─> Se ok, envia POST para Worker

3. Cloudflare Worker recebe requisição
   ├─> Valida payload
   ├─> Verifica autenticação
   └─> Inicia transação no Supabase

4. Worker cria venda
   ├─> INSERT em vendas
   ├─> INSERT em itens_venda
   ├─> UPDATE estoque em produtos
   └─> INSERT em movimentacoes_estoque

5. Supabase executa triggers
   ├─> Atualiza timestamps
   └─> Valida RLS

6. Worker retorna sucesso
   └─> Frontend atualiza interface

7. Frontend mostra confirmação
   └─> Recarrega dados se necessário
```

## Segurança

### Camada Frontend
- Validação básica de entrada
- Armazenamento seguro de tokens
- HTTPS obrigatório

### Camada Worker
- Validação completa de dados
- Verificação de autenticação
- Rate limiting por IP
- Sanitização de inputs

### Camada Supabase
- RLS em todas as tabelas
- Autenticação JWT
- Criptografia de dados sensíveis
- Backups automáticos

## Performance

### Caching
- Cloudflare: Cache de 5 minutos para GET /produtos
- Frontend: Cache local em localStorage
- Supabase: Índices otimizados

### Escalabilidade
- Frontend: Estático na Cloudflare
- Worker: Serverless, escala automaticamente
- Supabase: PostgreSQL managed, escala sob demanda

## Monitoramento

### Métricas Importantes
- Tempo de resposta do Worker
- Taxa de erro
- Uso de banda
- Queries do banco de dados

### Logs
- Cloudflare Workers: Disponível no dashboard
- Supabase: Logs estruturados
- Frontend: Console do navegador

## Deployment

### Frontend
```bash
npm run build
# Upload para Cloudflare Pages ou GitHub Pages
```

### Worker
```bash
wrangler deploy
```

### Database
```bash
# Via Supabase CLI
supabase db push
# Ou executar SQL diretamente no Dashboard
```

## Variáveis de Ambiente

### Frontend (.env.local)
```
REACT_APP_SUPABASE_URL
REACT_APP_SUPABASE_ANON_KEY
REACT_APP_WORKER_URL
```

### Worker (wrangler.toml)
```
SUPABASE_URL (secret)
SUPABASE_API_KEY (secret)
SUPABASE_SERVICE_KEY (secret)
```

## Melhorias Futuras

- [ ] GraphQL no lugar de REST
- [ ] WebSockets para atualizações em tempo real
- [ ] Offline-first com sincronização
- [ ] Analytics integrado
- [ ] Backup manual de dados
- [ ] API de relatórios avançados
- [ ] Integração com sistemas externos
- [ ] Mobile app nativa
