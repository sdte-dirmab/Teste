/**
 * Sistema de Gestão de Vendas - Cloudflare Worker
 * API Backend para intermediação entre Frontend e Supabase
 */

export default {
  async fetch(request, env, ctx) {
    // CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      });
    }

    try {
      const url = new URL(request.url);
      const path = url.pathname;

      // Roteamento
      if (path === '/api/vendas' && request.method === 'POST') {
        return handleCreateVenda(request, env);
      }
      
      if (path === '/api/vendas' && request.method === 'GET') {
        return handleGetVendas(request, env);
      }

      if (path.match(/^\/api\/vendas\/\w+$/) && request.method === 'GET') {
        const vendaId = path.split('/').pop();
        return handleGetVenda(vendaId, env);
      }

      if (path === '/api/produtos' && request.method === 'GET') {
        return handleGetProdutos(request, env);
      }

      if (path === '/api/estoque/alerta' && request.method === 'GET') {
        return handleGetEstoqueAlerta(env);
      }

      if (path === '/api/health' && request.method === 'GET') {
        return new Response(JSON.stringify({ status: 'ok' }), {
          headers: { 'Content-Type': 'application/json' }
        });
      }

      return new Response(JSON.stringify({ error: 'Rota não encontrada' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });

    } catch (error) {
      console.error('Erro:', error);
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
};

/**
 * Criar nova venda
 */
async function handleCreateVenda(request, env) {
  const body = await request.json();
  
  // Validações
  if (!body.usuario_id) {
    return new Response(JSON.stringify({ error: 'usuario_id obrigatório' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  if (!Array.isArray(body.itens) || body.itens.length === 0) {
    return new Response(JSON.stringify({ error: 'itens vazio' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    // 1. Criar venda
    const vendaResponse = await supabaseFetch(
      `${env.SUPABASE_URL}/rest/v1/vendas`,
      {
        method: 'POST',
        headers: getSupabaseHeaders(env),
        body: JSON.stringify({
          usuario_id: body.usuario_id,
          valor_total: body.valor_total || 0,
          cliente: body.cliente || null,
          status: 'concluida'
        })
      }
    );

    if (!vendaResponse.ok) {
      throw new Error('Erro ao criar venda');
    }

    const venda = await vendaResponse.json();
    const vendaId = venda[0].id;

    // 2. Inserir itens da venda
    for (const item of body.itens) {
      await supabaseFetch(
        `${env.SUPABASE_URL}/rest/v1/itens_venda`,
        {
          method: 'POST',
          headers: getSupabaseHeaders(env),
          body: JSON.stringify({
            venda_id: vendaId,
            produto_id: item.produto_id,
            quantidade: item.quantidade,
            preco_unitario: item.preco_unitario
          })
        }
      );

      // 3. Atualizar estoque (subtrair)
      const produtoRes = await supabaseFetch(
        `${env.SUPABASE_URL}/rest/v1/produtos?id=eq.${item.produto_id}&select=estoque_atual`,
        {
          headers: getSupabaseHeaders(env)
        }
      );

      const produto = await produtoRes.json();
      const novoEstoque = produto[0].estoque_atual - item.quantidade;

      await supabaseFetch(
        `${env.SUPABASE_URL}/rest/v1/produtos?id=eq.${item.produto_id}`,
        {
          method: 'PATCH',
          headers: getSupabaseHeaders(env),
          body: JSON.stringify({ estoque_atual: novoEstoque })
        }
      );

      // 4. Registrar movimentação
      await supabaseFetch(
        `${env.SUPABASE_URL}/rest/v1/movimentacoes_estoque`,
        {
          method: 'POST',
          headers: getSupabaseHeaders(env),
          body: JSON.stringify({
            produto_id: item.produto_id,
            tipo: 'saida',
            quantidade: item.quantidade,
            origem: 'venda',
            usuario_id: body.usuario_id,
            venda_id: vendaId
          })
        }
      );
    }

    return new Response(JSON.stringify({
      success: true,
      venda_id: vendaId,
      message: 'Venda registrada com sucesso'
    }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Buscar todas as vendas
 */
async function handleGetVendas(request, env) {
  try {
    const response = await supabaseFetch(
      `${env.SUPABASE_URL}/rest/v1/vendas?order=data.desc&limit=100`,
      { headers: getSupabaseHeaders(env) }
    );

    const vendas = await response.json();
    return new Response(JSON.stringify(vendas), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Buscar venda específica
 */
async function handleGetVenda(vendaId, env) {
  try {
    const response = await supabaseFetch(
      `${env.SUPABASE_URL}/rest/v1/vendas?id=eq.${vendaId}`,
      { headers: getSupabaseHeaders(env) }
    );

    const venda = await response.json();
    if (venda.length === 0) {
      return new Response(JSON.stringify({ error: 'Venda não encontrada' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Buscar itens
    const itensRes = await supabaseFetch(
      `${env.SUPABASE_URL}/rest/v1/itens_venda?venda_id=eq.${vendaId}`,
      { headers: getSupabaseHeaders(env) }
    );

    const itens = await itensRes.json();

    return new Response(JSON.stringify({ ...venda[0], itens }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Buscar produtos
 */
async function handleGetProdutos(request, env) {
  try {
    const url = new URL(request.url);
    const ativo = url.searchParams.get('ativo') ?? 'true';

    const response = await supabaseFetch(
      `${env.SUPABASE_URL}/rest/v1/produtos?ativo=eq.${ativo}&select=*&order=nome.asc`,
      { headers: getSupabaseHeaders(env) }
    );

    const produtos = await response.json();
    return new Response(JSON.stringify(produtos), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Buscar produtos com estoque alerta
 */
async function handleGetEstoqueAlerta(env) {
  try {
    const response = await supabaseFetch(
      `${env.SUPABASE_URL}/rest/v1/rpc/get_produtos_estoque_baixo`,
      { headers: getSupabaseHeaders(env) }
    );

    const produtos = await response.json();
    return new Response(JSON.stringify(produtos), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Helper: Headers padrão para Supabase
 */
function getSupabaseHeaders(env) {
  return {
    'Authorization': `Bearer ${env.SUPABASE_API_KEY}`,
    'apikey': env.SUPABASE_API_KEY,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  };
}

/**
 * Helper: Fetch com retry
 */
async function supabaseFetch(url, options = {}) {
  const maxRetries = 3;
  let lastError;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fetch(url, options);
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }

  throw lastError;
}
