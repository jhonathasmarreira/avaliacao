import { useCallback, useEffect, useRef, useState } from 'react';
import Peer, { PeerErrorType, type MediaConnection } from 'peerjs';
import { idSalaTransmissao } from './sala';

async function capturaBloqueadaPeloNavegador(): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({ name: 'display-capture' as PermissionName });
    return status.state === 'denied';
  } catch {
    return false;
  }
}

function mensagemFalhaCaptura(falha: unknown, bloqueado: boolean): string {
  const nome = falha instanceof DOMException ? falha.name : '';
  if (bloqueado) {
    return 'Este navegador bloqueou o compartilhamento de tela. Abra o dashboard no Chrome ou no Edge, em http://localhost:5173/dashboard/, e tente de novo.';
  }
  if (nome === 'NotAllowedError') {
    return 'A captura foi cancelada. Clique em Transmitir tela e escolha o monitor no seletor do navegador.';
  }
  if (nome === 'InvalidStateError') {
    return 'O navegador pediu um novo clique para iniciar a captura. Clique em Transmitir tela outra vez.';
  }
  if (nome === 'NotFoundError' || nome === 'NotReadableError') {
    return 'Não foi possível ler a tela. Feche outros compartilhamentos e tente de novo.';
  }
  return 'Não foi possível iniciar a captura de tela. Tente de novo no Chrome ou no Edge.';
}

export type StatusTransmissao =
  | 'conectando'
  | 'aguardando'
  | 'assistindo'
  | 'transmitindo'
  | 'erro';

const INTERVALO_RECONEXAO_MS = 2500;

function pararFaixas(stream: MediaStream | null) {
  stream?.getTracks().forEach((faixa) => faixa.stop());
}

