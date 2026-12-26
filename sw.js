// A vitrine sempre consulta a rede. Não armazenar sessões ou dados do Supabase.
self.addEventListener("fetch", evento => {
    const pedido = evento.request;
    if (pedido.mode !== "navigate" || pedido.method !== "GET") return;
    const url = new URL(pedido.url);
    const paginas = ["", "index.html", "catalogo.html", "sobre.html"];
    if (!paginas.some(p => new URL(p, self.registration.scope).pathname === url.pathname)
        || url.origin !== self.location.origin) return;
    evento.respondWith(fetch(pedido).catch(() => new Response(
        `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>WM Personalize</title>
        <style>body{font:16px system-ui;text-align:center;margin:30vh 20px;color:#202124}
        a{display:inline-block;background:#ce0717;color:white;border-radius:28px;padding:12px 24px;text-decoration:none}</style>
        <h1>WM Personalize</h1><p>Confira sua conexão para acessar o catálogo.</p>
        <a href="">Tentar novamente</a></html>`,
        {headers: {"Content-Type":"text/html; charset=utf-8"}, status:503}
    )));
});
