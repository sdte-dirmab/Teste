# Sistema de Gestão de Vendas e Estoque

Sistema completo de PDV (Ponto de Venda) com gestão de estoque, desenvolvido com:
- **Frontend**: React
- **Backend**: Cloudflare Workers
- **Banco de Dados**: Supabase (PostgreSQL)
- **Autenticação**: Supabase Auth

## 📁 Estrutura do Projeto

```
/projeto
 ├── frontend/           # Aplicação React
 ├── worker/            # Cloudflare Worker (API)
 ├── supabase/          # Configuração do banco de dados
 ├── docs/              # Documentação
 └── README.md
```

## 🏗️ Arquitetura

### Camadas

1. **Frontend (Interface)**
   - Web app com React
   - Interface intuitiva para vendas
   - Gestão de estoque

2. **Backend (Cloudflare Workers)**
   - Regras de negócio
   - Intermediação com Supabase
   - Validações

3. **Dados (Supabase)**
   - PostgreSQL
   - Autenticação
   - API REST automática
   - Row Level Security (RLS)

## 📊 Modelo de Dados

### Tabelas Principais

#### **Produtos**
- id (UUID)
- nome (TEXT)
- descrição (TEXT)
- preço (DECIMAL)
- estoque_atual (INTEGER)
- estoque_minimo (INTEGER)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### **Vendas**
- id (UUID)
- data (TIMESTAMP)
- valor_total (DECIMAL)
- cliente (TEXT) - opcional
- usuario_id (UUID) - referência a usuário autenticado
- created_at (TIMESTAMP)

#### **Itens da Venda**
- id (UUID)
- venda_id (UUID) - FK Vendas
- produto_id (UUID) - FK Produtos
- quantidade (INTEGER)
- preço_unitário (DECIMAL)

#### **Movimentações de Estoque**
- id (UUID)
- produto_id (UUID) - FK Produtos
- tipo (ENUM: 'entrada', 'saida')
- quantidade (INTEGER)
- data (TIMESTAMP)
- origem (ENUM: 'venda', 'ajuste', 'compra')
- observações (TEXT)

#### **Usuários** (gerenciado pelo Supabase Auth)
- Autenticação integrada
- Perfis (admin, operador)
- RLS (Row Level Security)

## 🎯 Regras de Negócio Críticas

### Ao Registrar uma Venda

1. Criar registro em `vendas`
2. Inserir itens em `itens_venda`
3. **Dar baixa no estoque** (subtrair quantidade)
4. Registrar movimentação em `movimentacoes_estoque`
5. Validar se estoque não fica negativo

### Entrada de Estoque

1. Atualizar `estoque_atual`
2. Registrar movimentação com origem apropriada
3. Verificar se liberou alerta de estoque mínimo

### Alerta de Estoque Mínimo

```sql
SELECT * FROM produtos WHERE estoque_atual <= estoque_minimo;
```

## 🚀 Quick Start

### 1. Configurar Supabase

1. Criar projeto em [supabase.com](https://supabase.com)
2. Executar script SQL em `supabase/setup.sql`
3. Copiar credenciais (URL e API Key)

### 2. Configurar Cloudflare Worker

1. Instalar Wrangler: `npm install -g @cloudflare/wrangler`
2. Configurar credenciais
3. Deploy: `wrangler deploy`

### 3. Configurar Frontend

1. `cd frontend`
2. `npm install`
3. Criar `.env.local` com credenciais do Supabase
4. `npm start`

## 📝 Variáveis de Ambiente

```env
REACT_APP_SUPABASE_URL=https://seu-projeto.supabase.co
REACT_APP_SUPABASE_ANON_KEY=sua_api_key_publica
REACT_APP_WORKER_URL=https://seu-worker.workers.dev
```

## 🔒 Segurança

- ✅ RLS (Row Level Security) ativado
- ✅ Autenticação obrigatória
- ✅ Validações no backend
- ✅ API keys seguras em variáveis de ambiente
- ✅ Permissões granulares por usuário

## 📚 Documentação Adicional

- [Arquitetura Detalhada](docs/ARQUITETURA.md)
- [API Reference](docs/API.md)
- [Guia de Desenvolvimento](docs/DESENVOLVIMENTO.md)
- [Segurança](docs/SEGURANCA.md)

## 🛠️ Tecnologias

- React 18
- Supabase (PostgreSQL, Auth, REST API)
- Cloudflare Workers
- JavaScript/TypeScript
- TailwindCSS (recomendado para UI)

## 📞 Suporte

Para mais informações, consulte a documentação na pasta `docs/`
