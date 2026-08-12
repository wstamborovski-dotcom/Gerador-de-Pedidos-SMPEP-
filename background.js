// background.js - Gerenciador de Energia e Atividade

// Função para ligar/desligar o modo "Não Dormir"
function alternarModoInsone(ativo) {
  if (ativo) {
    // Impede o sistema de suspender a tela e o processamento
    chrome.power.requestKeepAwake("display");
    console.log("🚀 Modo Insone ATIVADO: O computador não irá suspender.");
  } else {
    // Libera o sistema para seguir as configurações normais de energia
    chrome.power.releaseKeepAwake();
    console.log("🌙 Modo Insone DESATIVADO: Sistema liberado para suspender.");
  }
}

// Monitora mudanças no storage (quando o robô começa ou para)
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local") {
    chrome.storage.local.get(["filaOriginal", "pausado"], (data) => {
      const temTrabalho = data.filaOriginal && data.filaOriginal.length > 0;
      const estaPausado = data.pausado === true;

      // Se tem fila e NÃO está pausado, mantém acordado
      if (temTrabalho && !estaPausado) {
        alternarModoInsone(true);
      } else {
        alternarModoInsone(false);
      }
    });
  }
});

// Verifica o estado ao iniciar a extensão
chrome.runtime.onStartup.addListener(() => {
  chrome.storage.local.get(["filaOriginal", "pausado"], (data) => {
    if (data.filaOriginal?.length > 0 && !data.pausado) {
      alternarModoInsone(true);
    }
  });
});