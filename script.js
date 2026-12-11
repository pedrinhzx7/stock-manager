
// STOCK MANAGER 1.0

const $ = id => document.getElementById(id);

const CHAVE_STORAGE = "stockManager_v1";

const moeda = valor =>
    valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

function dadosIniciais() {
    return {
        produtos: [
            {
                id: "1",
                nome: "Coca-Cola 2L",
                categoria: "Refrigerantes",
                quantidade: 48,
                preco: 10
            },
            {
                id: "2",
                nome: "Água mineral 500ml",
                categoria: "Águas",
                quantidade: 120,
                preco: 2.50
            },
            {
                id: "3",
                nome: "Guaraná 2L",
                categoria: "Refrigerantes",
                quantidade: 35,
                preco: 8
            },
            {
                id: "4",
                nome: "Red Bull 250ml",
                categoria: "Energéticos",
                quantidade: 5,
                preco: 12
            }
        ],
        historico: [],
        estoqueMinimo: 10
    };
}

// ARMAZENAMENTO

function carregarDados() {
    try {
        const salvo = localStorage.getItem(CHAVE_STORAGE);

        if (salvo) {
            const dados = JSON.parse(salvo);

            if (
                Array.isArray(dados.produtos) &&
                Array.isArray(dados.historico) &&
                Number.isInteger(dados.estoqueMinimo)
            ) {
                return dados;
            }
        }
    } catch (erro) {
        console.warn("Não foi possível carregar os dados.", erro);
    }

    return dadosIniciais();
}

let estado = carregarDados();

function salvarDados() {
    try {
        localStorage.setItem(
            CHAVE_STORAGE,
            JSON.stringify(estado)
        );

        return true;

    } catch (erro) {
        console.error(erro);
        return false;
    }
}

function salvarEAtualizar(mensagem) {
    const salvo = salvarDados();

    atualizarTudo();

    if (salvo) {
        notificar(mensagem);
    } else {
        notificar(
            "Alteração realizada, mas o navegador não salvou os dados.",
            true
        );
    }
}

// SEGURANÇA DOS TEXTOS

function escapar(valor) {
    const caracteres = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    };

    return String(valor).replace(
        /[&<>"']/g,
        caractere => caracteres[caractere]
    );
}

// NAVEGAÇÃO

function abrirPagina(pagina) {

    const destino = $(pagina);

    if (!destino) return;

    document.querySelectorAll(".page").forEach(secao => {
        secao.hidden = true;
    });

    destino.hidden = false;

    document.querySelectorAll(".nav-item").forEach(botao => {
        botao.classList.toggle(
            "active",
            botao.dataset.page === pagina
        );
    });

    const titulos = {
        dashboard: "Dashboard",
        produtos: "Produtos",
        entradas: "Entradas de estoque",
        saidas: "Saídas de estoque",
        relatorios: "Relatórios",
        configuracoes: "Configurações"
    };

    $("page-title").textContent = titulos[pagina];

    window.scrollTo(0, 0);
}

document.querySelectorAll("[data-page]").forEach(botao => {
    botao.addEventListener("click", () => {
        abrirPagina(botao.dataset.page);
    });
});

document.querySelectorAll("[data-go]").forEach(botao => {
    botao.addEventListener("click", () => {
        abrirPagina(botao.dataset.go);
    });
});

// NOTIFICAÇÕES

let tempoNotificacao;

function notificar(mensagem, erro = false) {

    const elemento = $("notificacao");

    elemento.textContent = mensagem;

    elemento.className = erro ? "show error" : "show";

    clearTimeout(tempoNotificacao);

    tempoNotificacao = setTimeout(() => {
        elemento.className = "";
    }, 3500);
}

// STATUS DO ESTOQUE

function statusProduto(quantidade) {

    if (quantidade === 0) {
        return `
            <span class="status status-empty">
                Sem estoque
            </span>
        `;
    }

    if (quantidade <= estado.estoqueMinimo) {
        return `
            <span class="status status-low">
                Estoque baixo
            </span>
        `;
    }

    return `
        <span class="status status-ok">
            Disponível
        </span>
    `;
}

// DASHBOARD

