import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { createClient } from '@supabase/supabase-js';
import './App.css';

// Importar componentes
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import TelaVendas from './pages/TelaVendas';
import GestaoEstoque from './pages/GestaoEstoque';
import Relatorios from './pages/Relatorios';

// Inicializar Supabase
const supabase = createClient(
  process.env.REACT_APP_SUPABASE_URL,
  process.env.REACT_APP_SUPABASE_ANON_KEY
);

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verificar sessão
    supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return <div className="loading">Carregando...</div>;
  }

  return (
    <Router>
      <div className="app">
        {user ? (
          <Routes>
            <Route path="/" element={<Dashboard user={user} supabase={supabase} />} />
            <Route path="/vendas" element={<TelaVendas user={user} supabase={supabase} />} />
            <Route path="/estoque" element={<GestaoEstoque user={user} supabase={supabase} />} />
            <Route path="/relatorios" element={<Relatorios user={user} supabase={supabase} />} />
          </Routes>
        ) : (
          <Login supabase={supabase} />
        )}
      </div>
    </Router>
  );
}

export default App;
