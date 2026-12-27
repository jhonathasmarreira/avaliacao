import { useState, type FormEvent } from 'react';
import { liberarDashboard, senhaDashboardValida } from './acesso';

export function SenhaDashboard({ onLiberar }: { onLiberar: () => void }) {
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!senhaDashboardValida(senha)) {
      setErro('Senha incorreta.');
      return;
    }
    liberarDashboard();
    onLiberar();
  }

  return (
    <div className="id-wrapper">
      <div className="id-card">
        <div className="id-header">
          <div className="id-logo">🔒</div>
          <h1>Dashboard</h1>
          <p>Digite a senha para acessar o painel e a transmissão de tela.</p>
        </div>

        <form onSubmit={enviar}>
          <div className="field">
            <label htmlFor="senha-dashboard">Senha</label>
            <input
              id="senha-dashboard"
              data-testid="input-senha-dashboard"
              type="password"
              autoComplete="current-password"
              value={senha}
              onChange={(e) => {
                setSenha(e.target.value);
                setErro(null);
              }}
              placeholder="Senha de acesso"
            />
            {erro && (
              <p data-testid="erro-senha-dashboard" className="error">
                {erro}
              </p>
            )}
          </div>

          <button type="submit" data-testid="btn-entrar-dashboard" className="btn-primary btn-block">
            Entrar
          </button>
        </form>
      </div>
    </div>
  );
}
