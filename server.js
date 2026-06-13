const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

const PAYHIP_API_KEY = 'e05adae9ab86eadab4a357b008128d5b1ddf86a4';
const PAYHIP_BASE_URL = 'https://payhip.com/api/v2';

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

async function payhipRequest(method, endpoint, body = null) {
  const { default: fetch } = await import('node-fetch');
  const options = {
    method,
    headers: {
      'payhip-api-key': PAYHIP_API_KEY,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json',
      'User-Agent': 'PayhipCouponManager/1.0',
    },
  };

  if (body) {
    const params = new URLSearchParams();
    Object.entries(body).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') {
        params.append(k, v);
      }
    });
    options.body = params.toString();
  }

  const res = await fetch(`${PAYHIP_BASE_URL}${endpoint}`, options);
  const contentType = res.headers.get('content-type') || '';

  if (!contentType.includes('application/json')) {
    const text = await res.text();
    if (res.status === 403 && text.includes('cloudflare')) {
      throw new Error(
        'Cloudflare bloque les requêtes depuis cet environnement (IP datacenter). ' +
        'Lancez le serveur sur votre machine locale (PC/Mac) — les IPs résidentielles ' +
        'ne sont pas bloquées par Cloudflare.'
      );
    }
    throw new Error(`Réponse inattendue (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  return { status: res.status, data };
}

// POST /api/coupons — create a coupon
app.post('/api/coupons', async (req, res) => {
  try {
    const result = await payhipRequest('POST', '/coupons', req.body);
    res.status(result.status).json(result.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/coupons — list all coupons
app.get('/api/coupons', async (req, res) => {
  try {
    const result = await payhipRequest('GET', '/coupons');
    res.status(result.status).json(result.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/coupons/:id — get a specific coupon
app.get('/api/coupons/:id', async (req, res) => {
  try {
    const result = await payhipRequest('GET', `/coupons/${req.params.id}`);
    res.status(result.status).json(result.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Payhip Coupon Manager running at http://localhost:${PORT}`);
});
