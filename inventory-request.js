export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const item = req.body || {};
  const required = [
    'requestId', 'requestDate', 'requestedBy', 'department',
    'productName', 'requestedQuantity', 'fulfillmentLocation', 'requestPriority'
  ];
  const missing = required.filter((key) => item[key] === undefined || item[key] === null || String(item[key]).trim() === '');
  if (missing.length) {
    return res.status(400).json({ success: false, message: `Missing required fields: ${missing.join(', ')}` });
  }
  if (!Number.isInteger(Number(item.requestedQuantity)) || Number(item.requestedQuantity) < 1) {
    return res.status(400).json({ success: false, message: 'Requested quantity must be a positive whole number.' });
  }

  const webhookUrl = process.env.KISSFLOW_WEBHOOK_URL;
  if (!webhookUrl) {
    return res.status(500).json({ success: false, message: 'Kissflow webhook URL is not configured in Vercel.' });
  }

  try {
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(item)
    });
    const upstreamText = await upstream.text();
    if (!upstream.ok) {
      console.error('Kissflow webhook returned:', upstream.status, upstreamText.slice(0, 1500));
      return res.status(502).json({ success: false, message: `Kissflow webhook returned HTTP ${upstream.status}. Check the Kissflow integration run history and field mappings.` });
    }
    return res.status(200).json({ success: true, message: 'Inventory request sent to Kissflow.' });
  } catch (error) {
    console.error('Kissflow forwarding error:', error);
    return res.status(502).json({ success: false, message: 'Could not reach the Kissflow webhook. Check the webhook URL and try again.' });
  }
}
