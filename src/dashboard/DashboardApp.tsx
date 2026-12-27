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
  const [menuOculto, setMenuOculto] = useState(false);
  const [telaCheia, setTelaCheia] = useState(false);
  const [menuEstreito, setMenuEstreito] = useState(() => window.matchMedia('(max-width: 780px)').matches);
  const videoLocalRef = useRef<HTMLVideoElement>(null);
  const videoRemotoRef = useRef<HTMLVideoElement>(null);
  const palcoRef = useRef<HTMLDivElement>(null);
  const transmissao = useTransmissaoTela();
  const base = import.meta.env.BASE_URL;

  useEffect(() => {
    function sincronizarTelaCheia() {
      if (document.fullscreenElement === palcoRef.current) setTelaCheia(true);
    }
    document.addEventListener('fullscreenchange', sincronizarTelaCheia);
    return () => document.removeEventListener('fullscreenchange', sincronizarTelaCheia);
  }, []);

  useEffect(() => {
    function sairComEsc(e: KeyboardEvent) {
      if (e.key === 'Escape' && telaCheia && !document.fullscreenElement) {
        setTelaCheia(false);
      }
    }
    window.addEventListener('keydown', sairComEsc);
    return () => window.removeEventListener('keydown', sairComEsc);
  }, [telaCheia]);

  useEffect(() => {
    const consulta = window.matchMedia('(max-width: 780px)');
    function atualizar() {
      setMenuEstreito(consulta.matches);
    }
    consulta.addEventListener('change', atualizar);
    return () => consulta.removeEventListener('change', atualizar);
  }, []);

  useEffect(() => {
    anexarStream(videoLocalRef.current, transmissao.streamLocal);
  }, [transmissao.streamLocal, transmissao.status, pagina]);

  useEffect(() => {
    anexarStream(videoRemotoRef.current, transmissao.streamRemoto);
  }, [transmissao.streamRemoto, transmissao.status, pagina]);

  const titulo = pagina === 'inicio' ? 'Início' : 'Transmissão de tela';
  const menuLateralVisivel = menuEstreito ? menuAberto : !menuOculto;

  function irPara(proxima: Pagina) {
    setPagina(proxima);
    setMenuAberto(false);
  }

  function sair() {
    bloquearDashboard();
    onSair();
  }

  function alternarMenuLateral() {
    if (window.matchMedia('(max-width: 780px)').matches) {
      setMenuAberto((aberto) => !aberto);
      return;
    }
    setMenuOculto((oculto) => !oculto);
  }

  async function alternarTelaCheia() {
    const palco = palcoRef.current;
    if (!palco) return;

    if (telaCheia) {
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => undefined);
      }
      setTelaCheia(false);
      return;
    }

    setTelaCheia(true);
    try {
      await palco.requestFullscreen();
    } catch {
      // O modo expandido já cobre a janela quando o navegador bloqueia a API.
    }
  }

  return (
    <div className={`app-wrapper dashboard-shell${menuOculto ? ' menu-oculto' : ''}${telaCheia ? ' tela-cheia-ativa' : ''}`}>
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
            <button className="hamburger-btn" onClick={alternarMenuLateral} aria-label="Abrir menu">
              ☰
            </button>
            <div className="app-header-title">{titulo}</div>
          </div>
          <div className="dashboard-header-acoes">
            <button
              type="button"
              className="btn-secondary"
              data-testid="btn-ocultar-menu"
              onClick={alternarMenuLateral}
            >
              {menuLateralVisivel ? 'Ocultar menu' : 'Mostrar menu'}
            </button>
            {pagina === 'transmissao' && (
              <button
                type="button"
                className="btn-secondary"
                data-testid="btn-tela-cheia"
                onClick={() => void alternarTelaCheia()}
              >
                {telaCheia ? 'Sair da tela cheia' : 'Tela cheia'}
              </button>
            )}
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

              <div ref={palcoRef} className={`transmissao-palco${telaCheia ? ' em-tela-cheia' : ''}`}>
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

                {(telaCheia || transmissao.status === 'transmitindo' || transmissao.status === 'assistindo') && (
                  <button
                    type="button"
                    className="transmissao-tela-cheia-flutuante"
                    onClick={() => void alternarTelaCheia()}
                  >
                    {telaCheia ? 'Sair da tela cheia' : 'Tela cheia'}
                  </button>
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
