// nosleep.js - Anti-Throttling para Abas Minimizadas e Ocultas

let audioContextoSilencioso;

function ativarAntiCongelamento() {
    if (audioContextoSilencioso) return; // Já está rodando

    try {
        // Cria um contexto de áudio
        audioContextoSilencioso = new (window.AudioContext || window.webkitAudioContext)();
        
        // Cria um gerador de som (oscilador)
        const oscilador = audioContextoSilencioso.createOscillator();
        const controleVolume = audioContextoSilencioso.createGain();
        
        // Define o volume para ZERO (Silêncio total)
        controleVolume.gain.value = 0;
        
        // Conecta o som ao controle de volume, e o volume à saída de áudio
        oscilador.connect(controleVolume);
        controleVolume.connect(audioContextoSilencioso.destination);
        
        // Inicia o som contínuo
        oscilador.start();
        console.log("🔊 Hack Anti-Congelamento ATIVADO: Aba protegida contra minimização.");
    } catch (e) {
        console.log("Erro ao iniciar Anti-Congelamento:", e);
    }
}

function desativarAntiCongelamento() {
    if (audioContextoSilencioso) {
        audioContextoSilencioso.close();
        audioContextoSilencioso = null;
        console.log("🔇 Hack Anti-Congelamento DESATIVADO.");
    }
}

// Ouve o storage para saber quando o robô está trabalhando
chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local") {
        // Se o setorEmAndamento mudar para um nome válido, liga o áudio. Se ficar null, desliga.
        if (changes.setorEmAndamento) {
            if (changes.setorEmAndamento.newValue) {
                // É necessário um evento de interação do usuário para iniciar áudio na web.
                // Como o robô só inicia após clicar em "Realizar Pedidos", isso geralmente passa direto.
                ativarAntiCongelamento();
            } else {
                desativarAntiCongelamento();
            }
        }
    }
});