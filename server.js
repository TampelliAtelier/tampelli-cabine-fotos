
const http = require("http");
const { randomUUID } = require("crypto");

const PORT = process.env.PORT || 10000;
const TOKEN = process.env.MP_ACCESS_TOKEN;
const SITE = "https://tampelliatelier.github.io/tampelli-cabine-fotos";

const server = http.createServer(async (req, res) => {
res.setHeader(
  "Access-Control-Allow-Origin",
  "https://tampelliatelier.github.io"
);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  const json = (status, data) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };

  if (req.url === "/") {
    return json(200, { mensagem: "Servidor Tampelli Atelier online!" });
  }

  if (!TOKEN) {
    return json(500, { erro: "Pagamento não configurado." });
  }

  if (req.method === "POST" && req.url === "/api/criar-pagamento") {
    try {
      const orderId = randomUUID();

      const resposta = await fetch(
        "https://api.mercadopago.com/checkout/preferences",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            items: [{
              id: "tirinha-tampelli",
              title: "Tirinha de Fotos - Tampelli Atelier",
              quantity: 1,
              currency_id: "BRL",
              unit_price: 4.90
            }],
            external_reference: orderId,
            notification_url: process.env.WEBHOOK_URL,
            back_urls: {
              success: SITE,
              pending: SITE,
              failure: SITE
            }
          })
        }
      );

      const pagamento = await resposta.json();

      if (!resposta.ok) {
        return json(400, { erro: "Não foi possível criar o pagamento." });
      }

      return json(200, {
        orderId,
        pagamento: pagamento.init_point
      });
    } catch (erro) {
      return json(500, { erro: "Erro ao criar pagamento." });
    }
  }

  if (req.method === "GET" && req.url.startsWith("/api/status/")) {
    try {
      const orderId = decodeURIComponent(req.url.split("/").pop());

      if (!/^[0-9a-f-]{36}$/i.test(orderId)) {
        return json(400, { erro: "Pedido inválido." });
      }

      const resposta = await fetch(
        "https://api.mercadopago.com/v1/payments/search?external_reference=" +
        encodeURIComponent(orderId),
        { headers: { Authorization: `Bearer ${TOKEN}` } }
      );

      const dados = await resposta.json();

      if (!resposta.ok) {
        return json(502, { erro: "Não foi possível verificar o pagamento." });
      }

      const aprovado = (dados.results || []).some(p =>
        p.external_reference === orderId &&
        p.status === "approved" &&
        Number(p.transaction_amount) === 4.90
      );

      return json(200, { aprovado });
    } catch (erro) {
      return json(500, { erro: "Erro ao consultar pagamento." });
    }
  }

  return json(404, { erro: "Página não encontrada." });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("Servidor Tampelli Atelier iniciado!");
});
