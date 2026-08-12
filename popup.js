let arquivosAtivos = {};
let abaAberta = null;
const LISTA_SETORES = ["POSTO DE SERVIÇO ANDORINHA", "POSTO DE SERVIÇO ARARA", "POSTO DE SERVIÇO BEM TE VI", "POSTO DE SERVIÇO CANÁRIO", "POSTO DE SERVIÇO COLIBRI", "POSTO DE SERVIÇO JOÃO DE BARRO", "POSTO DE SERVIÇO JOÃO DE BARRO PEDIATRIA", "POSTO DE SERVIÇO SABIÁ", "POSTO DE SERVIÇO SANHAÇU", "OZONIOTERAPIA", "UTI BEIJA-FLOR", "UTI BEM TE VI"];

// --- IMPORTAÇÃO CSV ---
document.getElementById('btnImp').onclick = () => document.getElementById('fileInput').click();

document.getElementById('fileInput').onchange = (e) => {
    Array.from(e.target.files).forEach(file => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const linhas = ev.target.result.split(/\r?\n/);
            const dadosPacientes = [];
            let obsExtraida = "";

            // 1. EXTRAI A OBSERVAÇÃO DA LINHA 2, COLUNA M (Índice 12 no split por ';')
            if (linhas.length > 1) {
                const colunasLinha2 = linhas[1].split(';');
                if (colunasLinha2.length > 12) {
                    obsExtraida = colunasLinha2[12]?.trim() || "";
                }
            }
            
            // 2. LEITURA DOS PACIENTES E PRODUTOS (7 COLUNAS PADRÃO)
            linhas.forEach((linha, i) => {
                if (i === 0 || !linha.trim()) return;
                let c = linha.split(';');
                if (c.length >= 7) {
                    dadosPacientes.push({
                        p: c[0]?.trim(), 
                        itens: [
                            { c: c[1]?.trim(), q: c[2]?.trim() || "1" },
                            { c: c[3]?.trim(), q: c[4]?.trim() },
                            { c: c[5]?.trim(), q: c[6]?.trim() }
                        ].filter(it => it.c && it.c.length > 1)
                    });
                }
            });

            // GERA NOMES EXCLUSIVOS SE O MESMO ARQUIVO FOR IMPORTADO MAIS DE UMA VEZ
            let nomeAba = file.name;
            let contador = 1;
            while (arquivosAtivos[nomeAba]) {
                nomeAba = file.name.replace(".csv", "") + ` (${contador++}).csv`;
            }

            // Associa o setor vazio, a observação lida da Linha 2 e os produtos
            arquivosAtivos[nomeAba] = { 
                setor: "", 
                obs: obsExtraida, 
                dados: dadosPacientes 
            };

            if (!abaAberta) abaAberta = nomeAba;
            renderizarAbas();
        };
        reader.readAsText(file, 'windows-1252');
    });
};

// --- GESTÃO DE ABAS ---
function renderizarAbas() {
    const header = document.getElementById('tabsHeader');
    header.innerHTML = '';
    Object.keys(arquivosAtivos).forEach(nome => {
        const div = document.createElement('div');
        div.className = `tab ${abaAberta === nome ? 'active' : ''}`;
        div.innerText = nome;
        div.onclick = () => { abaAberta = nome; renderizarAbas(); };
        header.appendChild(div);
    });
    if (abaAberta) exibirConteudo(abaAberta);
}

function exibirConteudo(nome) {
    const body = document.getElementById('tabBody');
    const arq = arquivosAtivos[nome];
    let options = LISTA_SETORES.map(s => `<option value="${s}" ${arq.setor === s ? 'selected' : ''}>${s}</option>`).join('');
    
    body.innerHTML = `
        <div class="setor-box">
            <label style="font-size:11px; font-weight:bold;">VINCULAR AO SETOR:</label>
            <select id="selSetor"><option value="">-- Selecione --</option>${options}</select>
        </div>
        <div style="font-size:11px; margin-bottom: 10px;">Pacientes no lote: <b>${arq.dados.length}</b></div>
        <div>
            <label style="font-size: 11px; font-weight: bold;">OBSERVAÇÃO DO LOTE (Puxada da Linha 2):</label>
            <textarea id="obsLote" rows="3" style="width:100%; box-sizing:border-box; border-radius:4px; border:1px solid #ccc; font-family:sans-serif; font-size:12px; padding:4px;">${arq.obs || ""}</textarea>
        </div>
    `;

    document.getElementById('selSetor').onchange = (e) => { arquivosAtivos[nome].setor = e.target.value; };
    document.getElementById('obsLote').oninput = (e) => { arquivosAtivos[nome].obs = e.target.value; };
}

// --- BOTÃO GO ---
document.getElementById('btnGo').onclick = async () => {
    const nomes = Object.keys(arquivosAtivos);
    if (nomes.length === 0) return alert("Importe os CSVs!");
    for (let n of nomes) { if (!arquivosAtivos[n].setor) return alert(`Defina o setor para ${n}`); }

    // Salva a fila contendo a observação individualizada obtida do lote
    await chrome.storage.local.set({
        filaPendente: arquivosAtivos,
        filaOriginal: nomes.map(n => arquivosAtivos[n].setor),
        historicoConcluido: [],
        logsErros: [], 
        pausado: false,
        setorEmAndamento: null
    });

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    chrome.tabs.sendMessage(tab.id, { action: "executar_navegacao" });
    window.close();
};

// --- FUNÇÕES DE LOG ---
async function carregarLogs() {
    const { logsErros = [] } = await chrome.storage.local.get("logsErros");
    const logLista = document.getElementById('logLista');
    
    if (!logLista) return;

    if (logsErros.length > 0) {
        logLista.innerHTML = logsErros.map(erro => 
            `<div style="border-bottom:1px solid #ffcdd2; padding:2px 0;">
                <b style="color:#d32f2f">[${erro.hora}]</b> ${erro.msg}
            </div>`
        ).reverse().join('');
    } else {
        logLista.innerHTML = "Nenhum erro registrado.";
    }
}

document.getElementById('btnLimparLogs').onclick = async () => {
    await chrome.storage.local.set({ logsErros: [] });
    carregarLogs();
};

carregarLogs();