export function useTransmissaoTela() {
  const [status, setStatus] = useState<StatusTransmissao>('conectando');
  const [erro, setErro] = useState<string | null>(null);
  const [streamLocal, setStreamLocal] = useState<MediaStream | null>(null);
  const [streamRemoto, setStreamRemoto] = useState<MediaStream | null>(null);
  const [espectadores, setEspectadores] = useState(0);
  const [salaOcupada, setSalaOcupada] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const peerRef = useRef<Peer | null>(null);
  const streamLocalRef = useRef<MediaStream | null>(null);
  const chamadasRef = useRef<Map<string, MediaConnection>>(new Map());
  const espectadoresRef = useRef<Set<string>>(new Set());
  const modoRef = useRef<'espectador' | 'apresentador'>('espectador');
  const sessaoRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const limparTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const destruirPeer = useCallback(() => {
    limparTimer();
    chamadasRef.current.forEach((chamada) => chamada.close());
    chamadasRef.current.clear();
    espectadoresRef.current.clear();
    peerRef.current?.destroy();
    peerRef.current = null;
    setEspectadores(0);
  }, [limparTimer]);

  const atualizarContagem = useCallback(() => {
    setEspectadores(espectadoresRef.current.size);
  }, []);

  const iniciarComoEspectador = useCallback(() => {
    const sessao = ++sessaoRef.current;
    modoRef.current = 'espectador';
    destruirPeer();
    pararFaixas(streamLocalRef.current);
    streamLocalRef.current = null;
    setStreamLocal(null);
    setStreamRemoto(null);
    setSalaOcupada(false);
    setStatus('conectando');

    const peer = new Peer();
    peerRef.current = peer;

    const aindaNestaSessao = () => sessaoRef.current === sessao && peerRef.current === peer;

    const agendarNovaTentativa = () => {
      if (!aindaNestaSessao() || modoRef.current !== 'espectador') return;
      limparTimer();
      timerRef.current = window.setTimeout(() => {
        if (!aindaNestaSessao() || modoRef.current !== 'espectador') return;
        iniciarComoEspectador();
      }, INTERVALO_RECONEXAO_MS);
    };

    peer.on('open', () => {
      if (!aindaNestaSessao()) return;
      setStatus('aguardando');

      const conexao = peer.connect(idSalaTransmissao(), { reliable: true });

      conexao.on('open', () => {
        if (!aindaNestaSessao()) return;
        setSalaOcupada(true);
      });

      conexao.on('close', () => {
        if (!aindaNestaSessao()) return;
        setSalaOcupada(false);
        setStreamRemoto(null);
        setStatus('aguardando');
        agendarNovaTentativa();
      });

      conexao.on('error', () => {
        if (!aindaNestaSessao()) return;
        setSalaOcupada(false);
        setStreamRemoto(null);
        setStatus('aguardando');
        agendarNovaTentativa();
      });
    });

    peer.on('call', (chamada) => {
      if (!aindaNestaSessao()) return;
      chamada.answer();
      chamada.on('stream', (remoto) => {
        if (!aindaNestaSessao()) return;
        setSalaOcupada(true);
        setStreamRemoto(remoto);
        setStatus('assistindo');
        remoto.getVideoTracks()[0]?.addEventListener('ended', () => {
          if (!aindaNestaSessao()) return;
          setStreamRemoto(null);
          setStatus('aguardando');
        });
      });
      chamada.on('close', () => {
        if (!aindaNestaSessao()) return;
        setStreamRemoto(null);
        setStatus('aguardando');
      });
    });

    peer.on('error', (falha) => {
      if (!aindaNestaSessao()) return;
      if (falha.type === PeerErrorType.PeerUnavailable) {
        setSalaOcupada(false);
        setStreamRemoto(null);
        setStatus('aguardando');
        agendarNovaTentativa();
        return;
      }
      setErro('Não foi possível conectar à transmissão. Tentando de novo…');
      setStatus('erro');
      agendarNovaTentativa();
    });

    peer.on('disconnected', () => {
      if (!aindaNestaSessao() || peer.destroyed) return;
      peer.reconnect();
    });
  }, [destruirPeer, limparTimer]);

  const pararTransmissao = useCallback(() => {
    pararFaixas(streamLocalRef.current);
    streamLocalRef.current = null;
    setStreamLocal(null);
    iniciarComoEspectador();
  }, [iniciarComoEspectador]);

  const transmitirTela = useCallback(async () => {
    if (modoRef.current === 'apresentador') return;
    if (salaOcupada) {
      setErro('Já existe uma transmissão em andamento. Só uma pessoa pode transmitir por vez.');
      return;
    }

    if (!navigator.mediaDevices?.getDisplayMedia) {
      setErro('Este navegador não permite compartilhar a tela. Use Chrome ou Edge em localhost ou HTTPS.');
      return;
    }

    setErro(null);
    setAviso(null);

    // Precisa sair no mesmo clique do botão: qualquer espera antes disso faz o
    // navegador recusar a captura com NotAllowedError.
    let captura: MediaStream;
    try {
      captura = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
    } catch (falha) {
      setErro(mensagemFalhaCaptura(falha, await capturaBloqueadaPeloNavegador()));
      return;
    }

    if (!captura.getVideoTracks().length) {
      pararFaixas(captura);
      setErro('Nenhuma imagem de tela foi capturada.');
      return;
    }

    const sessao = ++sessaoRef.current;
    modoRef.current = 'apresentador';
    destruirPeer();
    streamLocalRef.current = captura;
    setStreamLocal(captura);
    setStreamRemoto(null);
    setSalaOcupada(true);
    setStatus('transmitindo');

    const peer = new Peer(idSalaTransmissao());
    peerRef.current = peer;

    const aindaNestaSessao = () => sessaoRef.current === sessao && peerRef.current === peer;

    const enviarPara = (espectadorId: string) => {
      if (!aindaNestaSessao() || !streamLocalRef.current) return;
      chamadasRef.current.get(espectadorId)?.close();
      const chamada = peer.call(espectadorId, streamLocalRef.current);
      chamadasRef.current.set(espectadorId, chamada);
      chamada.on('close', () => {
        chamadasRef.current.delete(espectadorId);
      });
    };

    captura.getVideoTracks()[0]?.addEventListener('ended', () => {
      if (!aindaNestaSessao()) return;
      pararTransmissao();
    });

    peer.on('open', () => {
      if (!aindaNestaSessao()) return;
      setSalaOcupada(true);
      setStatus('transmitindo');
    });

    peer.on('connection', (conexao) => {
      conexao.on('open', () => {
        if (!aindaNestaSessao()) return;
        espectadoresRef.current.add(conexao.peer);
        atualizarContagem();
        enviarPara(conexao.peer);
      });
      conexao.on('close', () => {
        espectadoresRef.current.delete(conexao.peer);
        chamadasRef.current.get(conexao.peer)?.close();
        chamadasRef.current.delete(conexao.peer);
        if (aindaNestaSessao()) atualizarContagem();
      });
    });

    peer.on('error', (falha) => {
      if (!aindaNestaSessao()) return;
      if (falha.type === PeerErrorType.UnavailableID) {
        pararFaixas(streamLocalRef.current);
        streamLocalRef.current = null;
        setStreamLocal(null);
        setErro('Já existe uma transmissão em andamento. Só uma pessoa pode transmitir por vez.');
        iniciarComoEspectador();
        return;
      }
      setErro('A transmissão caiu. Tente compartilhar a tela de novo.');
      pararTransmissao();
    });
  }, [atualizarContagem, destruirPeer, iniciarComoEspectador, pararTransmissao, salaOcupada]);

  useEffect(() => {
    iniciarComoEspectador();
    return () => {
      sessaoRef.current += 1;
      destruirPeer();
      pararFaixas(streamLocalRef.current);
      streamLocalRef.current = null;
    };
  }, [destruirPeer, iniciarComoEspectador]);

  const podeTransmitir = status !== 'transmitindo' && !salaOcupada;

  return {
    status,
    erro,
    aviso,
    streamLocal,
    streamRemoto,
    espectadores,
    salaOcupada,
    podeTransmitir,
    transmitirTela,
    pararTransmissao,
  };
}
