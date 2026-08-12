// content.js

// Monitor de Loader com delay de segurança (MANTIDO SEU ORIGINAL)
async function aguardarLoader() {
    await new Promise(r => setTimeout(r, 600)); 
    for (let i = 0; i < 40; i++) {
        const load = document.querySelector('.ui-blockui, .ui-state-loading, .ui-autocomplete-loader:not([style*="display: none"]), .ajax-loading-shadow');
        if (!load || (load.offsetWidth === 0 && load.offsetHeight === 0)) {
            await new Promise(r => setTimeout(r, 400)); 
            return true;
        }
        await new Promise(r => setTimeout(r, 200));
    }
    return false;
}

async function registrarErro(mensagem) {
    const { logsErros = [] } = await chrome.storage.local.get("logsErros");
    logsErros.push({ hora: new Date().toLocaleTimeString(), msg: mensagem });
    if (logsErros.length > 50) logsErros.shift(); 
    await chrome.storage.local.set({ logsErros });
}

// MANTIDO: Seu inicializador e Listener de mudanças
(async function verificarEstado() {
    try {
        const store = await chrome.storage.local.get(["filaPendente", "pausado"]);
        if (store.filaPendente && Object.keys(store.filaPendente).length > 0 && !store.pausado) {
            if (document.getElementById("tabview:frmTabCadastro:omSetor")) {
                processarFluxo(store.filaPendente);
            }
        }
    } catch (e) { console.log("Aguardando inicialização..."); }
})();

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.filaPendente?.newValue) {
        const fila = changes.filaPendente.newValue;
        if (Object.keys(fila).length > 0) processarFluxo(fila);
    }
});

async function processarFluxo(fila) {
    if (window.estaProcessando) return;
    window.estaProcessando = true;

    const nomeArq = Object.keys(fila)[0];
    const arq = fila[nomeArq];
    const { obsGeral } = await chrome.storage.local.get("obsGeral");

    await chrome.storage.local.set({ setorEmAndamento: arq.setor });

    try {
        await selecionarSetor(arq.setor, arq.obs);

        const campoObs = document.getElementById("tabview:frmTabCadastro:taMotivo");
        if (campoObs && obsGeral) {
            campoObs.focus();
            document.execCommand('selectAll', false, null);
            document.execCommand('insertText', false, obsGeral);
            await new Promise(r => setTimeout(r, 500));
        }

        for (let pac of arq.dados) {
            const { pausado } = await chrome.storage.local.get("pausado");
            if (pausado) { window.estaProcessando = false; return; }

            // MODIFICADO: Chamada para capturar erro de registro não encontrado
            const okP = await digitarConfirmar("tabview:frmTabCadastro:acPacienteSolicitacaoProduto_input", pac.p, false);
            if (!okP) {
                await registrarErro(`Paciente: ${pac.p} - (Nenhum Registro Encontrado)`);
                continue;
            }

            for (let it of pac.itens) {
                const okI = await digitarConfirmar("tabview:frmTabCadastro:acProduto_input", it.c, true);
                if (!okI) {
                    await registrarErro(`Paciente: ${pac.p} - Produto: ${it.c} (Nenhum Registro Encontrado)`);
                    continue;
                }
                await lancarQtdEfetivo(it.q);
            }
        }

        await clicarGravar();

        const { historicoConcluido = [] } = await chrome.storage.local.get("historicoConcluido");
        historicoConcluido.push(arq.setor);
        delete fila[nomeArq];

        await chrome.storage.local.set({ filaPendente: fila, historicoConcluido, setorEmAndamento: null });

        if (Object.keys(fila).length > 0) {
            window.location.reload();
        } else {
            alert("✅ Lote finalizado!");
            window.estaProcessando = false;
        }
    } catch (e) { window.estaProcessando = false; }
}

