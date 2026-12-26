(() => {
    "use strict";
    const $ = s => document.querySelector(s);
    const dia = 86400000;
    const calendario = new Intl.DateTimeFormat("sv-SE", {timeZone:"America/Sao_Paulo"});
    function periodos(ano) {
        const data = (mes, d) => Date.UTC(ano, mes-1, d);
        const domingo = mes => data(mes, 8 + (7-new Date(data(mes,1)).getUTCDay())%7);
        // Computus gregoriano de Meeus
        const a = ano%19, b = Math.floor(ano/100), c = ano%100;
        const h = (19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30;
        const l = (32+2*(b%4)+2*Math.floor(c/4)-h-c%4)%7;
        const n = h+l-7*Math.floor((a+11*h+22*l)/451)+114;
        const pascoa = data(Math.floor(n/31), n%31+1);
        return [
            ["ano-novo","Ano-Novo",data(12,26),data(1,5)],
            ["carnaval","Carnaval",pascoa-50*dia,pascoa-47*dia],
            ["pascoa","Páscoa",pascoa-6*dia,pascoa],
            ["maes","Dia das Mães",domingo(5)-6*dia,domingo(5)],
            ["junina","Festa Junina",data(6,1),data(6,30)],
            ["pais","Dia dos Pais",domingo(8)-6*dia,domingo(8)],
            ["outubro-rosa","Outubro Rosa",data(10,1),data(10,31)],
            ["novembro-azul","Novembro Azul",data(11,1),data(11,30)],
            ["natal","Natal",data(12,1),data(12,25)]
        ];
    }
    function atual(config, hoje) {
        if (!config.ativo) return;
        return periodos(new Date(hoje).getUTCFullYear()).find(([id,,inicio,fim]) =>
            config.temas.includes(id) && (inicio > fim ? hoje>=inicio || hoje<=fim : hoje>=inicio && hoje<=fim));
    }
    const hoje = () => Date.parse(calendario.format(new Date()));
    const caminhos = id => ["img/logos/"+id+".png","img/favicons/"+id+".ico"];
    const originais = ["img/logo.png","img/favicon.ico"];
    async function imagens(id) {
        if (!id) return originais;
        return Promise.all(caminhos(id).map((url,i) => new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve(url);
            img.onerror = () => resolve(originais[i]);
            img.src = url;
        })));
    }
    let versao = 0;
    async function aplicar(config) {
        const pedido = ++versao;
        const tema = atual(config,hoje());
        const [logo,icone] = await imagens(tema?.[0]);
        if (pedido !== versao) return;
        document.querySelectorAll(".menu img,.rodape-logo,.admin-topo img").forEach(img => img.src = logo);
        $('link[rel="icon"]').href = icone;
        if ($("#tema-atual")) {
            const faltam = [logo,icone].filter((url,i) => url===originais[i]).length;
            $("#tema-atual").textContent = "Em uso hoje · " + (!tema || faltam===2 ? "Padrão" : tema[1]) +
                (tema && faltam ? " · " + tema[1] + " com " + (faltam===2 ? "ambas as imagens padrão" : "uma imagem padrão") : "");
        }
    }
    const form = $("#form-temas");
    const tabela = () => WMDB.client.from("wm_temas");
    const aviso = $("#aviso-temas");
    let previa = 0;
    async function visualizar(id) {
        const pedido = ++previa;
        const urls = await imagens(id);
        if (pedido !== previa) return;
        const arquivos = caminhos(id);
        form.querySelectorAll("figure").forEach((figure,i) => {
            figure.querySelector("img").src = urls[i];
            figure.querySelector("figcaption").textContent = arquivos[i] +
                (urls[i]===originais[i] ? " · ausente, usando padrão" : "");
        });
    }
    function preencher(config) {
        const lista = $("#lista-temas");
        lista.replaceChildren();
        const seletor = $("#ver-tema");
        const anterior = seletor.value;
        seletor.replaceChildren();
        const fmt = t => new Date(t).toISOString().slice(5,10).split("-").reverse().join("/");
        for (const [id,nome,inicio,fim] of periodos(new Date(hoje()).getUTCFullYear())) {
            const label = document.createElement("label");
            label.innerHTML = '<input type="checkbox" name="tema" value="'+id+'"><span>'+nome+
                '<small>'+fmt(inicio)+' a '+fmt(fim)+'</small></span>';
            label.firstChild.checked = config.temas.includes(id);
            lista.append(label);
            seletor.add(new Option(nome,id));
        }
        $("#automatico").checked = config.ativo;
        seletor.value = anterior || atual(config,hoje())?.[0] || "natal";
        visualizar(seletor.value);
    }
    async function carregar() {
        if (form) $("#campos-temas").disabled = true;
        let config;
        try {
            const {data,error} = await tabela().select("ativo,temas").eq("id",1).single();
            if (error) throw error;
            config = data;
        } catch (erro) {
            if (form) {
                aviso.textContent = ["PGRST205","42P01"].includes(erro.code) ?
                    "Execute temas.sql no Supabase e recarregue a página." :
                    "Não foi possível consultar os temas. Confira a conexão e recarregue a página.";
                $("#tema-atual").textContent = "Configuração indisponível";
            }
            return;
        }
        aplicar(config);
        if (form) {
            preencher(config);
            aviso.textContent = "";
            $("#campos-temas").disabled = false;
        }
    }
    if (form) {
        window.carregarTemas = carregar;
        $("#ver-tema").onchange = e => visualizar(e.target.value);
        $("#restaurar-temas").onclick = () => {
            form.querySelectorAll('input[type="checkbox"]').forEach(el => el.checked=false);
            aviso.textContent = "Salve para restaurar a identidade padrão.";
        };
        form.onchange = e => {
            if (e.target.type === "checkbox") aviso.textContent = "Alterações ainda não salvas.";
        };
        form.onsubmit = async e => {
            e.preventDefault();
            const config = {ativo:$("#automatico").checked,temas:new FormData(form).getAll("tema")};
            $("#campos-temas").disabled = true;
            aviso.textContent = "Salvando…";
            try {
                const {data,error} = await tabela().update(config).eq("id",1).select("ativo,temas").single();
                if (error) throw error;
                aplicar(data);
                aviso.textContent = "Configuração salva.";
            } catch {
                aviso.textContent = "Não foi possível salvar. Confira sua sessão e a permissão de administrador.";
            } finally {
                $("#campos-temas").disabled = false;
            }
        };
    } else {
        carregar();
        setInterval(() => { if (!document.hidden) carregar(); }, 300000);
        document.addEventListener("visibilitychange", () => { if (!document.hidden) carregar(); });
    }
})();
