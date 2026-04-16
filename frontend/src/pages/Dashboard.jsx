import React, { useState, useEffect } from 'react';

export default function Dashboard({ user, supabase }) {
  const [stats, setStats] = useState({
    vendas_hoje: 0,
    total_hoje: 0,
    estoque_baixo: 0,
    produtos_total: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    carregarEstatisticas();
  }, []);

  const carregarEstatisticas = async () => {
    try {
      // Buscar vendas de hoje
      const hoje = new Date().toISOString().split('T')[0];
      
      const { data: vendas } = await supabase
        .from('vendas')
        .select('valor_total')
        .gte('data', `${hoje}T00:00:00`)
        .lte('data', `${hoje}T23:59:59`);

      const { data: produtos } = await supabase
        .from('produtos')
        .select('*');

      const { data: estoque_baixo } = await supabase
        .from('produtos')
        .select('*')
        .lte('estoque_atual', supabase.rpc('get_estoque_minimo'));

      setStats({
        vendas_hoje: vendas?.length || 0,
        total_hoje: vendas?.reduce((sum, v) => sum + v.valor_total, 0) || 0,
        estoque_baixo: estoque_baixo?.length || 0,
        produtos_total: produtos?.length || 0,
      });
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Carregando dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <div className="header">
        <h1>Dashboard</h1>
        <p>Bem-vindo, {user.email}</p>
      </div>

      <div className="dashboard-grid">
        <div className="stat-card">
          <h3>Vendas Hoje</h3>
          <div className="value">{stats.vendas_hoje}</div>
        </div>

        <div className="stat-card">
          <h3>Total de Vendas</h3>
          <div className="value">R$ {stats.total_hoje.toFixed(2)}</div>
        </div>

        <div className="stat-card">
          <h3>Estoque Baixo</h3>
          <div className="value" style={{ color: stats.estoque_baixo > 0 ? '#e74c3c' : '#27ae60' }}>
            {stats.estoque_baixo}
          </div>
        </div>

        <div className="stat-card">
          <h3>Total de Produtos</h3>
          <div className="value">{stats.produtos_total}</div>
        </div>
      </div>

      <div className="card">
        <h2>Ações Rápidas</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
          <a href="/vendas" className="button button-primary">Nova Venda</a>
          <a href="/estoque" className="button button-primary">Gerenciar Estoque</a>
          <a href="/relatorios" className="button button-primary">Relatórios</a>
        </div>
      </div>
    </div>
  );
}
