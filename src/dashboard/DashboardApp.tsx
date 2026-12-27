import { useEffect, useRef, useState } from 'react';
import { bloquearDashboard } from './acesso';
import { useTransmissaoTela } from './useTransmissaoTela';

type Pagina = 'inicio' | 'transmissao';

const PROVAS = [
  {
    href: 'cypress-test/',
    titulo: 'Simulador Cypress',
    descricao: '20 questões práticas com sintaxe estilo Cypress.',
    icone: '🧪',
  },
  {
    href: 'cucumber-test/',
    titulo: 'Simulador Cucumber',
    descricao: 'Questões no modelo Java/Cucumber/Selenium com Page Object.',
    icone: '🥒',
  },
  {
    href: 'java-test/',
    titulo: 'Simulador Java Pleno',
    descricao: 'Questões de Java com coleções, streams e SQL.',
    icone: '☕',
  },
];

function anexarStream(video: HTMLVideoElement | null, stream: MediaStream | null) {
  if (!video) return;
  video.srcObject = stream;
  if (stream) void video.play().catch(() => undefined);
}

export function DashboardApp({ onSair }: { onSair: () => void }) {
  const [pagina, setPagina] = useState<Pagina>('transmissao');
  const [menuAberto, setMenuAberto] = useState(false);
  const videoLocalRef = useRef<HTMLVideoElement>(null);
  const videoRemotoRef = useRef<HTMLVideoElement>(null);
  const transmissao = useTransmissaoTela();
  const base = import.meta.env.BASE_URL;

  useEffect(() => {
    anexarStream(videoLocalRef.current, transmissao.streamLocal);
  }, [transmissao.streamLocal, transmissao.status, pagina]);

  useEffect(() => {
    anexarStream(videoRemotoRef.current, transmissao.streamRemoto);
  }, [transmissao.streamRemoto, transmissao.status, pagina]);

  const titulo = pagina === 'inicio' ? 'Início' : 'Transmissão de tela';

  function irPara(proxima: Pagina) {
    setPagina(proxima);
    setMenuAberto(false);
  }

  function sair() {
    bloquearDashboard();
    onSair();
  }

  return (
    <div className="app-wrapper dashboard-shell">
      {menuAberto && <div className="sidebar-overlay" onClick={() => setMenuAberto(false)} />}

      <aside className={`app-sidebar${menuAberto ? ' open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-badge">📡</div>
          <div>
            <div className="logo-title">Dashboard</div>
            <div className="logo-sub">Avaliação + transmissão</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div
            className={`nav-item${pagina === 'inicio' ? ' active' : ''}`}
            onClick={() => irPara('inicio')}
          >
            <span className="nav-icon">🏠</span>
            Início
          </div>
          <div
            className={`nav-item${pagina === 'transmissao' ? ' active' : ''}`}
            onClick={() => irPara('transmissao')}
          >
            <span className="nav-icon">🖥️</span>
            Transmissão de tela
            {transmissao.status === 'assistindo' || transmissao.status === 'transmitindo' ? (
              <span className="nav-badge">AO VIVO</span>
            ) : null}
          </div>
        </nav>

        <div className="sidebar-user">
          <div className="user-info">
            <div className="user-nome">Sessão do dashboard</div>
            <div className="user-email">Acesso protegido por senha</div>
          </div>
          <button data-testid="btn-sair-dashboard" title="Sair" className="btn-icon" onClick={sair}>
            🚪
          </button>
        </div>
      </aside>

      <main className="app-main">
        <header className="app-header">
          <div className="app-header-left">
            <button className="hamburger-btn" onClick={() => setMenuAberto((aberto) => !aberto)} aria-label="Abrir menu">
              ☰
            </button>
            <div className="app-header-title">{titulo}</div>
          </div>
        </header>

        <div className="app-content-area">
          {pagina === 'inicio' && (
            <section className="dashboard-inicio">
              <p className="dashboard-lead">
                Atalhos das provas que já existem no projeto. A transmissão de tela fica no menu ao lado:
                quem abrir este dashboard vê o que estiver sendo compartilhado.
              </p>
              <div className="dashboard-provas">
                {PROVAS.map((prova) => (
                  <a key={prova.href} className="dashboard-prova-card" href={`${base}${prova.href}`}>
                    <span className="dashboard-prova-icone">{prova.icone}</span>
                    <strong>{prova.titulo}</strong>
                    <span>{prova.descricao}</span>
                  </a>
                ))}
              </div>
            </section>
          )}

          {pagina === 'transmissao' && (
            <section className="transmissao-painel">
              <div className="transmissao-toolbar">
                <div>
                  <div className={`transmissao-status transmissao-status-${transmissao.status}`}>
                    {rotuloStatus(transmissao.status)}
                  </div>
                  <p className="transmissao-ajuda">
                    Clique em Transmitir tela e, no seletor do navegador, escolha Tela inteira e o
                    monitor que deseja compartilhar. Quem entrar depois assiste automaticamente. Só
                    uma transmissão por vez.
                  </p>
                </div>
                <div className="transmissao-acoes">
                  {transmissao.status === 'transmitindo' ? (
                    <button className="btn-danger" onClick={transmissao.pararTransmissao}>
                      Parar transmissão
                    </button>
                  ) : (
                    <button
                      className="btn-primary"
                      onClick={() => void transmissao.transmitirTela()}
                      disabled={!transmissao.podeTransmitir}
                    >
                      Transmitir tela
                    </button>
                  )}
                </div>
              </div>

              {transmissao.erro && <p className="transmissao-erro">{transmissao.erro}</p>}
              {transmissao.aviso && <p className="transmissao-aviso">{transmissao.aviso}</p>}

              <div className="transmissao-palco">
                {transmissao.status === 'transmitindo' && (
                  <>
                    <video
                      ref={(elemento) => {
                        videoLocalRef.current = elemento;
                        anexarStream(elemento, transmissao.streamLocal);
                      }}
                      className="transmissao-video"
                      autoPlay
                      muted
                      playsInline
                    />
                    <div className="transmissao-legenda">
                      Você está transmitindo
                      {transmissao.espectadores > 0
                        ? ` · ${transmissao.espectadores} ${transmissao.espectadores === 1 ? 'espectador' : 'espectadores'}`
                        : ' · aguardando alguém entrar'}
                    </div>
                  </>
                )}

                {transmissao.status === 'assistindo' && (
                  <>
                    <video
                      ref={(elemento) => {
                        videoRemotoRef.current = elemento;
                        anexarStream(elemento, transmissao.streamRemoto);
                      }}
                      className="transmissao-video"
                      autoPlay
                      muted
                      playsInline
                    />
                    <div className="transmissao-legenda">Assistindo à transmissão ao vivo</div>
                  </>
                )}

                {transmissao.status !== 'transmitindo' && transmissao.status !== 'assistindo' && (
                  <div className="transmissao-vazia">
                    <div className="empty-icon">🖥️</div>
                    <p>
                      {transmissao.status === 'conectando'
                        ? 'Conectando à sala…'
                        : transmissao.salaOcupada
                          ? 'Há uma transmissão em andamento. Conectando ao vídeo…'
                          : 'Ninguém está transmitindo agora. Clique em Transmitir tela para começar.'}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

function rotuloStatus(status: ReturnType<typeof useTransmissaoTela>['status']): string {
  switch (status) {
    case 'conectando':
      return 'Conectando';
    case 'aguardando':
      return 'Aguardando transmissão';
    case 'assistindo':
      return 'Ao vivo';
    case 'transmitindo':
      return 'Transmitindo';
    case 'erro':
      return 'Reconectando';
  }
}
