
const http = require("http");
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

const PORT = process.env.PORT || 10000;
const TOKEN = process.env.MP_ACCESS_TOKEN;
const SITE = process.env.SITE_URL || "https://tampelliatelier.github.io";
const PRICE = 4.90;

if (!TOKEN) {
  console.error("ERRO: configure a variável MP_ACCESS_TOKEN no Render.");
  process.exit(1);
}

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": SITE,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });

  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", chunk => {
      body += chunk;

      if (body.length > 100000) {
        reject(new Error("Requisição muito grande"));
        req.destroy();
      }
    });

    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("JSON inválido"));
      }
    });

    req.on("error", reject);
  });
}

async function mercadoPago(pathname, options = {}) {
  const response = await fetch(
    `https://api.mercadopago.com${pathname}`,
    {
      ...options,
      headers: {
        "Authorization": `Bearer ${TOKEN}`,
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error("Mercado Pago:", response.status, data);

    throw new Error(
      data.message ||
      data.error ||
      "Falha ao consultar o Mercado Pago."
    );
  }

  return data;
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": SITE,
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });

    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  try {

    // ABRIR A CABINE FOTOGRÁFICA
    if (req.method === "GET" && url.pathname === "/") {
      const htmlPath = path.join(__dirname, "index.html");

      if (!fs.existsSync(htmlPath)) {
        return send(res, 500, {
          error: "Arquivo index.html não encontrado."
        });
      }

      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8"
      });

      return res.end(fs.readFileSync(htmlPath));
    }

    // VERIFICAR SE O SERVIDOR ESTÁ ONLINE
    if (req.method === "GET" && url.pathname === "/api/status") {
      return send(res, 200, {
        status: "online",
        service: "Tampelli Atelier Pix"
      });
    }

    // GERAR PAGAMENTO PIX
    if (req.method === "POST" && url.pathname === "/api/pix") {
      const body = await readBody(req);

      const email = String(body.email || "")
        .trim()
        .toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return send(res, 400, {
          error: "Informe um e-mail válido."
        });
      }

      const payment = await mercadoPago("/v1/payments", {
        method: "POST",

        headers: {
          "X-Idempotency-Key": randomUUID()
        },

        body: JSON.stringify({
          transaction_amount: PRICE,
          description: "Tirinha de fotos - Tampelli Atelier",
          payment_method_id: "pix",

          payer: {
            email
          },

          external_reference: `TA-${randomUUID()}`,
          statement_descriptor: "TAMPELLI ATELIER"
        })
      });

      const transaction =
        payment.point_of_interaction?.transaction_data;

      if (
        !payment.id ||
        !transaction?.qr_code ||
        !transaction?.qr_code_base64
      ) {
        console.error("Resposta Pix incompleta:", payment);

        return send(res, 502, {
          error: "O Mercado Pago não retornou o QR Code. Tente novamente."
        });
      }

      return send(res, 200, {
        paymentId: payment.id,
        qrCode: transaction.qr_code,
        qrCodeBase64: transaction.qr_code_base64
      });
    }

    // CONSULTAR STATUS DO PAGAMENTO
    const match = url.pathname.match(/^\/api\/pagamento\/(\d+)$/);

    if (req.method === "GET" && match) {
      const payment = await mercadoPago(
        `/v1/payments/${match[1]}`
      );

      const validOrder =
        payment.external_reference &&
        payment.external_reference.startsWith("TA-") &&
        Number(payment.transaction_amount) === PRICE;

      return send(res, 200, {
        approved: Boolean(
          validOrder && payment.status === "approved"
        ),
        status: payment.status
      });
    }

    // ROTA NÃO ENCONTRADA
    return send(res, 404, {
      error: "Rota não encontrada."
    });

  } catch (error) {
    console.error("Erro no servidor:", error);

    return send(res, 500, {
      error: error.message || "Erro interno."
    });
  }
});

server.listen(PORT, () => {
  console.log(`Tampelli Atelier Pix rodando na porta ${PORT}`);
});
