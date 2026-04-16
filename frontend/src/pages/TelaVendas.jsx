import React, { useState, useEffect } from 'react';

export default function TelaVendas({ user, supabase }) {
  const [produtos, setProdutos] = useState([]);
  const [itens, setItens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [cliente, setCliente] = useState('');

  useEffect(() => {
    carregarProdutos();
  }, []);

  const carregarProdutos = async () => {
    try {
      const { data } = await supabase
        .from('produtos')
        .select('*')
        .eq('ativo', true)
        .order('nome');

      setProdutos(data || []);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    } finally {
      setLoading(false);
    }
  };

  const adicionarItem = (produto) => {
    const itemExistente = itens.find(i => i.produto_id === produto.id);
    
    if (itemExistente) {
      setItens(itens.map(i =>
        i.produto_id === produto.id
          ? { ...i, quantidade: i.quantidade + 1 }
          : i
      ));
    } else {
      setItens([...itens, {
        produto_id: produto.id,
        nome: produto.nome,
        quantidade: 1,
        preco_unitario: produto.preco,
        subtotal: produto.preco,
      }]);
    }
  };

  const removerItem = (produtoId) => {
    setItens(itens.filter(i => i.produto_id !== produtoId));
  };

  const atualizarQuantidade = (produtoId, quantidade) => {
    if (quantidade <= 0) {
      removerItem(produtoId);
    } else {
      setItens(itens.map(i =>
        i.produto_id === produtoId
          ? { ...i, quantidade, subtotal: quantidade * i.preco_unitario }
          : i
      ));
    }
  };

  const calcularTotal = () => {
    return itens.reduce((sum, item) => sum + item.subtotal, 0);
  };

  const finalizarVenda = async () => {
    if (itens.length === 0) {
      alert('Adicione itens à venda');
      return;
    }

    setSalvando(true);
    try {
      // Chamar API via Worker
      const response = await fetch(
        `${process.env.REACT_APP_WORKER_URL}/api/vendas`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            usuario_id: user.id,
            valor_total: calcularTotal(),
            cliente: cliente || null,
            itens: itens.map(i => ({
              produto_id: i.produto_id,
              quantidade: i.quantidade,
              preco_unitario: i.preco_unitario,
            })),
          }),
        }
      );

      if (response.ok) {
        alert('Venda registrada com sucesso!');
        setItens([]);
        setCliente('');
        carregarProdutos();
      } else {
        alert('Erro ao registrar venda');
      }
    } catch (error) {
      console.error('Erro:', error);
      alert('Erro ao registrar venda: ' + error.message);
    } finally {
      setSalvando(false);
    }
  };

  if (loading) {
    return <div className="loading">Carregando produtos...</div>;
  }

  return (
    <div className="tela-vendas">
      <div className="header">
        <h1>Ponto de Venda (PDV)</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        {/* Produtos */}
        <div>
          <div className="card">
            <h2>Produtos</h2>
            <div className="form-group">
              <input
                type="text"
                placeholder="Buscar produto..."
                onChange={(e) => {
                  // Implementar busca futura
                }}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' }}>
              {produtos.map(produto => (
                <div
                  key={produto.id}
                  className="produto-card"
                  onClick={() => adicionarItem(produto)}
                  style={{
                    border: '1px solid #ddd',
                    padding: '10px',
                    borderRadius: '5px',
                    cursor: 'pointer',
                    textAlign: 'center',
                  }}
                >
                  <strong>{produto.nome}</strong>
                  <p>R$ {produto.preco.toFixed(2)}</p>
                  <small>Est: {produto.estoque_atual}</small>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Carrinho */}
        <div>
          <div className="card">
            <h2>Carrinho</h2>

            <div className="form-group">
              <label>Cliente (opcional)</label>
              <input
                type="text"
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                placeholder="Nome do cliente"
              />
            </div>

            <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '10px' }}>
              {itens.length === 0 ? (
                <p style={{ textAlign: 'center', color: '#999' }}>Nenhum item</p>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Produto</th>
                      <th>Qtd</th>
                      <th>Subtotal</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {itens.map(item => (
                      <tr key={item.produto_id}>
                        <td>{item.nome}</td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            value={item.quantidade}
                            onChange={(e) =>
                              atualizarQuantidade(item.produto_id, parseInt(e.target.value))
                            }
                            style={{ width: '50px' }}
                          />
                        </td>
                        <td>R$ {item.subtotal.toFixed(2)}</td>
                        <td>
                          <button
                            className="button button-danger"
                            onClick={() => removerItem(item.produto_id)}
                            style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div style={{ borderTop: '1px solid #ddd', paddingTop: '10px', marginBottom: '10px' }}>
              <strong>Total: R$ {calcularTotal().toFixed(2)}</strong>
            </div>

            <button
              className="button button-success"
              onClick={finalizarVenda}
              disabled={itens.length === 0 || salvando}
              style={{ width: '100%' }}
            >
              {salvando ? 'Finalizando...' : 'Finalizar Venda'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
