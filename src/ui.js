/* 
Arquivo para trazer os estados de carregamento
Para garantir a coesão dos arquivos do sistema
*/

export function setStatus(state, message) {
  const dot  = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  dot.className    = `status-dot ${state}`;
  text.textContent = message;
}
