const WEBFLOW_API_TOKEN = '8fd2ef0a12d4d2cff87f6b59d3c46e824aa3ebe5aebb7498a687c2fd0560568b';

const ALLOWED_COLLECTIONS = [
  '69fa03f29bb6cdb91b5b2d42',
  '69fa0421d2fddf153b1c21aa',
  '69fa0456fc2bd2062dffb8e1',
  '69fb5dec1a31b4775664a462',
];

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { collection, serve } = req.query;

  // Serve form.js content
  if (serve === 'formjs') {
    const fs = require('fs');
    const path = require('path');
    const jsPath = path.join(process.cwd(), 'form.js');
    const jsContent = fs.readFileSync(jsPath, 'utf8');
    res.setHeader('Content-Type', 'application/javascript');
    res.status(200).send(jsContent);
    return;
  }

  // Normal proxy logic
  if (!collection || !ALLOWED_COLLECTIONS.includes(collection)) {
    res.status(400).json({ error: 'Invalid collection' });
    return;
  }

  const response = await fetch(
    `https://api.webflow.com/v2/collections/${collection}/items?limit=100`,
    {
      headers: {
        'Authorization': 'Bearer ' + WEBFLOW_API_TOKEN,
        'accept-version': '1.0.0',
      }
    }
  );

  const data = await response.json();
  res.status(200).json(data);
}
