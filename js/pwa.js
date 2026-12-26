(() => {
    let convite;
    const modoApp = window.matchMedia("(display-mode: standalone)");
    const instalado = () => modoApp.matches || navigator.standalone === true;
    window.addEventListener("beforeinstallprompt", evento => {
        evento.preventDefault();
        convite = evento;
    });

    document.addEventListener("DOMContentLoaded", () => {
        const botao = document.getElementById("instalar-app");
        const ajuda = document.getElementById("ajuda-app");
        botao.hidden = instalado();
        window.addEventListener("appinstalled", () => {
            convite = null;
            botao.hidden = true;
            ajuda.close();
        });
        modoApp.addEventListener?.("change", () => { botao.hidden = instalado(); });

        botao.addEventListener("click", async () => {
            if (convite) {
                const evento = convite;
                convite = null;
                try {
                    await evento.prompt();
                    const resposta = await evento.userChoice;
                    if (resposta.outcome === "accepted") botao.hidden = true;
                    return;
                } catch {
                    // O navegador pode ter invalidado o convite.
                }
            }
            const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
                (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
            let texto = "Abra o menu do navegador e procure “Instalar WM Personalize” ou “Adicionar à tela inicial”. Se a opção não aparecer, tente pelo Chrome ou Edge ou verifique se o app já está instalado.";
            if (ios) texto = "Abra o site no Safari, toque em Compartilhar e escolha “Adicionar à Tela de Início”. Se aparecer a opção “Abrir como App da Web”, ative-a. Toque em Adicionar.";
            if (!window.isSecureContext || location.protocol === "file:") {
                texto = "Para instalar o aplicativo, abra o site publicado por HTTPS.";
            }
            ajuda.querySelector("p").textContent = texto;
            ajuda.showModal();
        });

        if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
            navigator.serviceWorker.register("./sw.js").catch(erro => console.warn("PWA", erro));
        }
    });
})();
