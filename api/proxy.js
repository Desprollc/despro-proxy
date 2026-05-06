export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { collection } = req.query;

  const ALLOWED = [
    '69fa03f29bb6cdb91b5b2d42',
    '69fa0421d2fddf153b1c21aa',
    '69fa0456fc2bd2062dffb8e1',
  ];

  if (!collection || !ALLOWED.includes(collection)) {
    return res.status(400).json({ error: 'Invalid collection' });
  }

  try {
    const response = await fetch(
      `https://api.webflow.com/v2/collections/${collection}/items?limit=100`,
      {
        headers: {
          'Authorization': 'Bearer 8fd2ef0a12d4d2cff87f6b59d3c46e824aa3ebe5aebb7498a687c2fd0560568b',
          'accept-version': '1.0.0',
        }
      }
    );
    const data = await response.json();
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