function atualizarDashboard() {

    const produtos = estado.produtos;

    const totalItens = produtos.reduce(
        (total, produto) => total + produto.quantidade,
        0
    );

    const valorTotal = produtos.reduce(
        (total, produto) =>
            total + produto.quantidade * produto.preco,
        0
    );

    const estoqueBaixo = produtos.filter(
        produto => produto.quantidade <= estado.estoqueMinimo
    ).length;

    $("total-produtos").textContent = produtos.length;

    $("total-itens").textContent =
        totalItens.toLocaleString("pt-BR");

    $("estoque-baixo").textContent = estoqueBaixo;

    $("valor-estoque").textContent = moeda(valorTotal);

    $("dashboard-lista").innerHTML = produtos.length
        ? produtos.map(produto => criarLinha(produto)).join("")
        : `
            <tr>
                <td colspan="5" class="empty">
                    Nenhum produto cadastrado.
                </td>
            </tr>
        `;

    atualizarUltimasMovimentacoes();
}

// TABELA DE PRODUTOS

function criarLinha(produto, acoes = false) {

    return `
        <tr>

            <td>
                <strong>${escapar(produto.nome)}</strong>
            </td>

            <td>${escapar(produto.categoria)}</td>

            <td>${produto.quantidade}</td>

            <td>${moeda(produto.preco)}</td>

            <td>${statusProduto(produto.quantidade)}</td>

            ${acoes ? `
                <td>
                    <div class="actions">

                        <button
                            class="btn primary btn-small"
                            data-editar="${escapar(produto.id)}">
                            Editar
                        </button>

                        <button
                            class="btn danger btn-small"
                            data-excluir="${escapar(produto.id)}">
                            Excluir
                        </button>

                    </div>
                </td>
            ` : ""}

        </tr>
    `;
}

function atualizarProdutos() {

    const pesquisa = $("pesquisa")
        .value
        .trim()
        .toLowerCase();

    const encontrados = estado.produtos.filter(produto => {

        const nome = produto.nome.toLowerCase();

        const categoria = produto.categoria.toLowerCase();

        return nome.includes(pesquisa) ||
            categoria.includes(pesquisa);
    });

    $("lista-produtos").innerHTML = encontrados.length
        ? encontrados.map(
            produto => criarLinha(produto, true)
        ).join("")
        : `
            <tr>
                <td colspan="6" class="empty">
                    Nenhum produto encontrado.
                </td>
            </tr>
        `;
}

$("pesquisa").addEventListener("input", atualizarProdutos);

// CADASTRO DE PRODUTOS

function gerarId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

function abrirCadastro(id = null) {

    $("form-produto").reset();

    $("produto-id").value = "";

    $("quantidade").disabled = false;

    $("modal-titulo").textContent = "Cadastrar produto";

    if (id !== null) {

        const produto = estado.produtos.find(
            item => item.id === id
        );

        if (!produto) return;

        $("modal-titulo").textContent = "Editar produto";

        $("produto-id").value = produto.id;

        $("nome").value = produto.nome;

        $("categoria").value = produto.categoria;

        $("quantidade").value = produto.quantidade;

        $("quantidade").disabled = true;

        $("preco").value = produto.preco;
    }

    $("modal-produto").showModal();
}

$("novo-produto").addEventListener("click", () => {
    abrirCadastro();
});

function fecharModal() {
    $("modal-produto").close();
}

$("fechar-modal").addEventListener("click", fecharModal);

$("cancelar-modal").addEventListener("click", fecharModal);

$("form-produto").addEventListener("submit", evento => {

    evento.preventDefault();

    const id = $("produto-id").value;

    const nome = $("nome").value.trim();

    const categoria = $("categoria").value.trim();

    const quantidade = Number($("quantidade").value);

    const preco = Number($("preco").value);

    if (
        !nome ||
        !categoria ||
        !Number.isSafeInteger(quantidade) ||
        quantidade < 0 ||
        !Number.isFinite(preco) ||
        preco < 0
    ) {
        alert("Preencha corretamente todos os campos.");
        return;
    }

    const duplicado = estado.produtos.some(produto =>
        produto.id !== id &&
        produto.nome.toLowerCase() === nome.toLowerCase()
    );

    if (duplicado) {
        alert("Já existe um produto com esse nome.");
        return;
    }

    let mensagem;

    if (id) {

        const produto = estado.produtos.find(
            item => item.id === id
        );

        if (!produto) return;

        produto.nome = nome;
        produto.categoria = categoria;
        produto.preco = preco;

        mensagem = "Produto atualizado com sucesso!";

    } else {

        const produto = {
            id: gerarId(),
            nome,
            categoria,
            quantidade,
            preco
        };

        estado.produtos.push(produto);

        if (quantidade > 0) {
            adicionarHistorico(
                produto,
                "Entrada",
                quantidade,
                "Estoque inicial do cadastro"
            );
        }

        mensagem = "Produto cadastrado com sucesso!";
    }

    fecharModal();

    salvarEAtualizar(mensagem);
});

