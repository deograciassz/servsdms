// ===== DADOS =====

// Perfis de exemplo, só pra página não começar vazia
const exemplos = [
    { id: "ex1", nome: "Gustavo Golinks", profissao: "Encanador", cidade: "Campinas", estado: "SP",
      descricao: "Conserto de vazamentos, troca de torneiras e desentupimento.", soma: 54, total: 12, exemplo: true },
    { id: "ex2", nome: "Murilo", profissao: "Eletricista", cidade: "Curitiba", estado: "PR",
      descricao: "Instalações residenciais, quadro de força, chuveiros e iluminação.", soma: 39, total: 8, exemplo: true },
    { id: "ex3", nome: "Luis", profissao: "Pedreiro", cidade: "Belo Horizonte", estado: "MG",
      descricao: "Reformas, reboco, assentamento de piso e pequenas construções.", soma: 42, total: 10, exemplo: true },
    { id: "ex4", nome: "Muryllo", profissao: "Pintora", cidade: "Recife", estado: "PE",
      descricao: "Pintura interna e externa, textura e acabamento.", soma: 28, total: 6, exemplo: true },
    { id: "ex5", nome: "kaua", profissao: "Marceneiro", cidade: "Porto Alegre", estado: "RS",
      descricao: "Móveis sob medida, ajuste de portas e montagem de armários.", soma: 33, total: 7, exemplo: true },
    { id: "ex6", nome: "Jenny", profissao: "Jardineira", cidade: "Goiânia", estado: "GO",
      descricao: "Poda, plantio, corte de grama e manutenção de jardins.", soma: 22, total: 5, exemplo: true }
];

// Por enquanto salva no navegador (depois vai ser com o Flask)
function ler(chave, padrao) {
    try {
        const salvo = localStorage.getItem(chave);
        if (salvo) {
            return JSON.parse(salvo);
        }
    } catch (erro) {
        console.log("Não deu pra ler os dados", erro);
    }
    return padrao;
}

function salvar(chave, valor) {
    try {
        localStorage.setItem(chave, JSON.stringify(valor));
    } catch (erro) {
        console.log("Não deu pra salvar os dados", erro);
    }
}

let cadastrados = ler("maocerta-perfis", []);
let votos = ler("maocerta-votos", {});
let idAberto = null;
let idNovo = null;

// ===== ELEMENTOS DA PÁGINA =====
const campoBusca = document.getElementById("campo-busca");
const lista = document.getElementById("lista");
const filtros = document.getElementById("filtros");
const modalCadastro = document.getElementById("modal-cadastro");
const modalPerfil = document.getElementById("modal-perfil");
const formCadastro = document.getElementById("form-cadastro");
const botoesVoto = document.querySelectorAll("#votar button");

// ===== FUNÇÕES DE AJUDA =====
function pegarProfissionais() {
    return exemplos.concat(cadastrados);
}

// Calcula a média (o voto de quem está usando entra na conta)
function calcularNota(pessoa) {
    let soma = pessoa.soma || 0;
    let total = pessoa.total || 0;

    if (votos[pessoa.id]) {
        soma = soma + votos[pessoa.id];
        total = total + 1;
    }

    let media = 0;
    if (total > 0) {
        media = soma / total;
    }

    return { media: media, total: total };
}

