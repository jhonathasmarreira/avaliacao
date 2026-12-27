/** ID fixo da sala neste host: quem abre o dashboard entra na mesma transmissão. */
export function idSalaTransmissao(): string {
  const host = location.host.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return `avaliacao-${host}-tela`;
}
