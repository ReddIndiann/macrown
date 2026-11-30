export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const clientId =
    process.env.PAYPAL_CLIENT_ID ||
    process.env.VITE_PAYPAL_CLIENT_ID ||
    'BAAFzbyOzSWuwDdVwg0d6lCzykloakgIPD6_YGNU1ZuqBBEtOkGbo1YfRGa7SZl9H5SpzK1FpfIFD-vBFo';
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const isLive = process.env.PAYPAL_MODE !== 'sandbox';
  const baseUrl = isLive ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';

  if (!clientSecret) {
    return res.status(503).json({
      error: 'PAYPAL_CLIENT_SECRET is not configured on the server environment. Please set it in Vercel or your hosting environment.',
      fallbackToClient: true,
    });
  }

  try {
    const { totalCents, items, currency = 'EUR' } = req.body || {};

    if (!totalCents || typeof totalCents !== 'number') {
      return res.status(400).json({ error: 'Invalid total amount' });
    }

    // 1. Get OAuth Access Token
    const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text();
      console.error('PayPal OAuth error:', errText);
      return res.status(tokenRes.status).json({ error: 'Failed to authenticate with PayPal API' });
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // 2. Create Order
    const orderRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            description: 'Macrown Hair Atelier Order',
            amount: {
              currency_code: currency,
              value: (totalCents / 100).toFixed(2),
            },
          },
        ],
        application_context: {
          brand_name: 'Macrown Hair Atelier',
          shipping_preference: 'GET_FROM_FILE',
          user_action: 'PAY_NOW',
        },
      }),
    });

    const orderData = await orderRes.json();

    if (!orderRes.ok) {
      console.error('PayPal order creation error:', orderData);
      return res.status(orderRes.status).json(orderData);
    }

    return res.status(200).json({ orderId: orderData.id });
  } catch (error: any) {
    console.error('Unexpected error creating PayPal order:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
}
