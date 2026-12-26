(() => {
    "use strict";

    const $ = (seletor) => document.querySelector(seletor);

    let produtos = [];
    let categorias = [];
    let categoriaAtual = "todas";
    let ultimoFoco = null;

    function escapar(valor = "") {
        return String(valor).replace(/[&<>"']/g, c => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
        })[c]);
    }

    // WhatsApp: somente a mensagem de interesse e o nome do produto.
    function urlWhatsApp(produto) {
        const mensagem = `Olá! Tenho interesse no produto "${produto.nome}". Gostaria de mais informações.`;

        return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(mensagem)}`;
    }

    function nomeCategoria(produto) {
        const categoria = categorias.find(c => String(c.id) === String(produto.categoria_id));
        return categoria?.nome || "Personalizados";
    }

    function configurarContatos() {
        const whatsapp = `https://wa.me/${CONFIG.whatsapp}`;

        $("#social-whatsapp").href = whatsapp;
        $("#whatsapp-flutuante").href = whatsapp;
        $("#rodape-whatsapp").href = whatsapp;
        $("#social-instagram").href = CONFIG.instagram;
        $("#rodape-instagram").href = CONFIG.instagram;
        $("#ano-atual").textContent = new Date().getFullYear();
    }

    // ---------- CARREGAMENTO ----------

    async function carregarDados() {
        try {
            [produtos, categorias] = await Promise.all([
                WMDB.listarProdutos(),
                WMDB.listarCategorias()
            ]);

            const ocupadas = new Set(produtos.filter(p => p.ativo !== false).map(p => String(p.categoria_id)));
            categorias = categorias.filter(c => c.ativa !== false && ocupadas.has(String(c.id)))
                .sort((a,b) => WMCapas.ordem(a) - WMCapas.ordem(b));
            pronto = true;
            restaurarCesta();
            if ($("#colecoes")) montarVitrine();
            if ($("#categorias")) {
                renderizarCategorias();
                const id = new URLSearchParams(location.search).get("categoria");
                const filtro = [...$("#categorias").children].find(b => b.dataset.categoria === id);
                if (filtro) filtro.click();
                else renderizarProdutos();
            }

        } catch (erro) {
            console.error(erro);
            if (!$("#produtos")) {
                if ($("#colecoes")) $("#colecoes").textContent = "Não foi possível carregar as categorias. Tente novamente em instantes.";
                return;
            }

            const categoriasArea = $("#categorias .carregando-categorias");
            if (categoriasArea) categoriasArea.remove();

            $("#produtos").innerHTML = `
                <div class="mensagem-carregamento mensagem-erro">
                    Não foi possível carregar o catálogo.
                    <small>${"Confira sua conexão e recarregue a página."}</small>
                </div>`;

            $("#contador-produtos").textContent = "Erro ao carregar";
        }
    }

    // ---------- CATEGORIAS ----------

    function renderizarCategorias() {
        const area = $("#categorias");

        area.innerHTML = '<button type="button" class="categoria-filtro ativo" data-categoria="todas">Todas</button>';

        categorias.forEach(categoria => {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "categoria-filtro";
            botao.dataset.categoria = categoria.id;
            botao.textContent = categoria.nome;
            area.appendChild(botao);
        });

        area.addEventListener("click", evento => {
            const botao = evento.target.closest(".categoria-filtro");
            if (!botao) return;

            categoriaAtual = botao.dataset.categoria;

            area.querySelectorAll(".categoria-filtro").forEach(item => {
                item.classList.toggle("ativo", item === botao);
            });

            botao.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
            renderizarProdutos();
        });
    }

    // ---------- CARDS ----------

    function criarCard(produto) {
        const card = document.createElement("article");
        card.className = "produto-card";
        card.dataset.produtoId = produto.id;

        card.innerHTML = `
            <div class="produto-imagem">
                ${produto.destaque ? '<span class="produto-badge">Destaque</span>' : ""}
                <img src="${escapar(produto.imagem_url || "")}"
                     alt="${escapar(produto.nome)}"
                     loading="lazy">
            </div>

            <div class="produto-info">
                <span class="produto-categoria">${escapar(nomeCategoria(produto))}</span>
                <h3 class="produto-nome">${escapar(produto.nome)}</h3>
                <button type="button" class="botao botao-primario botao-produto">
                    Mais informações
                </button>
            </div>
        `;

        const imagem = card.querySelector("img");

        function semImagem() {
            imagem.style.display = "none";

            const container = card.querySelector(".produto-imagem");
            if (!container.querySelector(".placeholder-imagem")) {
                const aviso = document.createElement("div");
                aviso.className = "placeholder-imagem";
                aviso.innerHTML = "<span>Imagem indisponível</span>";
                container.appendChild(aviso);
            }
        }

        imagem.addEventListener("error", semImagem);
        if (!produto.imagem_url) semImagem();

        // O card inteiro abre o modal, como no site oficial
        card.addEventListener("click", () => abrirModal(produto));

        return card;
    }

    function renderizarProdutos() {
        const area = $("#produtos");
        const vazio = $("#mensagem-vazia");

        const filtrados = produtos
            .filter(p => p.ativo !== false && corresponde(p) &&
                (categoriaAtual === "todas" || String(p.categoria_id) === String(categoriaAtual)))
            .sort((a, b) => Number(b.destaque) - Number(a.destaque));

        $("#contador-produtos").textContent =
            `${filtrados.length} ${filtrados.length === 1 ? "produto" : "produtos"}`;

        area.innerHTML = "";
        area.hidden = filtrados.length === 0;
        vazio.hidden = filtrados.length > 0;

        filtrados.forEach(produto => area.appendChild(criarCard(produto)));
    }

    const cesta = new Map();
    let pronto = false;
    const normalizar = valor => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

    function corresponde(p) {
        const texto = normalizar([p.nome, nomeCategoria(p), p.descricao].join(" "));
        return normalizar($("#busca").value).split(/\s+/).every(t => texto.includes(t));
    }

    function iniciarVitrine() {
        const retrato = $("#foto-fundador");
        if (retrato) {
            const foto = new Image();
            foto.onload = () => {
                retrato.src = foto.src;
                retrato.alt = "Fundador da WM Personalize";
                retrato.classList.add("retrato");
            };
            foto.src = "img/fundador.jpg";
        }
        if ($("#conversar")) {
            $("#conversar").href = $("#social-whatsapp").href;
            $("#perfil").href = CONFIG.instagram;
        }
        if ($("#categorias")) {
            $("#busca").value = new URLSearchParams(location.search).get("q") || "";
            $("#busca").oninput = () => { if (pronto) renderizarProdutos(); };
        }
        $("#cesta").onclick = () => {
            atualizarCesta();
            $("#orcamento").showModal();
        };
    }

    function montarVitrine() {
        const fotos = produtos.filter(p => p.ativo !== false && p.imagem_url)
            .sort((a,b) => Number(b.destaque) - Number(a.destaque));
        const icones = {
            sublimacao: "M8 3L2 6l2 5 3-1v11h10V10l3 1 2-5-6-3a4 4 0 0 1-8 0Z",
            transfer: "M3 5h14v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3ZM17 7h2a3 3 0 0 1 0 6h-2",
            laser: "M6 3h12l-3 8H9ZM12 11v6m-4-2-2 2m10-2 2 2M3 21h18",
            "impressao-3d": "M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5m-9 5v10",
            "grafica-rapida": "M5 2h9l5 5v15H5ZM14 2v6h5M8 12h8m-8 4h8",
            "comunicacao-visual": "M2 4h20v13H2ZM12 17v5m-5 0 2-5m8 5-2-5",
            papelaria: "M5 3h14v18H5ZM9 3v18M3 7h4M3 12h4M3 17h4M12 8h4M12 12h3",
            mdf: "M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5",
            acrilico: "M2 9l5-6h10l5 6-10 12ZM2 9h20M7 9l5-6 5 6-5 12Z",
            personalizados: "M3 8h18v4H3ZM5 12v9h14v-9M12 8v13M12 8C2 8 6-3 12 8c6-11 10 0 0 0",
            chaveiro: "M10 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM7 8l5 5M9 10l5-1 8 8-5 5-8-8Z",
            garrafa: "M9 2h6v4H9ZM10 6v3l-3 3v8q0 2 2 2h6q2 0 2-2v-8l-3-3V6M7 13h10M7 18h10",
            outros: "M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z"
        };
        // Os nomes das capas continuam independentes das variações do nome da categoria.
        const variantes = [
            [/mdf|madeira/, "mdf"], [/acrilic/, "acrilico"], [/laser/, "laser"],
            [/3-?d\b/, "impressao-3d"], [/sublima|camiseta|vestuario/, "sublimacao"],
            [/transfer|caneca|copo/, "transfer"], [/garrafa|squeeze/, "garrafa"],
            [/chaveiro/, "chaveiro"], [/papelaria|cadern|agenda/, "papelaria"],
            [/comunicacao|fachada|banner/, "comunicacao-visual"],
            [/grafica|impressos|adesivo/, "grafica-rapida"],
            [/personaliz|brinde|presente|lembranc/, "personalizados"]
        ];
        categorias.forEach(c => {
            const chave = WMCapas.chave(c.nome);
            const botao = document.createElement("button");
            botao.type = "button";
            const nomeIcone = Object.hasOwn(icones, chave) ? chave :
                variantes.find(([padrao]) => padrao.test(chave))?.[1] || "outros";
            const caminho = icones[nomeIcone];
            botao.innerHTML = '<div class="foto-categoria"><img loading="lazy" alt=""></div><span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + caminho + '"/></svg>' + escapar(c.nome) + '</span>';
            const img = botao.querySelector("img");
            const opcoes = ["img/categorias/" + chave + ".webp",
                ...fotos.filter(p => String(p.categoria_id) === String(c.id)).map(p => p.imagem_url),
                "img/logo.png"];
            img.onerror = () => {
                if (opcoes.length) img.src = opcoes.shift();
                else img.hidden = true;
            };
            img.src = opcoes.shift();
            botao.onclick = () => {
                location.href = "catalogo.html?categoria=" + encodeURIComponent(c.id);
            };
            $("#colecoes").append(botao);
        });
        adicionarDestaques(fotos);
    }

    const slides = [];
    function adicionarDestaques(fotos) {

        const frases = [
            ["Um presente", "com história!", "Escolha uma peça e dê seu toque pessoal."],
            ["Seu estilo,", "sua marca!", "Conheça as opções para personalizar do seu jeito."],
            ["Cada detalhe", "conta!", "Encontre uma ideia para marcar aquele momento."],
            ["Sua ideia,", "seu jeito!", "Escolha o modelo que combina com você."]
        ];
        for (const c of categorias) {
            const itens = fotos.filter(p => p.destaque && String(p.categoria_id) === String(c.id));
            if (!itens.length) continue;
            const [linha, enfase, descricao] = frases[(slides.length - 2) % frases.length];
            slides.push({
                itens, titulo: linha + "<br><em>" + enfase + "</em>",
                texto: c.nome + " · " + descricao,
                url: "catalogo.html?categoria=" + encodeURIComponent(c.id)
            });
        }
    }

    function iniciarCarrossel() {
        let volta = 0;
        const hero = $(".hero");
        const area = $("#amostras");
        const titulo = $(".hero h1");
        const texto = $(".hero p");
        const link = $(".hero a");
        slides.push({
            arte: "img/banners/personalizados.webp",
            alt: "Camiseta, canecas, garrafa e quadro personalizados",
            titulo: titulo.innerHTML, texto: texto.textContent,
            url: "catalogo.html", acao: link.textContent
        }, {
            arte: "img/banners/presentes.webp",
            alt: "Caixa de presente com copo e caderno personalizados",
            titulo: "Um presente<br><em>com seu toque.</em>",
            texto: "Um nome, uma inicial ou uma frase. Que detalhe tem a cara de quem você ama?",
            url: $("#social-whatsapp").href + "?text=" + encodeURIComponent("Olá! Gostaria de montar um presente personalizado. Quais são as opções?"),
            acao: "Montar meu presente →"
        });
        function artePromocional(slide) {
            const a = document.createElement("a");
            a.className = "arte-promocional";
            a.href = slide.url;
            const img = new Image();
            img.draggable = false;
            img.alt = slide.alt;
            img.src = slide.arte;
            a.append(img);
            return a;
        }
        const controles = document.createElement("div");
        controles.className = "controle-hero";
        controles.innerHTML = '<button aria-label="Anterior">‹</button><button aria-label="Pausar carrossel">Ⅱ</button><button aria-label="Próximo">›</button>';
        const [anterior, pausa, proximo] = controles.children;
        const movimento = matchMedia("(prefers-reduced-motion: reduce)");
        let indice = 0, timer, parado = movimento.matches, toque, ocupado = false;
        function agendar() {
            clearTimeout(timer);
            if (parado || document.hidden) return;
            timer = setTimeout(() => {
                if (area.matches(":focus-within") || link.matches(":focus-visible") || area.matches(":hover") && matchMedia("(hover:hover)").matches ||
                    toque || $(".modal-produto.ativo") || $("#orcamento").open) agendar();
                else mudar(1);
            }, 6500);
        }
        function atualizarPausa() {
            pausa.textContent = parado ? "▶" : "Ⅱ";
            pausa.setAttribute("aria-label", parado ? "Reproduzir carrossel" : "Pausar carrossel");
            agendar();
        }
        function cartao(p) {
            const b = document.createElement("button");
            const img = new Image();
            img.alt = p.nome;
            img.draggable = false;
            img.src = p.imagem_url;
            b.append(img);
            b.setAttribute("aria-label", "Ver produtos de " + nomeCategoria(p));
            b.onclick = () => {
                location.href = "catalogo.html?categoria=" + encodeURIComponent(p.categoria_id);
            };
            return b;
        }
        async function mudar(sentido) {
            if (ocupado) return;
            ocupado = true;
            clearTimeout(timer);
            const destino = (indice + sentido + slides.length) % slides.length;
            const slide = slides[destino];
            // A cada volta, um novo destaque assume a posição central.
            volta += Math.floor((indice + sentido) / slides.length);
            const total = slide.itens?.length || 0;
            const inicio = total ? ((volta % total) + total) % total : 0;
            const cards = slide.arte ? [artePromocional(slide)] : Array.from({length: Math.min(3, total)}, (_, i) =>
                cartao(slide.itens[(inicio + i) % total]));
            const animar = sentido && !movimento.matches && area.animate;
            try {
                const resultados = await Promise.allSettled(cards.map(b => b.firstChild.decode()));
                const validos = cards.filter((b,i) => resultados[i].status === "fulfilled");
                indice = destino;
                if (!validos.length) return;
                if (animar) {
                    await Promise.all([area,titulo,texto].map(el => el.animate([
                        {opacity:1,transform:"translateX(0)"},
                        {opacity:0,transform:"translateX("+(-24*sentido)+"px)"}
                    ],{duration:190,easing:"ease-in"}).finished));
                }
                area.replaceChildren(...validos);
                titulo.innerHTML = slide.titulo;
                texto.textContent = slide.texto;
                link.href = slide.url;
                link.textContent = slide.acao || slides[0].acao;
                hero.classList.toggle("presentes", slide === slides[1]);
                hero.dataset.tom = indice % 3;
                if (animar) {
                    [titulo,texto,...validos].forEach((el,i) => {
                        const x = i < 2 ? -24 : 52;
                        el.animate([
                            {opacity:0,translate:x*sentido+"px 10px",rotate:(i<2?0:6*sentido)+"deg"},
                            {opacity:1,translate:"0 0",rotate:"0deg"}
                        ],{duration:520,delay:i*46,fill:"backwards",easing:"cubic-bezier(.2,.85,.25,1)"});
                    });
                }
            } finally {
                ocupado = false;
                agendar();
            }
        }
        mudar(0);

        hero.append(controles);
        anterior.onclick = () => mudar(-1);
        proximo.onclick = () => mudar(1);
        pausa.onclick = () => {
            parado = !parado;
            atualizarPausa();
        };
        movimento.onchange = () => { parado = movimento.matches; atualizarPausa(); };
        document.addEventListener("visibilitychange", agendar);
        hero.addEventListener("touchstart", e => { toque = e.touches[0]; }, {passive:true});
        hero.addEventListener("touchcancel", () => { toque = null; });
        hero.addEventListener("touchend", e => {
            if (!toque) return;
            const dx = e.changedTouches[0].clientX - toque.clientX;
            const dy = e.changedTouches[0].clientY - toque.clientY;
            toque = null;
            if (Math.abs(dx) > Math.max(45, Math.abs(dy)*1.5)) {
                if (e.cancelable) e.preventDefault();
                mudar(dx < 0 ? 1 : -1);
            }
        }, {passive:false});
        atualizarPausa();
    }

    function restaurarCesta() {
        try {
            for (const [id,q] of JSON.parse(localStorage.getItem("wm-orcamento") || "[]")) {
                const p = produtos.find(p => p.id === id && p.ativo !== false);
                if (p && Number.isSafeInteger(q) && q > 0) cesta.set(p,q);
            }
        } catch {}
        atualizarCesta();
    }

    function incluir(p) {
        cesta.set(p,(cesta.get(p) || 0)+1);
        fecharModal();
        $("#cesta").click();
    }

    function atualizarCesta() {
        const itens = $("#itens");
        itens.textContent = cesta.size ? "" : "Abra um produto e clique em “Adicionar ao orçamento”.";
        const linhas = ["Olá! Gostaria de um orçamento para:"];
        let total = 0;
        cesta.forEach((q,p) => {
            total += q;
            linhas.push(q + " × " + p.nome);
            const linha = document.createElement("div");
            linha.innerHTML = `<span>${escapar(p.nome)}</span><button aria-label="Diminuir quantidade">−</button><b>${q}</b><button aria-label="Aumentar quantidade">+</button><button aria-label="Remover">×</button>`;
            linha.querySelectorAll("button").forEach((b,i) => b.onclick = () => {
                if (i === 2 || (!i && q === 1)) cesta.delete(p);
                else cesta.set(p,q+(i ? 1 : -1));
                atualizarCesta();
            });
            itens.append(linha);
        });
        $("#cesta b").textContent = total;
        $("#pedir").hidden = !total;
        $("#pedir").href = $("#social-whatsapp").href + "?text=" + encodeURIComponent(linhas.join("\n"));
        if (pronto) {
            try { localStorage.setItem("wm-orcamento", JSON.stringify([...cesta].map(([p,q]) => [p.id,q]))); } catch {}
        }
    }


    // ---------- MODAL ----------

    function abrirModal(produto) {
        const imagem = $("#modal-imagem");

        $("#adicionar").onclick = () => incluir(produto);
        imagem.style.display = "";
        imagem.onerror = () => { imagem.style.display = "none"; };
        imagem.src = produto.imagem_url || "";
        imagem.alt = produto.nome;

        $("#modal-nome").textContent = produto.nome;
        $("#modal-categoria").textContent = nomeCategoria(produto);
        $("#modal-descricao").textContent =
            produto.descricao || "Entre em contato para saber mais sobre este produto.";
        $("#modal-whatsapp").href = urlWhatsApp(produto);

        const modal = $("#modal-produto");
        ultimoFoco = document.activeElement;

        modal.classList.add("ativo");
        modal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-aberto");

        modal.querySelector(".modal-fechar").focus({ preventScroll: true });
    }

    function fecharModal() {
        const modal = $("#modal-produto");

        modal.classList.remove("ativo");
        modal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-aberto");

        if (ultimoFoco) ultimoFoco.focus({ preventScroll: true });
    }

    function configurarModal() {
        const modal = $("#modal-produto");

        // fecha no X e ao clicar fora da caixa
        modal.addEventListener("click", evento => {
            if (evento.target === modal || evento.target.closest("[data-fechar-modal]")) {
                fecharModal();
            }
        });

        document.addEventListener("keydown", evento => {
            if (evento.key === "Escape" && modal.classList.contains("ativo")) fecharModal();
        });
    }

    function configurarWhatsappFlutuante() {
        const botao = $("#whatsapp-flutuante");
        if (!botao) return;

        const visiveis = new Set();
        const observador = new IntersectionObserver(entradas => {
            for (const entrada of entradas) {
                if (entrada.isIntersecting) visiveis.add(entrada.target);
                else visiveis.delete(entrada.target);
            }
            botao.classList.toggle("visivel", visiveis.size === 0);
        });

        observador.observe($("#social-whatsapp"));
        observador.observe($("#rodape-whatsapp"));
    }

    document.addEventListener("DOMContentLoaded", () => {
        configurarContatos();
        iniciarVitrine();
        if ($("#amostras")) iniciarCarrossel();
        configurarModal();
        configurarWhatsappFlutuante();
        carregarDados();
    });

})();