async function clicarGravar() {
    // 1. Clica no botão Gravar principal
    const btnGravar = document.getElementById("tabview:frmTabCadastro:btnInserir");
    
    if (btnGravar) {
        btnGravar.click();
        console.log("Botão Gravar clicado, aguardando confirmação...");
        
        // 2. Aguarda a janela de confirmação aparecer (máximo 3 segundos)
        for (let i = 0; i < 15; i++) {
            const btnSim = document.querySelector(".ui-confirmdialog-yes");
            if (btnSim && btnSim.offsetWidth > 0) {
                btnSim.click();
                console.log("Confirmação 'Sim' clicada.");
                break;
            }
            await new Promise(r => setTimeout(r, 200));
        }
        
        // 3. Aguarda o sistema processar a gravação
        await aguardarLoader();
        await new Promise(r => setTimeout(r, 1000));
    }
}

async function digitarConfirmar(id, valor, apertarTab = false) {
    const input = document.getElementById(id);
    if (!input) return false;
    
    input.focus();
    input.value = "";
    const s = valor.toString();
    const inicio = s.slice(0, -1);
    const ultimo = s.slice(-1);

    if (inicio) {
        document.execCommand('insertText', false, inicio);
        await new Promise(r => setTimeout(r, 200));
    }
    
    input.dispatchEvent(new KeyboardEvent('keydown', { key: ultimo, bubbles: true }));
    document.execCommand('insertText', false, ultimo);
    input.dispatchEvent(new KeyboardEvent('keyup', { key: ultimo, bubbles: true }));
    
    await aguardarLoader();
    
    const painel = document.getElementById(id.replace("_input", "_panel"));
    let selecionado = false;

    if (painel && painel.style.display !== 'none') {
        // --- INSERIDO: Lógica para detectar balão de erro do SMPEP ---
        if (painel.innerText.includes("Nenhum registro encontrado")) {
            input.value = ""; 
            return false; // Retorna falso para gerar o log no processarFluxo
        }
        // -----------------------------------------------------------

        const item = painel.querySelector('.ui-autocomplete-item');
        if (item) {
            item.click();
            selecionado = true;
            await aguardarLoader();
        }
    }
    
    if (!selecionado) {
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, bubbles: true }));
        await aguardarLoader();
        if (input.value !== "") selecionado = true;
    }

    if (apertarTab) {
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', keyCode: 9, bubbles: true }));
        await new Promise(r => setTimeout(r, 400));
    }
    
    return selecionado;
}

// Funções de lançamento e setor MANTIDAS INTEGRALMENTE conforme seu código original
async function lancarQtdEfetivo(q) {
    const fQtd = document.getElementById("tabview:frmTabCadastro:qtd_input");
    if (fQtd) {
        fQtd.focus();
        document.execCommand('selectAll', false, null);
        document.execCommand('insertText', false, q.toString());
        fQtd.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 400));
    }
    const btnAdd = document.querySelector(".btnAddProduto") || document.getElementById("tabview:frmTabCadastro:j_idt68489");
    if (btnAdd) {
        btnAdd.click();
        await aguardarLoader();
    }
}

async function selecionarSetor(nome, textoObs) {
    const label = document.getElementById("tabview:frmTabCadastro:omSetor_label");
    if (label && label.innerText.trim().toUpperCase() !== nome.toUpperCase()) {
        const combo = document.getElementById("tabview:frmTabCadastro:omSetor");
        if (combo) {
            combo.querySelector('.ui-selectonemenu-trigger').click();
            await new Promise(r => setTimeout(r, 800));
            const alvo = Array.from(document.querySelectorAll('.ui-selectonemenu-item'))
                              .find(el => el.innerText.trim().toUpperCase() === nome.toUpperCase());
            if (alvo) {
                alvo.click();
                await aguardarLoader();
            }
        }
    }

    // NOVA LÓGICA: Insere a observação extraída da Linha 2 Coluna M no textarea correspondente
    const campoObs = document.getElementById("tabview:frmTabCadastro:taMotivo");
    if (campoObs && textoObs) {
        campoObs.focus();
        document.execCommand('selectAll', false, null);
        document.execCommand('insertText', false, textoObs);
        
        // Dispara os eventos necessários para o PrimeFaces/SMPEP processar a alteração
        campoObs.dispatchEvent(new Event('change', { bubbles: true }));
        campoObs.dispatchEvent(new Event('blur', { bubbles: true }));
        await new Promise(r => setTimeout(r, 400));
    }
}