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
      error: 'PAYPAL_CLIENT_SECRET is not configured on the server environment.',
      fallbackToClient: true,
    });
  }

  const { orderId } = req.body || {};
  if (!orderId) {
    return res.status(400).json({ error: 'Missing orderId parameter' });
  }

  try {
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
      return res.status(tokenRes.status).json({ error: 'Failed to authenticate with PayPal API' });
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // 2. Capture Order
    const captureRes = await fetch(`${baseUrl}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    const captureData = await captureRes.json();
    if (!captureRes.ok) {
      console.error('PayPal capture error:', captureData);
      return res.status(captureRes.status).json(captureData);
    }

    return res.status(200).json(captureData);
  } catch (error: any) {
    console.error('Unexpected error capturing PayPal order:', error);
    return res.status(500).json({ error: error.message || 'Internal Server Error' });
  }
}
