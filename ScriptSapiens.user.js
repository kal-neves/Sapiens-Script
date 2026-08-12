// ==UserScript==
// @name         Sapiens - Busca de Tarefas em Lote
// @match        https://supersapiens.agu.gov.br/*
// @grant        none
// @version      1.0.0
// @description  Adiciona funcionalidade nova à pagina de criação de tarefas do Super Sapiens.
// ==/UserScript==

(function () {
    "use strict";


    // Constantes


    const ROTA_CRIAR_TAREFA = "/entrada/criar";
    const EVENTO_MUDOU_PAGINA = "tm-mudou-pagina";

    const TAMANHOS_PROCESSO_VALIDOS = Object.freeze([17, 20]);

    const TEMPOS = Object.freeze({
        AGUARDAR_OPCAO_PROCESSO: 10000,
        AGUARDAR_FECHAMENTO_AUTOCOMPLETE: 5000,
        ANTES_DE_SELECIONAR_PROCESSO: 1500,
        ENTRE_PROCESSOS: 300,
        VERIFICAR_AUTOCOMPLETE: 50
    });

    const IDS = Object.freeze({
        BUSCA_LOTE_TOGGLE: "tm-buscalote-toggle",
        BUSCA_LOTE_BOTAO: "tm-buscalote-toggle-button",
        BUSCA_LOTE_LABEL: "tm-buscalote-toggle-label",
        PROCESSOS_TEXTAREA: "tm-processos-textarea",
        BUSCA_BOTAO: "tm-busca-button",
        CONTADOR_PROCESSOS: "tm-contador-processos",
        PROCESSOS_NAO_ENCONTRADOS: "tm-processos-nao-encontrados"
    });

    const SELETORES = Object.freeze({
        BLOCO_PROCESSOS_TOGGLE:
            'mat-slide-toggle[formcontrolname="blocoProcessos"]',

        DISTRIBUICAO_AUTOMATICA_TOGGLE:
            'mat-slide-toggle[formcontrolname="distribuicaoAutomatica"]',

        PROCESSO_INPUT:
            'input[matinput][formcontrolname="processo"]' +
            '[placeholder="Processo (digite o número pelo início)"]',

        SWITCH_BOTAO: 'button[role="switch"]',
        TOGGLE_LABEL: "label",

        PRIMEIRA_OPCAO_PROCESSO:
            'mat-option[role="option"]:not([aria-disabled="true"])',

        BUSCA_LOTE_TOGGLE: `#${IDS.BUSCA_LOTE_TOGGLE}`,
        BUSCA_LOTE_BOTAO: `#${IDS.BUSCA_LOTE_BOTAO}`,
        BUSCA_LOTE_LABEL: `#${IDS.BUSCA_LOTE_LABEL}`,
        PROCESSOS_TEXTAREA: `#${IDS.PROCESSOS_TEXTAREA}`,
        BUSCA_BOTAO: `#${IDS.BUSCA_BOTAO}`,
        CONTADOR_PROCESSOS: `#${IDS.CONTADOR_PROCESSOS}`,
        PROCESSOS_NAO_ENCONTRADOS: `#${IDS.PROCESSOS_NAO_ENCONTRADOS}`
    });


    // Init


    iniciar();

    function iniciar() {
        const observadorPagina = new MutationObserver(updateLoteToggle); // mudanças no conteúdo da página

        observadorPagina.observe(document.body, {
            childList: true,
            subtree: true
        });

        checkMudouPagina();
        updateLoteToggle();
    }


    // Navegação


    function isPaginaCorreta() {
        // https://supersapiens.agu.gov.br/apps/tarefas/administrativo/minhas-tarefas/entrada/criar
        return location.pathname.endsWith(ROTA_CRIAR_TAREFA);
    }

    function checkMudouPagina() { // mudanças na URL
        const pushStateOriginal = history.pushState;
        const replaceStateOriginal = history.replaceState;

        history.pushState = function (...argumentos) {
            const resultado = pushStateOriginal.apply(this, argumentos);

            dispararEventoMudouPagina();
            return resultado;
        };

        history.replaceState = function (...argumentos) {
            const resultado = replaceStateOriginal.apply(this, argumentos);

            dispararEventoMudouPagina();
            return resultado;
        };

        window.addEventListener("popstate", dispararEventoMudouPagina);
        window.addEventListener(EVENTO_MUDOU_PAGINA, updateLoteToggle);
    }

    function dispararEventoMudouPagina() {
        window.dispatchEvent(new Event(EVENTO_MUDOU_PAGINA));
    }


    // Toggle busca em lote


    function updateLoteToggle() {
        const buscaLoteToggle = document.querySelector(
            SELETORES.BUSCA_LOTE_TOGGLE
        );

        if (!isPaginaCorreta()) {
            buscaLoteToggle?.remove();
            return;
        }

        if (buscaLoteToggle) {
            return;
        }

        const blocoProcessosToggle = document.querySelector(
            SELETORES.BLOCO_PROCESSOS_TOGGLE
        );

        if (!blocoProcessosToggle) {
            return;
        }

        criarLoteToggle(blocoProcessosToggle);
    }

    function criarLoteToggle(blocoProcessosToggle) {
        // pegando visuais do toggle de bloco de processos
        const buscaLoteToggle = blocoProcessosToggle.cloneNode(true);

        buscaLoteToggle.removeAttribute("formcontrolname");
        buscaLoteToggle.id = IDS.BUSCA_LOTE_TOGGLE;

        const buscaLoteBotao = buscaLoteToggle.querySelector(
            SELETORES.SWITCH_BOTAO
        );

        const buscaLoteLabel = buscaLoteToggle.querySelector(
            SELETORES.TOGGLE_LABEL
        );

        if (!buscaLoteBotao || !buscaLoteLabel) {
            return;
        }

        buscaLoteBotao.id = IDS.BUSCA_LOTE_BOTAO;
        buscaLoteLabel.id = IDS.BUSCA_LOTE_LABEL;

        buscaLoteLabel.textContent = " Busca em Lote ";
        buscaLoteLabel.setAttribute("for", buscaLoteBotao.id);

        buscaLoteBotao.setAttribute(
            "aria-labelledby",
            buscaLoteLabel.id
        );

        let estado = false;

        setEstadoVisual(
            buscaLoteToggle,
            buscaLoteBotao,
            estado
        );

        buscaLoteBotao.addEventListener(
            "click",
            evento => {
                evento.preventDefault();
                evento.stopPropagation();
                evento.stopImmediatePropagation();

                estado = !estado;

                setEstadoVisual(
                    buscaLoteToggle,
                    buscaLoteBotao,
                    estado
                );

                if (estado) {
                    ativarBuscaLote();
                } else {
                    desativarBuscaLote();
                }
            },
            true
        );

        blocoProcessosToggle.parentElement.insertBefore(
            buscaLoteToggle,
            blocoProcessosToggle
        );
    }

    function setEstadoVisual(toggle, botao, estado) {
        botao.setAttribute("aria-checked", String(estado));

        botao.classList.toggle(
            "mdc-switch--selected",
            estado
        );

        botao.classList.toggle(
            "mdc-switch--unselected",
            !estado
        );

        botao.classList.toggle(
            "mdc-switch--checked",
            estado
        );

        toggle.classList.toggle(
            "mat-mdc-slide-toggle-checked",
            estado
        );
    }

    function ativarBuscaLote() {
        garantirBlocoProcessosAtivado();
        garantirDistribuicaoDesativada();
        substituirCampoProcesso();
    }

    function desativarBuscaLote() {
        restaurarCampoProcesso();
    }


    // Toggles originais da página


    function garantirBlocoProcessosAtivado() {
        const blocoProcessosToggle = document.querySelector(
            SELETORES.BLOCO_PROCESSOS_TOGGLE
        );

        const blocoProcessosBotao = blocoProcessosToggle?.querySelector(
            SELETORES.SWITCH_BOTAO
        );

        if (!blocoProcessosBotao) {
            console.warn('Toggle "Bloco de Processos" não encontrado.');
            return;
        }

        const isAtivado =
            blocoProcessosBotao.getAttribute("aria-checked") === "true";

        if (!isAtivado) {
            blocoProcessosBotao.click();
        }
    }

    function garantirDistribuicaoDesativada() {
        const distribuicaoToggle = document.querySelector(
            SELETORES.DISTRIBUICAO_AUTOMATICA_TOGGLE
        );

        const distribuicaoBotao = distribuicaoToggle?.querySelector(
            SELETORES.SWITCH_BOTAO
        );

        if (!distribuicaoBotao) {
            console.warn('Toggle "Distribuição Automática" não encontrado.');
            return;
        }

        const isDesativada =
            distribuicaoBotao.getAttribute("aria-checked") === "false";

        if (!isDesativada) {
            distribuicaoBotao.click();
        }
    }


    // Campos de processos


    function substituirCampoProcesso() {
        const campoProcessoOriginal = getCampoProcessoOriginal();

        if (!campoProcessoOriginal) {
            console.warn('Campo com o rótulo "Processo" não encontrado.');
            return;
        }

        if (document.querySelector(SELETORES.PROCESSOS_TEXTAREA)) {
            return;
        }

        const processosTextarea = criarProcessosTextarea();
        const buscaButton = criarBuscaButton(processosTextarea);

        campoProcessoOriginal.insertAdjacentElement(
            "beforebegin",
            processosTextarea
        );

        processosTextarea.insertAdjacentElement(
            "afterend",
            buscaButton
        );

        ocultarCampoProcessoOriginal(campoProcessoOriginal);
    }

    function criarProcessosTextarea() {
        const processosTextarea = document.createElement("textarea");

        processosTextarea.id = IDS.PROCESSOS_TEXTAREA;
        processosTextarea.rows = 6;
        processosTextarea.placeholder = "Processo";

        processosTextarea.style.width = "100%";
        processosTextarea.style.boxSizing = "border-box";
        processosTextarea.style.border = "1px solid rgba(0, 0, 0, 0.38)";
        processosTextarea.style.borderRadius = "4px";
        processosTextarea.style.padding = "12px 16px";
        processosTextarea.style.font = "inherit";
        processosTextarea.style.fontSize = "15px";
        processosTextarea.style.backgroundColor = "transparent";
        processosTextarea.style.outline = "none";

        processosTextarea.addEventListener("focus", () => {
            processosTextarea.style.border = "2px solid currentColor";
        });

        processosTextarea.addEventListener("blur", () => {
            processosTextarea.style.border =
                "1px solid rgba(0, 0, 0, 0.38)";

            processosTextarea.setCustomValidity("");
        });

        processosTextarea.addEventListener(
            "beforeinput",
            evento => tratarDigitacaoProcessos(evento, processosTextarea)
        );

        processosTextarea.addEventListener(
            "paste",
            evento => tratarColagemProcessos(evento, processosTextarea)
        );

        return processosTextarea;
    }

    function tratarDigitacaoProcessos(evento, processosTextarea) {
        if (evento.inputType !== "insertText" || evento.data === null) {
            return;
        }

        const caractere = evento.data;

        if (!/[\d ,]/.test(caractere)) {
            evento.preventDefault();
            return;
        }

        if (caractere === " " || caractere === ",") {
            evento.preventDefault();

            if (!isCursorJuntoDeQuebraLinha(processosTextarea)) {
                inserirTextoNoCursor(processosTextarea, "\n");
            }

            return;
        }

        const tamanhoLinhaAtual = getTamanhoLinhaAtual(processosTextarea);

        if (/\d/.test(caractere) && tamanhoLinhaAtual >= 20) {
            evento.preventDefault();
            inserirTextoNoCursor(processosTextarea, `\n${caractere}`);
        }
    }

    function tratarColagemProcessos(evento, processosTextarea) {
        evento.preventDefault();

        const textoColado = evento.clipboardData?.getData("text") ?? "";
        const textoNormalizado = normalizarEntradaProcessos(textoColado);

        inserirTextoNoCursor(processosTextarea, textoNormalizado);
        normalizarValorTextarea(processosTextarea);
        validarLinhasProcessos(processosTextarea);
    }

    function normalizarEntradaProcessos(texto) {
        return texto
            .replace(/[^\d\s,]/g, "")
            .replace(/[ ,]+/g, "\n")
            .replace(/\r?\n+/g, "\n")
            .trim();
    }

    function normalizarValorTextarea(processosTextarea) {
        const valorNormalizado = normalizarEntradaProcessos(
            processosTextarea.value
        );

        processosTextarea.value = valorNormalizado;
        processosTextarea.setSelectionRange(
            valorNormalizado.length,
            valorNormalizado.length
        );
    }

    function inserirTextoNoCursor(processosTextarea, texto) {
        const inicioSelecao = processosTextarea.selectionStart;
        const fimSelecao = processosTextarea.selectionEnd;

        processosTextarea.setRangeText(
            texto,
            inicioSelecao,
            fimSelecao,
            "end"
        );

        processosTextarea.dispatchEvent(
            new Event("input", {
                bubbles: true
            })
        );
    }

    function getTamanhoLinhaAtual(processosTextarea) {
        const textoAntesDoCursor = processosTextarea.value.slice(
            0,
            processosTextarea.selectionStart
        );

        return textoAntesDoCursor.split("\n").at(-1).length;
    }

    function isCursorJuntoDeQuebraLinha(processosTextarea) {
        const inicioSelecao = processosTextarea.selectionStart;
        const fimSelecao = processosTextarea.selectionEnd;
        const valor = processosTextarea.value;

        return (
            valor[inicioSelecao - 1] === "\n" ||
            valor[fimSelecao] === "\n"
        );
    }

    function validarLinhasProcessos(processosTextarea) {
        const linhasInvalidas = processosTextarea.value
            .split(/\r?\n/)
            .map(linha => ({
                valor: linha,
                tamanho: linha.length
            }))
            .filter(linha =>
                linha.tamanho > 0 &&
                !TAMANHOS_PROCESSO_VALIDOS.includes(linha.tamanho)
            );

        if (linhasInvalidas.length === 0) {
            processosTextarea.setCustomValidity("");
            return true;
        }

        processosTextarea.setCustomValidity(
            "Cada processo deve possuir 17 ou 20 caracteres."
        );

        return false;
    }


    function criarBuscaButton(processosTextarea) {
        const buscaButton = document.createElement("button");

        buscaButton.type = "button";
        buscaButton.id = IDS.BUSCA_BOTAO;
        buscaButton.textContent = "BUSCAR";
        buscaButton.setAttribute("aria-label", "Buscar processos");

        buscaButton.className =
            "mdc-button " +
            "mat-mdc-button-base " +
            "compose-dialog-button " +
            "mdc-button--unelevated " +
            "mat-mdc-unelevated-button " +
            "mat-primary";

        buscaButton.style.width = "fit-content";
        buscaButton.style.margin = "0 auto";

        buscaButton.addEventListener("click", async () => {
            document
                .querySelector(SELETORES.PROCESSOS_NAO_ENCONTRADOS)
                ?.remove();

            if (!validarLinhasProcessos(processosTextarea)) {
                processosTextarea.reportValidity();
                processosTextarea.focus();
                return;
            }

            const textoOriginalButton = buscaButton.textContent;

            buscaButton.disabled = true;
            buscaButton.textContent = "BUSCANDO...";
            processosTextarea.readOnly = true;

            bloquearInteracaoPagina();

            try {
                await buscarProcessos(processosTextarea);
            } finally {
                liberarInteracaoPagina();

                buscaButton.disabled = false;
                buscaButton.textContent = textoOriginalButton;
                processosTextarea.readOnly = false;
            }
        });

        return buscaButton;
    }

    function ocultarCampoProcessoOriginal(campoProcessoOriginal) {
        // debug
        /* campoProcessoOriginal.style.opacity = "0";
         campoProcessoOriginal.style.pointerEvents = "none";
         campoProcessoOriginal.style.width = "1px";
         campoProcessoOriginal.style.height = "1px";
         campoProcessoOriginal.style.overflow = "hidden"; */
        console.log("debug");
    }

    function restaurarCampoProcesso() {
        document.querySelector(SELETORES.PROCESSOS_TEXTAREA)?.remove();
        document.querySelector(SELETORES.BUSCA_BOTAO)?.remove();

        const campoProcessoOriginal = getCampoProcessoOriginal();

        if (!campoProcessoOriginal) {
            return;
        }

        campoProcessoOriginal.style.opacity = "";
        campoProcessoOriginal.style.pointerEvents = "";
        campoProcessoOriginal.style.width = "";
        campoProcessoOriginal.style.height = "";
        campoProcessoOriginal.style.overflow = "";
    }

    function getCampoProcessoOriginal() {
        return getInputProcessoOriginal()?.closest("mat-form-field") ?? null;
    }

    function getInputProcessoOriginal() {
        return document.querySelector(SELETORES.PROCESSO_INPUT);
    }


    // Busca dos processos


    async function buscarProcessos(processosTextarea) {
        const numerosProcessos = getNumerosProcessos(processosTextarea);
        const processosNaoEncontrados = [];

        atualizarContadorProcessos(
            0,
            numerosProcessos.length
        );

        if (numerosProcessos.length === 0) {
            console.warn("Nenhum número de processo informado.");
            return;
        }

        console.log(
            `Iniciando busca de ${numerosProcessos.length} processo(s).`
        );

        for (let i = 0; i < numerosProcessos.length; i++) {
            if (isBuscaCancelada()) {
                break;
            }

            const numeroProcesso = numerosProcessos[i];

            try {
                console.log(
                    `[${i + 1}/${numerosProcessos.length}] ` +
                    "Pesquisando processo:",
                    numeroProcesso
                );

                preencherInputProcessoOriginal(numeroProcesso);

                const primeiraOpcao = await waitPrimeiraOpcaoProcesso();

                console.log(
                    "Primeiro resultado encontrado:",
                    primeiraOpcao
                );

                await sleep(TEMPOS.ANTES_DE_SELECIONAR_PROCESSO);
                verificarBuscaCancelada();

                primeiraOpcao.click();

                console.log(
                    `[${i + 1}/${numerosProcessos.length}] ` +
                    "Clique realizado:",
                    numeroProcesso
                );

                try {
                    await waitAutocompleteFechar();
                } catch (erro) {
                    console.warn(
                        "O autocomplete não confirmou o fechamento. " +
                        "Continuando para o próximo processo.",
                        erro);
                    processosNaoEncontrados.push(numeroProcesso);
                }

                await sleep(TEMPOS.ENTRE_PROCESSOS);
            } catch (erro) {
                if (isErroBuscaCancelada(erro)) {
                    break;
                }

                if (
                    erro.message.startsWith(
                        "Nenhum resultado apareceu após"
                    )
                ) {
                    processosNaoEncontrados.push(numeroProcesso);
                }

                console.error(
                    `[${i + 1}/${numerosProcessos.length}] ` +
                    `Não foi possível selecionar ${numeroProcesso}:`,
                    erro
                );
            }

            atualizarContadorProcessos(
                i + 1,
                numerosProcessos.length
            );
        }

        document
            .querySelector(SELETORES.CONTADOR_PROCESSOS)
            ?.remove();

        if (isBuscaCancelada()) {
            console.log("Busca em lote cancelada.");
            return;
        }

        console.log("Busca em lote concluída.");

        processosTextarea.value = "";

        exibirProcessosNaoEncontrados(processosNaoEncontrados);

        processosTextarea.value =
            processosNaoEncontrados.join("\n");

        processosTextarea.dispatchEvent(
            new Event("input", {
                bubbles: true
            })
        );
    }

    function getNumerosProcessos(processosTextarea) {
        return processosTextarea.value
            .split(/\r?\n/)
            .map(valor => valor.trim())
            .filter(Boolean);
    }

    function preencherInputProcessoOriginal(numeroProcesso) {
        const inputProcessoOriginal = getInputProcessoOriginal();

        if (!inputProcessoOriginal) {
            throw new Error("Campo original de processo não encontrado.");
        }

        inputProcessoOriginal.focus({
            preventScroll: true
        });

        inputProcessoOriginal.value = numeroProcesso;

        inputProcessoOriginal.dispatchEvent(
            new InputEvent("input", {
                bubbles: true,
                inputType: "insertText",
                data: numeroProcesso
            })
        );
    }

    function exibirProcessosNaoEncontrados(numerosProcessos) {
        const buscaButton = document.querySelector(
            SELETORES.BUSCA_BOTAO
        );

        if (!buscaButton) {
            return;
        }

        let mensagem = document.querySelector(
            SELETORES.PROCESSOS_NAO_ENCONTRADOS
        );

        if (!mensagem) {
            mensagem = document.createElement("div");
            mensagem.id = IDS.PROCESSOS_NAO_ENCONTRADOS;

            buscaButton.insertAdjacentElement(
                "afterend",
                mensagem
            );
        }

        if (numerosProcessos.length === 0) {
            mensagem.remove();
            return;
        }

        mensagem.textContent =
            "Processos não encontrados: " +
            numerosProcessos.join(", ");
        mensagem.style.fontSize = '15px'
    }

    function atualizarContadorProcessos(atual, total) {
        const buscaButton = document.querySelector(
            SELETORES.BUSCA_BOTAO
        );

        if (!buscaButton) {
            return;
        }

        let contador = document.querySelector(
            SELETORES.CONTADOR_PROCESSOS
        );

        if (!contador) {
            contador = document.createElement("div");
            contador.id = IDS.CONTADOR_PROCESSOS;
            contador.style.fontSize = '15px'

            buscaButton.insertAdjacentElement(
                "afterend",
                contador
            );
        }

        contador.textContent =
            `${atual}/${total} processos procurados...`;
    }


    // Autocomplete


    function waitPrimeiraOpcaoProcesso(
        timeout = TEMPOS.AGUARDAR_OPCAO_PROCESSO
    ) {
        verificarBuscaCancelada();

        const opcaoExistente = getPrimeiraOpcaoProcesso();

        if (opcaoExistente) {
            return Promise.resolve(opcaoExistente);
        }

        return new Promise((resolve, reject) => {
            const finalizar = () => {
                observadorOpcoes.disconnect();
                clearInterval(intervaloCancelamentoId);
                clearTimeout(timeoutId);
            };

            const observadorOpcoes = new MutationObserver(() => {
                if (isBuscaCancelada()) {
                    finalizar();
                    reject(criarErroBuscaCancelada());
                    return;
                }

                const primeiraOpcao = getPrimeiraOpcaoProcesso();

                if (!primeiraOpcao) {
                    return;
                }

                finalizar();
                resolve(primeiraOpcao);
            });

            observadorOpcoes.observe(document.body, {
                childList: true,
                subtree: true
            });

            const intervaloCancelamentoId = setInterval(() => {
                if (!isBuscaCancelada()) {
                    return;
                }

                finalizar();
                reject(criarErroBuscaCancelada());
            }, TEMPOS.VERIFICAR_AUTOCOMPLETE);

            const timeoutId = setTimeout(() => {
                finalizar();

                reject(
                    new Error(
                        `Nenhum resultado apareceu após ${timeout} ms.`
                    )
                );
            }, timeout);
        });
    }

    function getPrimeiraOpcaoProcesso() {
        const inputProcessoOriginal = getInputProcessoOriginal();

        if (!inputProcessoOriginal) {
            return null;
        }

        const painelId = inputProcessoOriginal.getAttribute("aria-controls");

        if (!painelId) {
            return null;
        }

        const painel = document.getElementById(painelId);

        if (!painel) {
            return null;
        }

        painel.style.opacity = "0";
        painel.style.pointerEvents = "none";

        return painel.querySelector(SELETORES.PRIMEIRA_OPCAO_PROCESSO);
    }

    function waitAutocompleteFechar(
        timeout = TEMPOS.AGUARDAR_FECHAMENTO_AUTOCOMPLETE
    ) {
        const inputProcessoOriginal = getInputProcessoOriginal();

        if (!inputProcessoOriginal) {
            return Promise.reject(
                new Error("Campo original de processo não encontrado.")
            );
        }

        return new Promise((resolve, reject) => {
            const isAutocompleteFechado = () => {
                const painelId =
                    inputProcessoOriginal.getAttribute("aria-controls");

                const painel = painelId
                    ? document.getElementById(painelId)
                    : null;

                return (
                    inputProcessoOriginal.getAttribute("aria-expanded") !==
                    "true" ||
                    !painel
                );
            };

            if (isAutocompleteFechado()) {
                resolve();
                return;
            }

            const intervaloId = setInterval(() => {
                if (isBuscaCancelada()) {
                    clearInterval(intervaloId);
                    clearTimeout(timeoutId);
                    reject(criarErroBuscaCancelada());
                    return;
                }

                if (!isAutocompleteFechado()) {
                    return;
                }

                clearInterval(intervaloId);
                clearTimeout(timeoutId);
                resolve();
            }, TEMPOS.VERIFICAR_AUTOCOMPLETE);

            const timeoutId = setTimeout(() => {
                clearInterval(intervaloId);

                reject(
                    new Error(
                        `O autocomplete não fechou após ${timeout} ms.`
                    )
                );
            }, timeout);
        });
    }

    // Utils

    function sleep(milissegundos) {
        return new Promise(resolve => {
            setTimeout(resolve, milissegundos);
        });
    }


    // Bloqueio de interação durante a busca
    // Mantido isolado para facilitar remoção/substituição futura.


    const IDS_BLOQUEIO_INTERACAO = Object.freeze({
        PAGINA: "tm-bloqueio-interacao",
        CANCELAR_BOTAO: "tm-cancelar-busca-button"
    });

    const EVENTOS_BLOQUEADOS_DURANTE_BUSCA = Object.freeze([
        "pointerdown",
        "pointerup",
        "mousedown",
        "mouseup",
        "click",
        "auxclick",
        "dblclick",
        "contextmenu",
        "touchstart",
        "touchend",
        "keydown",
        "keyup",
        "keypress",
        "beforeinput",
        "paste",
        "drop"
    ]);

    let buscaCancelada = false;
    let observadorBloqueioInteracao = null;
    let reposicionamentoBloqueioAgendado = false;

    function bloquearInteracaoPagina() {
        buscaCancelada = false;

        if (document.getElementById(IDS_BLOQUEIO_INTERACAO.PAGINA)) {
            return;
        }

        const bloqueio = document.createElement("div");

        bloqueio.id = IDS_BLOQUEIO_INTERACAO.PAGINA;
        bloqueio.setAttribute("popover", "manual");

        Object.assign(bloqueio.style, {
            position: "fixed",
            inset: "0",
            width: "100vw",
            height: "100vh",
            margin: "0",
            padding: "0",
            border: "none",
            background: "rgba(0, 0, 0, 0.15)",
            cursor: "not-allowed"
        });

        const aviso = document.createElement("div");

        Object.assign(aviso.style, {
            position: "absolute",
            top: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "10px 16px",
            background: "white",
            border: "1px solid rgba(0, 0, 0, 0.30)",
            borderRadius: "6px",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.20)",
            font: "inherit",
            cursor: "default"
        });

        const mensagem = document.createElement("span");
        mensagem.textContent = "Busca em lote em andamento...";

        const cancelarButton = document.createElement("button");

        cancelarButton.type = "button";
        cancelarButton.id = IDS_BLOQUEIO_INTERACAO.CANCELAR_BOTAO;
        cancelarButton.textContent = "CANCELAR BUSCA";

        cancelarButton.className =
            "mdc-button " +
            "mat-mdc-button-base " +
            "compose-dialog-button " +
            "mdc-button--unelevated " +
            "mat-mdc-unelevated-button " +
            "mat-primary";

        aviso.appendChild(mensagem);
        aviso.appendChild(cancelarButton);
        bloqueio.appendChild(aviso);

        document.body.appendChild(bloqueio);
        bloqueio.showPopover();

        adicionarBloqueioEventosUsuario();
        observarNovosOverlays();
    }

    function liberarInteracaoPagina() {
        removerBloqueioEventosUsuario();

        observadorBloqueioInteracao?.disconnect();
        observadorBloqueioInteracao = null;
        reposicionamentoBloqueioAgendado = false;

        const bloqueio = document.getElementById(
            IDS_BLOQUEIO_INTERACAO.PAGINA
        );

        if (!bloqueio) {
            return;
        }

        if (bloqueio.matches(":popover-open")) {
            bloqueio.hidePopover();
        }

        bloqueio.remove();
    }

    function adicionarBloqueioEventosUsuario() {
        for (const tipoEvento of EVENTOS_BLOQUEADOS_DURANTE_BUSCA) {
            window.addEventListener(
                tipoEvento,
                bloquearEventoUsuario,
                true
            );
        }
    }

    function removerBloqueioEventosUsuario() {
        for (const tipoEvento of EVENTOS_BLOQUEADOS_DURANTE_BUSCA) {
            window.removeEventListener(
                tipoEvento,
                bloquearEventoUsuario,
                true
            );
        }
    }

    function bloquearEventoUsuario(evento) {
        if (!evento.isTrusted) {
            return;
        }

        const alvo = evento.target;

        const isCancelarBusca =
            alvo instanceof Element &&
            alvo.closest(
                `#${IDS_BLOQUEIO_INTERACAO.CANCELAR_BOTAO}`
            );

        if (
            isCancelarBusca &&
            (
                evento.type === "pointerdown" ||
                evento.type === "mousedown" ||
                evento.type === "touchstart" ||
                (
                    evento.type === "keydown" &&
                    (evento.key === "Enter" || evento.key === " ")
                )
            )
        ) {
            cancelarBuscaEmAndamento();
        }

        evento.preventDefault();
        evento.stopImmediatePropagation();
    }

    function cancelarBuscaEmAndamento() {
        if (buscaCancelada) {
            return;
        }

        buscaCancelada = true;

        const cancelarButton = document.getElementById(
            IDS_BLOQUEIO_INTERACAO.CANCELAR_BOTAO
        );

        if (cancelarButton) {
            cancelarButton.disabled = true;
            cancelarButton.textContent = "CANCELANDO...";
        }

        const bloqueio = document.getElementById(
            IDS_BLOQUEIO_INTERACAO.PAGINA
        );

        const mensagem = bloqueio?.querySelector("span");

        if (mensagem) {
            mensagem.textContent = "Cancelando busca em lote...";
        }
    }

    function observarNovosOverlays() {
        observadorBloqueioInteracao?.disconnect();

        observadorBloqueioInteracao = new MutationObserver(() => {
            trazerBloqueioParaFrente();
        });

        observadorBloqueioInteracao.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    function trazerBloqueioParaFrente() {
        if (reposicionamentoBloqueioAgendado) {
            return;
        }

        reposicionamentoBloqueioAgendado = true;

        requestAnimationFrame(() => {
            reposicionamentoBloqueioAgendado = false;

            const bloqueio = document.getElementById(
                IDS_BLOQUEIO_INTERACAO.PAGINA
            );

            if (!bloqueio || !bloqueio.matches(":popover-open")) {
                return;
            }

            bloqueio.hidePopover();
            bloqueio.showPopover();
        });
    }

    function isBuscaCancelada() {
        return buscaCancelada || !isPaginaCorreta();
    }

    function verificarBuscaCancelada() {
        if (isBuscaCancelada()) {
            throw criarErroBuscaCancelada();
        }
    }

    function criarErroBuscaCancelada() {
        const erro = new Error("Busca em lote cancelada.");
        erro.name = "BuscaCanceladaError";
        return erro;
    }

    function isErroBuscaCancelada(erro) {
        return erro?.name === "BuscaCanceladaError";
    }
})();
