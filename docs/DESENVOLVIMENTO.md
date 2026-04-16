# Guia de Desenvolvimento

## Ambiente de Desenvolvimento

### Pré-requisitos

- Node.js 18+
- npm ou yarn
- Git
- Conta Supabase (gratuita)
- Conta Cloudflare (gratuita)

### Setup Inicial

#### 1. Clonar o repositório

```bash
git clone seu-repositorio
cd seu-repositorio
```

#### 2. Configurar Supabase

1. Ir para [supabase.com](https://supabase.com) e criar projeto
2. Copiar credenciais (URL e API Key)
3. Executar SQL em `supabase/setup.sql`
4. Criar usuários de teste

#### 3. Configurar Worker

```bash
npm install -g @cloudflare/wrangler

cd worker
wrangler login
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_API_KEY
```

#### 4. Configurar Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
# Editar .env.local com suas credenciais
npm start
```

Acesso: http://localhost:3000

## Estrutura de Pastas

```
projeto/
├── frontend/                # React app
│   ├── public/
│   ├── src/
│   │   ├── pages/          # Componentes de página
│   │   ├── components/     # Componentes reutilizáveis
│   │   ├── services/       # Lógica de API
│   │   ├── App.jsx
│   │   └── index.js
│   └── package.json
├── worker/                  # Cloudflare Worker
│   ├── src/
│   │   └── index.js        # Entrada principal
│   └── wrangler.toml
├── supabase/               # Banco de dados
│   └── setup.sql           # Schema SQL
├── docs/                   # Documentação
│   ├── ARQUITETURA.md
│   ├── API.md
│   ├── SEGURANCA.md
│   └── DESENVOLVIMENTO.md
└── README.md
```

## Workflow de Desenvolvimento

### 1. Feature Branch

```bash
git checkout -b feature/nome-da-feature
```

### 2. Fazer Mudanças

```bash
# Fazer edições...
git add .
git commit -m "feat: descricao clara"
```

### 3. Push e Pull Request

```bash
git push origin feature/nome-da-feature
# Abrir PR no GitHub
```

### 4. Deploy

#### Frontend

```bash
cd frontend
npm run build
# Deploy para Cloudflare Pages ou GitHub Pages
```

#### Worker

```bash
cd worker
wrangler deploy --env production
```

#### Database

```bash
# Supabase cuida de migrations
# Via UI ou CLI:
supabase db push
```

## Convenções de Código

### JavaScript/React

```javascript
// ✅ Componentes com nomes maiúsculos
function MeuComponente() {
  return <div>Conteúdo</div>;
}

// ✅ Nomes descritivos
const [isLoading, setIsLoading] = useState(false);

// ✅ Funções com nomes claros
async function criarVenda(dados) {
  // implementação
}

// ❌ Evitar
function myComponent() { }
const [l, setL] = useState(false);
function fn() { }
```

### SQL

```sql
-- ✅ Nomes em minúsculas com underscore
CREATE TABLE usuarios_perfis (
  id UUID PRIMARY KEY,
  usuario_id UUID NOT NULL,
  perfil_nome TEXT NOT NULL
);

-- ✅ Comentários úteis
CREATE TABLE vendas (
  id UUID PRIMARY KEY,
  -- Valor total da venda em reais
  valor_total DECIMAL(10, 2) NOT NULL
);

-- ❌ Evitar
CREATE TABLE UserProfiles (
  Id VARCHAR(36)
);
```

### Git Commits

```
feat: adiciona validação de estoque
fix: corrige cálculo de desconto
docs: atualiza README
style: formata código com Prettier
refactor: simplifica lógica de autenticação
test: adiciona testes de API
chore: atualiza dependências
```

## Testing

### Testes Unitários (Frontend)

```bash
cd frontend
npm test
```

```javascript
// exemplo.test.js
import { render, screen } from '@testing-library/react';
import MeuComponente from './MeuComponente';

test('renderiza corretamente', () => {
  render(<MeuComponente />);
  expect(screen.getByText('Texto')).toBeInTheDocument();
});
```

### Testes de API (Worker)

```javascript
// Usar Wrangler para testar localmente
wrangler dev

// Fazer requests de teste
curl http://localhost:8787/api/health
```

## Debug

### Frontend

```javascript
// Usar React DevTools
// chrome://extensions/ → React DevTools

// Console logs
console.log('Debug:', variavel);
console.table(array_de_dados);
```

### Worker

```javascript
// Logs no terminal
console.log('Debug:', data);

// Via Cloudflare Dashboard
// https://dash.cloudflare.com/
```

### Database

```sql
-- Ver logs no Supabase
-- Dashboard → Logs

-- Testar queries diretamente
SELECT * FROM vendas WHERE DATE(data) = '2024-01-15';
```

## Performance

### Frontend

```javascript
// ✅ Usar React.memo para componentes que não mudam
const MeuComponente = React.memo(function({prop}) {
  return <div>{prop}</div>;
});

// ✅ Lazy loading
const Dashboard = React.lazy(() => import('./pages/Dashboard'));

// ❌ Evitar
function MeuComponente({prop}) {
  const [data, setData] = useState([]);
  // Atualiza mesmo sem mudanças
}
```

### Worker

```javascript
// ✅ Cache para GETs
if (request.method === 'GET') {
  return new Response(data, {
    headers: {
      'Cache-Control': 'max-age=300' // 5 minutos
    }
  });
}

// ✅ Validar antes de processar
if (!validarDados(body)) {
  return new Response('Inválido', { status: 400 });
}
```

### Database

```sql
-- ✅ Usar índices
CREATE INDEX idx_vendas_data ON vendas(data);

-- ✅ Limitar resultados
SELECT * FROM vendas LIMIT 100;

-- ❌ Evitar
SELECT * FROM vendas JOIN itens_venda...
```

## Troubleshooting

### Problema: "Token inválido"

```javascript
// Verificar token no localStorage
console.log(localStorage.getItem('token'));

// Fazer login novamente
// Clear storage: localStorage.clear()
```

### Problema: "Estoque negativo"

```sql
-- Verificar movimentações
SELECT * FROM movimentacoes_estoque WHERE produto_id = '...';

-- Reverter movimentação se necessário
UPDATE produtos SET estoque_atual = 10 WHERE id = '...';
```

### Problema: "Rate limit excedido"

```javascript
// Adicionar delay entre requisições
await new Promise(resolve => setTimeout(resolve, 1000));

// Ou implementar fila
```

## Recursos Úteis

- [React Docs](https://react.dev)
- [Supabase Docs](https://supabase.com/docs)
- [Cloudflare Workers](https://workers.cloudflare.com)
- [MDN Web Docs](https://developer.mozilla.org)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)

## Perguntas Frequentes

**P: Como adicionar um novo campo à tabela?**
R: Criar migration no Supabase ou executar ALTER TABLE diretamente.

**P: Como testar o Worker localmente?**
R: Usar `wrangler dev` e fazer requisições.

**P: Como resetar o banco de dados?**
R: No Supabase Dashboard, há opção de reset.

**P: Como fazer deploy?**
R: Seguir a seção "Workflow de Desenvolvimento".
