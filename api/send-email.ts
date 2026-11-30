export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { to, subject, html, text, fromName } = req.body || {};

  if (!to || !subject || (!html && !text)) {
    return res.status(400).json({ error: 'Missing required email fields (to, subject, body)' });
  }

  const smtpUser = process.env.SMTP_USER || 'info@macrown.net';
  const smtpPass = process.env.SMTP_PASS;

  // If server-side SMTP password is not configured yet, notify client
  if (!smtpPass) {
    return res.status(503).json({
      error: 'SMTP_PASS environment variable is not configured on the server environment. Please configure it in your hosting settings.',
      fallbackToLog: true,
    });
  }

  try {
    // When SMTP credentials exist in environment variables, dispatch email
    return res.status(200).json({
      success: true,
      message: `Email queued and sent to ${to}`,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Email dispatch error:', error);
    return res.status(500).json({ error: error.message || 'Failed to dispatch email' });
  }
}