// EXCLUSÃO DE PRODUTOS

function excluirProduto(id) {

    const produto = estado.produtos.find(
        item => item.id === id
    );

    if (!produto) return;

    if (produto.quantidade > 0) {
        notificar(
            "Registre a saída do estoque antes de excluir.",
            true
        );

        return;
    }

    const confirmado = confirm(
        `Deseja realmente excluir ${produto.nome}?`
    );

    if (!confirmado) return;

    estado.produtos = estado.produtos.filter(
        item => item.id !== id
    );

    salvarEAtualizar("Produto excluído com sucesso!");
}

$("lista-produtos").addEventListener("click", evento => {

    const editar = evento.target.closest("[data-editar]");

    const excluir = evento.target.closest("[data-excluir]");

    if (editar) {
        abrirCadastro(editar.dataset.editar);
    }

    if (excluir) {
        excluirProduto(excluir.dataset.excluir);
    }
});

// ENTRADAS E SAÍDAS

function atualizarSelects() {

    ["produto-entrada", "produto-saida"].forEach(id => {

        const select = $(id);

        const anterior = select.value;

        select.innerHTML = `
            <option value="">Selecione um produto</option>
        `;

        estado.produtos.forEach(produto => {

            const opcao = document.createElement("option");

            opcao.value = produto.id;

            opcao.textContent =
                `${produto.nome} (${produto.quantidade} un.)`;

            select.appendChild(opcao);
        });

        if (
            estado.produtos.some(
                produto => produto.id === anterior
            )
        ) {
            select.value = anterior;
        }
    });
}

function adicionarHistorico(
    produto,
    tipo,
    quantidade,
    observacao
) {

    estado.historico.unshift({
        id: gerarId(),
        produto: produto.nome,
        tipo,
        quantidade,
        observacao: observacao || "Sem observação",
        data: new Date().toISOString()
    });
}

function registrarMovimento(tipo) {

    const entrada = tipo === "Entrada";

    const sufixo = entrada ? "entrada" : "saida";

    const id = $(`produto-${sufixo}`).value;

    const quantidade = Number(
        $(`qtd-${sufixo}`).value
    );

    const observacao =
        $(`motivo-${sufixo}`).value.trim();

    const produto = estado.produtos.find(
        item => item.id === id
    );

    if (
        !produto ||
        !Number.isSafeInteger(quantidade) ||
        quantidade <= 0
    ) {
        notificar("Informe um produto e quantidade válida.", true);
        return;
    }

    if (!entrada && quantidade > produto.quantidade) {

        notificar("Quantidade insuficiente em estoque!", true);

        return;
    }

    const novoEstoque = entrada
        ? produto.quantidade + quantidade
        : produto.quantidade - quantidade;

    if (!Number.isSafeInteger(novoEstoque)) {
        notificar("Quantidade fora do limite permitido.", true);
        return;
    }

    produto.quantidade = novoEstoque;

    adicionarHistorico(
        produto,
        tipo,
        quantidade,
        observacao
    );

    $(`form-${sufixo}`).reset();

    salvarEAtualizar(
        `${tipo} registrada com sucesso!`
    );
}

$("form-entrada").addEventListener("submit", evento => {

    evento.preventDefault();

    registrarMovimento("Entrada");
});

$("form-saida").addEventListener("submit", evento => {

    evento.preventDefault();

    registrarMovimento("Saída");
});

// HISTÓRICO E RELATÓRIOS

function formatarData(data) {
    return new Date(data).toLocaleString("pt-BR");
}

