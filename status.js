// status.js - Versão Anti-Sumiço com Alinhamento Reforçado

async function gerenciarRobo() {
    // 1. TENTA INJETAR SE NÃO EXISTIR
    const idRobo = 'li-robo-smpep';
    if (!document.getElementById(idRobo)) {
        const campoBusca = document.getElementById('textoBusca2_input');
        if (campoBusca) {
            const liPaiBusca = campoBusca.closest('li');
            if (liPaiBusca) {
                const liRobo = document.createElement('li');
                liRobo.id = idRobo;
                
                // Alinhamento: transform é o método mais garantido para mover elementos no PrimeFaces
                // Aumentei para -5px para garantir que você veja ele subindo
                liRobo.style = "position: relative !important; display: inline-block !important; vertical-align: middle !important; transform: translateY(-10px) !important; z-index: 999999 !important;";

                liRobo.innerHTML = `
                    <a id="btnAbrirRobo" href="#" class="ui-commandlink ui-widget ripplelink WhiteBlueImportant" 
                       style="display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; text-decoration: none;">
                        <span id="icone-robo-status" style="font-size: 24px; transition: all 0.3s ease;">🤖</span>
                    </a>
                    
                    <div id="painel-robo-float" style="display: none; position: absolute; top: 45px; right: 0; width: 280px; background: white; border: 1px solid #1877f2; box-shadow: 0 8px 20px rgba(0,0,0,0.4); border-radius: 6px; z-index: 9999999; font-family: sans-serif; text-align: left;">
                        <div style="background: #1877f2; color: white; padding: 10px; font-weight: bold; display: flex; justify-content: space-between; align-items: center; border-radius: 5px 5px 0 0;">
                            <span style="font-size: 12px;">🤖 Painel SMPEP</span>
                            <div style="display: flex; gap: 5px;">
                                <button id="stPausa" style="cursor:pointer; background:rgba(255,255,255,0.2); border:1px solid white; color:white; border-radius:4px; padding: 2px 5px;">⏸️</button>
                                <button id="stParar" style="cursor:pointer; background:rgba(255,255,255,0.2); border:1px solid white; color:white; border-radius:4px; padding: 2px 5px;">⏹️</button>
                            </div>
                        </div>
                        <div id="stLista" style="padding: 12px; font-size: 11px; max-height: 300px; overflow-y: auto; color: #333;">
                            <center style="color:#999">Aguardando...</center>
                        </div>
                    </div>
                `;

                liPaiBusca.parentNode.insertBefore(liRobo, liPaiBusca.nextSibling);
                configurarCliques();
            }
        }
    }

    // 2. ATUALIZA OS DADOS (RENDER)
    renderizarDados();
}

function configurarCliques() {
    const btn = document.getElementById('btnAbrirRobo');
    const painel = document.getElementById('painel-robo-float');

    if (!btn || !painel) return;

    btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const aberto = painel.style.display === 'block';
        painel.style.display = aberto ? 'none' : 'block';
    };

    // Fechar ao clicar fora
    document.addEventListener('click', (e) => {
        const li = document.getElementById('li-robo-smpep');
        if (li && !li.contains(e.target)) {
            painel.style.display = 'none';
        }
    }, { passive: true });

    // Controles
    document.getElementById('stPausa').onclick = async (e) => {
        e.stopPropagation();
        const { pausado = false } = await chrome.storage.local.get("pausado");
        await chrome.storage.local.set({ pausado: !pausado });
        location.reload();
    };

    document.getElementById('stParar').onclick = async (e) => {
        e.stopPropagation();
        if(confirm("Deseja parar tudo e limpar a fila?")) {
            await chrome.storage.local.clear();
            location.reload();
        }
    };
}

async function renderizarDados() {
    try {
        if (!chrome.runtime?.id) return;
        const data = await chrome.storage.local.get(null);
        const { filaOriginal = [], historicoConcluido = [], setorEmAndamento = null, pausado = false, logsErros = [] } = data;

        const lista = document.getElementById('stLista');
        const btnP = document.getElementById('stPausa');
        const icone = document.getElementById('icone-robo-status');

        if (!lista || !btnP) return;

        // Botão Pausa
        btnP.innerText = pausado ? "▶️" : "⏸️";

        // Alerta de Erro
        if (icone) {
            icone.style.filter = (logsErros && logsErros.length > 0) ? "drop-shadow(0 0 5px red)" : "none";
        }

        if (filaOriginal.length === 0) {
            lista.innerHTML = "<center style='color:#999; padding: 10px;'>Nenhum processo ativo.</center>";
            return;
        }

        lista.innerHTML = filaOriginal.map(s => {
            let statusIcon = "➡️"; let cor = "#666";
            if (historicoConcluido.includes(s)) { statusIcon = "🆗"; cor = "#28a745"; }
            else if (setorEmAndamento === s) { statusIcon = "🔄"; cor = "#1877f2"; }
            return `<div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #eee; color:${cor}">
                        <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; max-width:180px;">${s}</span>
                        <b>${statusIcon}</b>
                    </div>`;
        }).join('');

    } catch (e) { console.error("Erro no robô:", e); }
}

// Loop de verificação (se sumir, ele volta em 1.5s)
setInterval(gerenciarRobo, 1500);
gerenciarRobo();