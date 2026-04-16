-- ============================================
-- SETUP DO BANCO DE DADOS - SISTEMA DE VENDAS
-- ============================================

-- 1. TABELA DE PRODUTOS
CREATE TABLE IF NOT EXISTS produtos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  preco DECIMAL(10, 2) NOT NULL,
  estoque_atual INTEGER NOT NULL DEFAULT 0,
  estoque_minimo INTEGER NOT NULL DEFAULT 10,
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- 2. TABELA DE VENDAS
CREATE TABLE IF NOT EXISTS vendas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data TIMESTAMP DEFAULT now(),
  valor_total DECIMAL(10, 2) NOT NULL,
  cliente TEXT,
  usuario_id UUID NOT NULL REFERENCES auth.users(id),
  status TEXT DEFAULT 'concluida' CHECK (status IN ('pendente', 'concluida', 'cancelada')),
  observacoes TEXT,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- 3. TABELA DE ITENS DA VENDA
CREATE TABLE IF NOT EXISTS itens_venda (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  venda_id UUID NOT NULL REFERENCES vendas(id) ON DELETE CASCADE,
  produto_id UUID NOT NULL REFERENCES produtos(id),
  quantidade INTEGER NOT NULL,
  preco_unitario DECIMAL(10, 2) NOT NULL,
  subtotal DECIMAL(10, 2) GENERATED ALWAYS AS (quantidade * preco_unitario) STORED,
  created_at TIMESTAMP DEFAULT now()
);

-- 4. TABELA DE MOVIMENTAÇÕES DE ESTOQUE
CREATE TABLE IF NOT EXISTS movimentacoes_estoque (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  produto_id UUID NOT NULL REFERENCES produtos(id),
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada', 'saida')),
  quantidade INTEGER NOT NULL,
  data TIMESTAMP DEFAULT now(),
  origem TEXT NOT NULL CHECK (origem IN ('venda', 'ajuste', 'compra', 'devolucao')),
  observacoes TEXT,
  usuario_id UUID NOT NULL REFERENCES auth.users(id),
  venda_id UUID REFERENCES vendas(id),
  created_at TIMESTAMP DEFAULT now()
);

-- 5. TABELA DE USUARIOS (PERFIS)
CREATE TABLE IF NOT EXISTS perfis_usuario (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  nome_completo TEXT,
  funcao TEXT CHECK (funcao IN ('admin', 'operador', 'gerente')),
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);

-- ============================================
-- ÍNDICES PARA PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_produtos_ativo ON produtos(ativo);
CREATE INDEX IF NOT EXISTS idx_produtos_estoque_minimo ON produtos(estoque_atual, estoque_minimo);
CREATE INDEX IF NOT EXISTS idx_vendas_data ON vendas(data);
CREATE INDEX IF NOT EXISTS idx_vendas_usuario ON vendas(usuario_id);
CREATE INDEX IF NOT EXISTS idx_itens_venda_venda ON itens_venda(venda_id);
CREATE INDEX IF NOT EXISTS idx_itens_venda_produto ON itens_venda(produto_id);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_produto ON movimentacoes_estoque(produto_id);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_data ON movimentacoes_estoque(data);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Habilitar RLS
ALTER TABLE produtos ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendas ENABLE ROW LEVEL SECURITY;
ALTER TABLE itens_venda ENABLE ROW LEVEL SECURITY;
ALTER TABLE movimentacoes_estoque ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfis_usuario ENABLE ROW LEVEL SECURITY;

-- Policies para Produtos (todos podem ler, apenas admin pode escrever)
CREATE POLICY "Produtos: ler para todos" ON produtos
  FOR SELECT USING (true);

CREATE POLICY "Produtos: escrever apenas admin" ON produtos
  FOR INSERT WITH CHECK (
    auth.uid() IN (
      SELECT id FROM perfis_usuario WHERE funcao = 'admin'
    )
  );

CREATE POLICY "Produtos: atualizar apenas admin" ON produtos
  FOR UPDATE USING (
    auth.uid() IN (
      SELECT id FROM perfis_usuario WHERE funcao = 'admin'
    )
  );

-- Policies para Vendas (operadores veem suas vendas, admin vê todas)
CREATE POLICY "Vendas: ler proprias ou admin" ON vendas
  FOR SELECT USING (
    usuario_id = auth.uid() OR
    auth.uid() IN (
      SELECT id FROM perfis_usuario WHERE funcao = 'admin'
    )
  );

CREATE POLICY "Vendas: criar para usuarios autenticados" ON vendas
  FOR INSERT WITH CHECK (usuario_id = auth.uid());

-- Policies para Itens da Venda
CREATE POLICY "Itens: ler se venda acessivel" ON itens_venda
  FOR SELECT USING (
    venda_id IN (
      SELECT id FROM vendas WHERE usuario_id = auth.uid() OR 
      auth.uid() IN (SELECT id FROM perfis_usuario WHERE funcao = 'admin')
    )
  );