// Pra "mecanico" achar "Mecânico"
function tirarAcento(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

function pegarIniciais(nome) {
    const partes = nome.split(" ").filter(parte => parte !== "");
    let iniciais = partes[0][0];

    if (partes.length > 1) {
        iniciais += partes[partes.length - 1][0];
    }

    return iniciais.toUpperCase();
}

// Cada nome fica sempre com a mesma cor
function pegarCor(nome) {
    const cores = ["#fde047", "#fdba74", "#86efac", "#93c5fd", "#d8b4fe"];
    let soma = 0;

    for (let i = 0; i < nome.length; i++) {
        soma += nome.charCodeAt(i);
    }

    return cores[soma % cores.length];
}

// Uso textContent pra ninguém conseguir colocar código no cadastro
function criar(tag, classe, texto) {
    const elemento = document.createElement(tag);
    elemento.className = classe;
    elemento.textContent = texto;
    return elemento;
}

function criarEstrelas(pessoa) {
    const nota = calcularNota(pessoa);
    const div = criar("div", "nota", "");

    const estrelas = criar("span", "estrelas", "★★★★★");
    const cheias = criar("span", "estrelas-cheias", "★★★★★");
    cheias.style.width = (nota.media / 5 * 100) + "%";
    estrelas.appendChild(cheias);
    div.appendChild(estrelas);

    if (nota.total === 0) {
        div.appendChild(criar("span", "", "Sem avaliações ainda"));
    } else {
        const palavra = nota.total === 1 ? "avaliação" : "avaliações";
        div.appendChild(criar("strong", "", nota.media.toFixed(1).replace(".", ",")));
        div.appendChild(criar("span", "", "(" + nota.total + " " + palavra + ")"));
    }

    return div;
}

// ===== LISTA E PESQUISA =====
function criarCartao(pessoa) {
    const cartao = criar("div", "cartao", "");
    if (pessoa.id === idNovo) {
        cartao.classList.add("novo");
    }

    const foto = criar("div", "foto", pegarIniciais(pessoa.nome));
    foto.style.backgroundColor = pegarCor(pessoa.nome);

    const botao = criar("button", "btn btn-azul", "Ver perfil e avaliar");
    botao.type = "button";
    botao.addEventListener("click", function () {
        abrirPerfil(pessoa.id);
    });

    cartao.appendChild(foto);
    cartao.appendChild(criar("h3", "", pessoa.nome));
    cartao.appendChild(criar("p", "profissao", pessoa.profissao));
    cartao.appendChild(criarEstrelas(pessoa));
    cartao.appendChild(criar("p", "cidade", pessoa.cidade + " - " + pessoa.estado));
    cartao.appendChild(criar("p", "descricao", pessoa.descricao));

    if (pessoa.exemplo) {
        cartao.appendChild(criar("span", "etiqueta", "Exemplo"));
    }

    cartao.appendChild(botao);
    return cartao;
}

function mostrarLista() {
    const ignorar = ["em", "de", "da", "do", "na", "no"];
    const palavras = tirarAcento(campoBusca.value)
        .split(" ")
        .filter(palavra => palavra !== "" && !ignorar.includes(palavra));

    const achados = pegarProfissionais().filter(function (pessoa) {
        const texto = tirarAcento(pessoa.nome + " " + pessoa.profissao + " " + pessoa.cidade + " " + pessoa.estado);
        return palavras.every(palavra => texto.includes(palavra));
    });

    // Quem tem a nota maior aparece primeiro
    achados.sort((a, b) => calcularNota(b).media - calcularNota(a).media);

    lista.innerHTML = "";
    achados.forEach(function (pessoa) {
        lista.appendChild(criarCartao(pessoa));
    });

    document.getElementById("sem-resultado").hidden = achados.length > 0;
    document.getElementById("contador").textContent =
        achados.length + (achados.length === 1 ? " encontrado" : " encontrados");
    document.getElementById("titulo-lista").textContent =
        campoBusca.value.trim() === "" ? "A galera que resolve" : "Olha quem apareceu";
}

function mostrarFiltros() {
    const profissoes = ["Todos"];

    pegarProfissionais().forEach(function (pessoa) {
        const jaTem = profissoes.some(nome => tirarAcento(nome) === tirarAcento(pessoa.profissao));
        if (!jaTem) {
            profissoes.push(pessoa.profissao);
        }
    });

    filtros.innerHTML = "";
    profissoes.forEach(function (nome) {
        const valor = nome === "Todos" ? "" : nome;
        const botao = criar("button", "filtro", nome);
        botao.type = "button";

        if (tirarAcento(campoBusca.value) === tirarAcento(valor)) {
            botao.classList.add("ativo");
        }

        botao.addEventListener("click", function () {
            campoBusca.value = valor;
            atualizarPagina();
        });

        filtros.appendChild(botao);
    });
}

function atualizarPagina() {
    mostrarFiltros();
    mostrarLista();
}

// ===== PERFIL E VOTO =====
function pintarEstrelas(quantidade) {
    botoesVoto.forEach(function (botao, indice) {
        botao.classList.toggle("marcada", indice < quantidade);
    });
}

function atualizarPerfil() {
    const pessoa = pegarProfissionais().find(item => item.id === idAberto);
    const foto = document.getElementById("perfil-foto");

    foto.textContent = pegarIniciais(pessoa.nome);
    foto.style.backgroundColor = pegarCor(pessoa.nome);
    document.getElementById("perfil-nome").textContent = pessoa.nome;
    document.getElementById("perfil-profissao").textContent = pessoa.profissao;
    document.getElementById("perfil-cidade").textContent = pessoa.cidade + " - " + pessoa.estado;
    document.getElementById("perfil-descricao").textContent = pessoa.descricao;

    const nota = document.getElementById("perfil-nota");
    nota.innerHTML = "";
    nota.appendChild(criarEstrelas(pessoa));

    const meuVoto = votos[pessoa.id] || 0;
    pintarEstrelas(meuVoto);
    document.getElementById("texto-voto").textContent = meuVoto
        ? "Você deu " + meuVoto + " de 5. Toque em outra estrela para mudar."
        : "Toque em uma estrela para avaliar.";

    const link = document.getElementById("perfil-whatsapp");
    link.hidden = !pessoa.whatsapp;
    if (pessoa.whatsapp) {
        link.href = "https://wa.me/55" + pessoa.whatsapp;
    }
}

function abrirPerfil(id) {
    idAberto = id;
    atualizarPerfil();
    modalPerfil.showModal();
}

botoesVoto.forEach(function (botao, indice) {
    const nota = indice + 1;

    botao.addEventListener("mouseenter", function () {
        pintarEstrelas(nota);
    });

    botao.addEventListener("click", function () {
        votos[idAberto] = nota;
        salvar("maocerta-votos", votos);
        atualizarPerfil();
        atualizarPagina();
    });
});

document.getElementById("votar").addEventListener("mouseleave", function () {
    pintarEstrelas(votos[idAberto] || 0);
});

// ===== CADASTRO =====
const estados = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
    "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

estados.forEach(function (uf) {
    document.getElementById("estado").appendChild(new Option(uf, uf));
});

function mostrarAviso(texto) {
    const aviso = document.getElementById("aviso");
    aviso.textContent = texto;
    aviso.hidden = false;

    setTimeout(function () {
        aviso.hidden = true;
    }, 3000);
}

formCadastro.addEventListener("submit", function (evento) {
    evento.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    let profissao = document.getElementById("profissao").value.trim();
    const cidade = document.getElementById("cidade").value.trim();
    const estado = document.getElementById("estado").value;
    const whatsapp = document.getElementById("whatsapp").value.replace(/\D/g, "");
    const descricao = document.getElementById("descricao").value.trim();
    const erro = document.getElementById("erro");

    if (nome === "" || profissao === "" || cidade === "" || descricao === "") {
        erro.textContent = "Preenche todos os campos obrigatórios.";
        return;
    }

    if (whatsapp !== "" && whatsapp.length !== 10 && whatsapp.length !== 11) {
        erro.textContent = "Coloca o WhatsApp com DDD (10 ou 11 números).";
        return;
    }

    // Deixa a primeira letra maiúscula
    profissao = profissao[0].toUpperCase() + profissao.slice(1);

    const novo = {
        id: "p" + Date.now(),
        nome: nome,
        profissao: profissao,
        cidade: cidade,
        estado: estado,
        whatsapp: whatsapp,
        descricao: descricao
    };

    cadastrados.push(novo);
    salvar("maocerta-perfis", cadastrados);

    idNovo = novo.id;
    erro.textContent = "";
    formCadastro.reset();
    modalCadastro.close();
    campoBusca.value = "";
    atualizarPagina();
    mostrarAviso("Pronto, seu perfil foi criado!");
    document.querySelector(".cartao.novo").scrollIntoView({ block: "center" });
});

// ===== EVENTOS =====
campoBusca.addEventListener("input", atualizarPagina);

document.getElementById("form-busca").addEventListener("submit", function (evento) {
    evento.preventDefault();
    atualizarPagina();
    document.getElementById("profissionais").scrollIntoView();
});

document.querySelectorAll(".abrir-cadastro").forEach(function (botao) {
    botao.addEventListener("click", function () {
        modalCadastro.showModal();
    });
});

document.querySelectorAll(".fechar").forEach(function (botao) {
    botao.addEventListener("click", function () {
        botao.closest("dialog").close();
    });
});

atualizarPagina();