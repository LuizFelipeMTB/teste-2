window.CONFIG = {
  nomeLoja: "WM Personalize",

  whatsapp: "556298812925",

  instagram: "https://www.instagram.com/wmpersonalize/",

  emailAdmin: "luizfelipecorreiamelo2.0@gmail.com",

  supabase: {
    url: "https://wxmfotvajfatoogmdqyf.supabase.co",
    anonKey: "sb_publishable_Ok1Isg7HpRrxwqUCVSK4cQ_RfagDvYc"
  },

  tabelaProdutos: "produtos",
  tabelaCategorias: "categorias",

  bucketProdutos: "wm-produtos",

  categoriasIniciais: [
    "Sublimação",
    "Transfer",
    "Gravação e Corte a Laser",
    "Impressão 3D",
    "Gráfica Rápida",
    "Comunicação Visual",
    "Papelaria Personalizada",
    "Gravação a laser",
    "MDF",
    "Peças acrílicas",
    "Personalizados",
    "Outros"
],

  imagens: {
    logo: "img/logo.png",
    fundo: "img/fundo.jpg",
    favicon: "img/favicon.ico"
  }
};
window.WMCapas = (() => {
    const nomes = ["Sublimação","Transfer","Gravação e Corte a Laser","Impressão 3D","Gráfica Rápida","Comunicação Visual","Papelaria Personalizada"];
    const arquivos = ["sublimacao","transfer","laser","impressao-3d","grafica-rapida","comunicacao-visual","papelaria"];
    function chave(nome) {
        const slug = nome.normalize("NFD").replace(/[\u0300-\u036f]/g,"")
            .toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
        if (slug.includes("laser")) return "laser";
        if (slug === "papelaria-personalizada") return "papelaria";
        return slug || "outros";
    }
    function ordem(c) {
        const i = arquivos.indexOf(chave(c.nome));
        return i < 0 ? arquivos.length : i;
    }
    return {nomes, chave, ordem};
})();