CREATE POLICY "Itens: inserir se venda acessivel" ON itens_venda
  FOR INSERT WITH CHECK (
    venda_id IN (
      SELECT id FROM vendas WHERE usuario_id = auth.uid()
    )
  );

-- Policies para Movimentações
CREATE POLICY "Movimentacoes: ler todas" ON movimentacoes_estoque
  FOR SELECT USING (true);

CREATE POLICY "Movimentacoes: registrar usuarios autenticados" ON movimentacoes_estoque
  FOR INSERT WITH CHECK (usuario_id = auth.uid());

-- Policies para Perfis
CREATE POLICY "Perfis: ler todos" ON perfis_usuario
  FOR SELECT USING (true);

CREATE POLICY "Perfis: admin controla perfis" ON perfis_usuario
  FOR UPDATE USING (
    auth.uid() IN (
      SELECT id FROM perfis_usuario WHERE funcao = 'admin'
    )
  );

-- ============================================
-- TRIGGERS PARA ATUALIZAR TIMESTAMPS
-- ============================================

CREATE OR REPLACE FUNCTION atualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_atualizar_timestamp_produtos
BEFORE UPDATE ON produtos
FOR EACH ROW
EXECUTE FUNCTION atualizar_timestamp();

CREATE TRIGGER trigger_atualizar_timestamp_vendas
BEFORE UPDATE ON vendas
FOR EACH ROW
EXECUTE FUNCTION atualizar_timestamp();

CREATE TRIGGER trigger_atualizar_timestamp_perfis
BEFORE UPDATE ON perfis_usuario
FOR EACH ROW
EXECUTE FUNCTION atualizar_timestamp();

-- ============================================
-- DADOS DE EXEMPLO (OPCIONAL)
-- ============================================

-- Inserir produtos de exemplo
INSERT INTO produtos (nome, descricao, preco, estoque_atual, estoque_minimo) VALUES
('Notebook Dell', 'Notebook Dell Inspiron 15', 3500.00, 5, 2),
('Mouse Logitech', 'Mouse sem fio 2.4GHz', 89.90, 20, 10),
('Teclado Mecânico', 'Teclado RGB Switches Azuis', 450.00, 8, 3),
('Monitor LG 24"', 'Monitor Full HD 24 polegadas', 899.00, 3, 1),
('Webcam HD', 'Webcam 1080p com microfone', 199.90, 15, 5)
ON CONFLICT DO NOTHING;

-- ============================================
-- VIEWS ÚTEIS
-- ============================================

-- View: Produtos com Alerta de Estoque
CREATE OR REPLACE VIEW produtos_estoque_baixo AS
SELECT 
  id,
  nome,
  estoque_atual,
  estoque_minimo,
  (estoque_minimo - estoque_atual) as quantidade_necessaria
FROM produtos
WHERE estoque_atual <= estoque_minimo AND ativo = true
ORDER BY quantidade_necessaria DESC;

-- View: Resumo de Vendas Diárias
CREATE OR REPLACE VIEW vendas_diarias AS
SELECT 
  DATE(data) as data,
  COUNT(*) as quantidade_vendas,
  SUM(valor_total) as total_vendido,
  AVG(valor_total) as ticket_medio
FROM vendas
WHERE status = 'concluida'
GROUP BY DATE(data)
ORDER BY data DESC;

-- View: Movimento de Estoque por Produto
CREATE OR REPLACE VIEW movimento_estoque_resumo AS
SELECT 
  p.id,
  p.nome,
  SUM(CASE WHEN me.tipo = 'entrada' THEN me.quantidade ELSE 0 END) as total_entradas,
  SUM(CASE WHEN me.tipo = 'saida' THEN me.quantidade ELSE 0 END) as total_saidas,
  p.estoque_atual
FROM produtos p
LEFT JOIN movimentacoes_estoque me ON p.id = me.produto_id
GROUP BY p.id, p.nome, p.estoque_atual;

-- ============================================
-- FUNÇÕES ÚTEIS
-- ============================================

-- Função: Buscar produtos com estoque baixo
CREATE OR REPLACE FUNCTION get_produtos_estoque_baixo()
RETURNS TABLE(id UUID, nome TEXT, estoque INTEGER, minimo INTEGER) AS $$
BEGIN
  RETURN QUERY
  SELECT p.id, p.nome, p.estoque_atual, p.estoque_minimo
  FROM produtos p
  WHERE p.estoque_atual <= p.estoque_minimo AND p.ativo = true
  ORDER BY p.estoque_atual ASC;
END;
$$ LANGUAGE plpgsql;

-- Função: Total de vendas de um dia
CREATE OR REPLACE FUNCTION get_total_vendas_dia(data_filtro DATE)
RETURNS DECIMAL AS $$
DECLARE
  total DECIMAL;
BEGIN
  SELECT SUM(valor_total) INTO total
  FROM vendas
  WHERE DATE(data) = data_filtro AND status = 'concluida';
  RETURN COALESCE(total, 0);
END;
$$ LANGUAGE plpgsql;

COMMIT;
