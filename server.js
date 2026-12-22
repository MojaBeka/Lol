// server.js
const express = require('express');
const fs = require('fs');

const app = express();

// 🔑 change this — the log is only viewable at /logs/THIS_STRING
const SECRET = 'pick-something-long-and-random';
const LOG = 'visitors.log';

// your IPs go here so they're never logged, even if you open the page yourself
const IGNORE = [];

const getIP = (req) =>
  (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
  req.socket.remoteAddress?.replace('::ffff:', '') || 'unknown';

async function lookup(ip) {
  try {
    const r = await fetch(`https://ipwho.is/${ip}`);
    const d = await r.json();
    if (d.success === false) return null;
    return { city: d.city, region: d.region, country: d.country, isp: d.connection?.isp };
  } catch { return null; }
}

app.get('/', async (req, res) => {
  const ip = getIP(req);
  if (IGNORE.includes(ip) || ip.startsWith('10.') || ip.startsWith('192.168.'))
    return res.send('<h1>👀 nice try</h1>');

  const geo = await lookup(ip);
  const place = geo ? `${geo.city || 'a mystery city'}${geo.region ? ', ' + geo.region : ''}` : 'somewhere on Earth';
  const isp = geo?.isp ? ` on ${geo.isp}` : '';

  fs.appendFileSync(LOG, `${new Date().toISOString()} | ${ip} | ${place}${isp}\n`);

  res.send(`<!doctype html><html><head><meta charset="utf-8"><title>👀</title></head>
  <body style="font-family:sans-serif;text-align:center;margin-top:20vh;background:#111;color:#eee">
    <h1>I know you're in ${place}${isp} 👀</h1>
    <p style="opacity:.7">Relax — that's city-level, not your street. But this is what <em>every</em> site you visit sees. Sleep well.</p>
  </body></html>`);
});

app.get('/logs/:token', (req, res) => {
  if (req.params.token !== SECRET) return res.status(404).send('not found');
  res.type('text/plain').send(fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8') : 'No visitors yet.');
});

app.listen(process.env.PORT || 3000, () => console.log('up'));