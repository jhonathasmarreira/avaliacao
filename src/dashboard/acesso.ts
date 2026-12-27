const CHAVE_SESSAO = 'avaliacao-dashboard-ok';
const SENHA_DASHBOARD = 'q1w2e3r4';

export function dashboardLiberado(): boolean {
  return sessionStorage.getItem(CHAVE_SESSAO) === '1';
}

export function senhaDashboardValida(senha: string): boolean {
  return senha === SENHA_DASHBOARD;
}

export function liberarDashboard() {
  sessionStorage.setItem(CHAVE_SESSAO, '1');
}

export function bloquearDashboard() {
  sessionStorage.removeItem(CHAVE_SESSAO);
}