function atualizarUltimasMovimentacoes() {

    const recentes = estado.historico.slice(0, 5);

    $("ultimas-movimentacoes").innerHTML = recentes.length
        ? recentes.map(movimento => {

            const entrada = movimento.tipo === "Entrada";

            return `
                <div class="movimento">

                    <div>
                        <strong>
                            ${escapar(movimento.produto)}
                        </strong>

                        <small>
                            ${escapar(formatarData(movimento.data))}
                        </small>
                    </div>

                    <span class="${
                        entrada ? "entrada-texto" : "saida-texto"
                    }">
                        ${entrada ? "+" : "-"}
                        ${movimento.quantidade} un.
                    </span>

                </div>
            `;

        }).join("")
        : `
            <p class="empty">
                Nenhuma movimentação registrada.
            </p>
        `;
}

function atualizarRelatorios() {

    const entradas = estado.historico
        .filter(item => item.tipo === "Entrada")
        .reduce((total, item) => total + item.quantidade, 0);

    const saidas = estado.historico
        .filter(item => item.tipo === "Saída")
        .reduce((total, item) => total + item.quantidade, 0);

    $("relatorio-entradas").textContent = entradas;

    $("relatorio-saidas").textContent = saidas;

    $("historico").innerHTML = estado.historico.length
        ? estado.historico.map(item => `

            <tr>

                <td>
                    ${escapar(formatarData(item.data))}
                </td>

                <td>${escapar(item.produto)}</td>

                <td>
                    <span class="status ${
                        item.tipo === "Entrada"
                            ? "status-ok"
                            : "status-empty"
                    }">
                        ${escapar(item.tipo)}
                    </span>
                </td>

                <td>${item.quantidade}</td>

                <td>${escapar(item.observacao)}</td>

            </tr>

        `).join("")
        : `
            <tr>
                <td colspan="5" class="empty">
                    Nenhuma movimentação registrada.
                </td>
            </tr>
        `;
}

// EXPORTAÇÃO PARA EXCEL (CSV)

function prepararCelula(valor) {

    let texto = String(valor);

    if (/^\s*[=+\-@]/.test(texto)) {
        texto = "'" + texto;
    }

    return '"' + texto.replace(/"/g, '""') + '"';
}

function baixarCSV(nome, linhas) {

    const conteudo = linhas.map(linha =>
        linha.map(prepararCelula).join(";")
    ).join("\r\n");

    const arquivo = new Blob(
        ["\uFEFF", conteudo],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(arquivo);

    const link = document.createElement("a");

    link.href = url;

    link.download = nome;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$("exportar-estoque").addEventListener("click", () => {

    const linhas = [
        [
            "Produto",
            "Categoria",
            "Quantidade",
            "Preço unitário",
            "Valor total"
        ],

        ...estado.produtos.map(produto => [
            produto.nome,
            produto.categoria,
            produto.quantidade,
            produto.preco.toFixed(2).replace(".", ","),
            (produto.preco * produto.quantidade)
                .toFixed(2).replace(".", ",")
        ])
    ];

    baixarCSV("stock-manager-estoque.csv", linhas);

    notificar("Arquivo de estoque gerado!");
});

$("exportar-historico").addEventListener("click", () => {

    const linhas = [
        [
            "Data",
            "Produto",
            "Tipo",
            "Quantidade",
            "Observação"
        ],

        ...estado.historico.map(item => [
            formatarData(item.data),
            item.produto,
            item.tipo,
            item.quantidade,
            item.observacao
        ])
    ];

    baixarCSV("stock-manager-historico.csv", linhas);

    notificar("Arquivo de histórico gerado!");
});

// CONFIGURAÇÕES

$("form-configuracoes").addEventListener("submit", evento => {

    evento.preventDefault();

    const limite = Number($("estoque-minimo").value);

    if (!Number.isSafeInteger(limite) || limite < 0) {

        notificar("Informe um limite válido.", true);

        return;
    }

    estado.estoqueMinimo = limite;

    salvarEAtualizar("Configurações salvas!");
});

$("restaurar").addEventListener("click", () => {

    const confirmado = confirm(
        "Todos os produtos e movimentações serão substituídos " +
        "pelos dados iniciais. Deseja continuar?"
    );

    if (!confirmado) return;

    estado = dadosIniciais();

    $("pesquisa").value = "";

    salvarEAtualizar("Dados de demonstração restaurados!");
});

// ATUALIZAÇÃO GERAL DO SISTEMA

function atualizarTudo() {

    atualizarDashboard();

    atualizarProdutos();

    atualizarSelects();

    atualizarRelatorios();

    $("estoque-minimo").value = estado.estoqueMinimo;
}

// INICIALIZAÇÃO

atualizarTudo();
