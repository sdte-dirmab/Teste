# Guia de Segurança

## Princípios

1. **Defense in Depth**: Múltiplas camadas de proteção
2. **Least Privilege**: Usuários têm apenas permissões necessárias
3. **Validation Everywhere**: Validar entrada em Frontend, Worker e Database
4. **Secure by Default**: Padrões seguros aplicados por defaito

## Autenticação

### Fluxo

```
1. Usuário faz login
   └─> Email + Senha

2. Supabase Auth verifica
   └─> Compara com hash armazenado

3. Se válido:
   └─> Gera JWT token
       └─> Armazenado no localStorage (seguro?)

4. Token enviado em Authorization header
   └─> Authorization: Bearer {token}

5. Worker valida token
   └─> Valida assinatura
   └─> Verifica expiração
```

### Tokens JWT

```javascript
// Header
{
  "alg": "HS256",
  "typ": "JWT"
}

// Payload
{
  "sub": "user_uuid",
  "email": "user@example.com",
  "exp": 1234567890,
  "iat": 1234567890
}

// Signature
HMACSHA256(base64UrlEncode(header) + "." + base64UrlEncode(payload), secret)
```

**Configurações**:
- TTL: 1 hora
- Refresh token: 7 dias
- Revogação: Imediata

### localStorage vs sessionStorage

```javascript
// localStorage - RISCO: XSS pode acessar
localStorage.setItem('token', jwt);

// sessionStorage - Melhor, limpo ao fechar aba
sessionStorage.setItem('token', jwt);

// Ideal: HttpOnly Cookies (requer backend tradicional)
// Set-Cookie: token=...; HttpOnly; Secure; SameSite=Strict
```

## Autorização

### Row Level Security (RLS)

Todas as tabelas têm RLS ativado:

```sql
-- Vendas: usuário vê apenas suas vendas
CREATE POLICY "Vendas: ler proprias" ON vendas
  FOR SELECT USING (usuario_id = auth.uid());

-- Produtos: qualquer um pode ler
CREATE POLICY "Produtos: ler para todos" ON produtos
  FOR SELECT USING (true);

-- Admin: controla tudo
CREATE POLICY "Admin: acesso total" ON vendas
  FOR ALL USING (
    auth.uid() IN (
      SELECT id FROM perfis_usuario WHERE funcao = 'admin'
    )
  );
```

### Funções de Autorização

```javascript
// Frontend
function podeEditar(usuario, recurso) {
  return usuario.id === recurso.usuario_id || usuario.admin;
}

// Worker
async function validarPermissao(userId, acao, recursoId) {
  const user = await getUsuario(userId);
  
  if (user.admin) return true;
  
  const recurso = await getRecurso(recursoId);
  return recurso.usuario_id === userId;
}
```

## Validação

### Frontend

```javascript
function validarVenda(dados) {
  if (!dados.usuario_id) throw new Error('Usuario inválido');
  if (!Array.isArray(dados.itens)) throw new Error('Itens inválidos');
  if (dados.itens.length === 0) throw new Error('Venda vazia');
  
  dados.itens.forEach(item => {
    if (item.quantidade <= 0) throw new Error('Quantidade inválida');
    if (item.preco_unitario < 0) throw new Error('Preço negativo');
  });
}
```

### Worker

```javascript
// Validar sempre, não confie no Frontend
function validarVenda(body) {
  // 1. Tipo
  if (typeof body !== 'object') throw new Error('Payload inválido');
  
  // 2. Campos obrigatórios
  if (!body.usuario_id || typeof body.usuario_id !== 'string') {
    throw new Error('usuario_id obrigatório');
  }
  
  // 3. Itens
  if (!Array.isArray(body.itens)) throw new Error('itens não é array');
  if (body.itens.length === 0) throw new Error('venda vazia');
  
  // 4. Valores numéricos
  body.itens.forEach((item, idx) => {
    if (!Number.isInteger(item.quantidade) || item.quantidade <= 0) {
      throw new Error(`Item ${idx}: quantidade inválida`);
    }
    if (typeof item.preco_unitario !== 'number' || item.preco_unitario < 0) {
      throw new Error(`Item ${idx}: preço inválido`);
    }
  });
  
  return true;
}
```

### Banco de Dados

```sql
-- Constraints no schema
ALTER TABLE vendas
ADD CONSTRAINT valor_positivo CHECK (valor_total > 0);

ALTER TABLE itens_venda
ADD CONSTRAINT quantidade_positiva CHECK (quantidade > 0);

ALTER TABLE itens_venda
ADD CONSTRAINT preco_positivo CHECK (preco_unitario > 0);
```

## Proteção contra Ataques

### SQL Injection

❌ **Nunca fazer isso**:
```javascript
const query = `SELECT * FROM usuarios WHERE email = '${email}'`;
```

✅ **Fazer assim**:
```javascript
// Supabase cuida disso automaticamente
const { data } = await supabase
  .from('usuarios')
  .select()
  .eq('email', email);
```

### XSS (Cross-Site Scripting)

❌ **Risco**:
```jsx
<div dangerlySetInnerHTML={{ __html: userData.descricao }} />
```

✅ **Seguro**:
```jsx
<div>{userData.descricao}</div>
```

### CSRF (Cross-Site Request Forgery)

✅ **Supabase + Workers protegem automaticamente**:
- CORS validado
- Origin verificada
- SameSite cookies

### Rate Limiting

```javascript
// No Worker
const RATE_LIMIT = 100; // requisições
const WINDOW = 60 * 1000; // 1 minuto

async function checkRateLimit(clientId) {
  const key = `rate:${clientId}`;
  const count = await CACHE.get(key) || 0;
  
  if (count >= RATE_LIMIT) {
    throw new Error('Rate limit excedido');
  }
  
  await CACHE.put(key, count + 1, { expirationTtl: 60 });
}
```

## Dados Sensíveis

### Nunca Armazenar

- ❌ Senhas (hash apenas)
- ❌ Tokens em localStorage (sessionStorage é ok)
- ❌ Dados pessoais desnecessários
- ❌ Chaves de API no código

### Armazenar com Segurança

- ✅ Senhas: bcrypt/argon2
- ✅ Tokens: Cache com TTL
- ✅ Chaves: Environment variables (secrets)
- ✅ Dados: Criptografia em repouso

## Checklist de Segurança

- [ ] HTTPS em produção
- [ ] CORS configurado corretamente
- [ ] Validação em todas as entradas
- [ ] RLS ativado no banco
- [ ] Tokens JWT validados
- [ ] Rate limiting implementado
- [ ] Logs monitorados
- [ ] Backups automáticos
- [ ] Dependências atualizadas
- [ ] Secrets em variáveis de ambiente

## Incidentes

### Se houver vazamento de dados

1. **Imediato**: Revogar tokens
2. **Curto prazo**: Trocar API keys
3. **Investigar**: Logs do Worker e Supabase
4. **Comunicar**: Informar usuários afetados
5. **Corrigir**: Fechar brecha de segurança
6. **Prevenir**: Implementar proteção adicional

## Contato de Segurança

Para reportar vulnerabilidades:
- Email: security@seu-dominio.com
- Não usar issues públicas do GitHub
- Aguardar resposta em 48h
