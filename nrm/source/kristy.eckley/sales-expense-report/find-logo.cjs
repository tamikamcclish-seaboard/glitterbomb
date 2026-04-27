const https = require('https');

function fetch(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
        return fetch(r.headers.location).then(resolve, reject);
      }
      let d = '';
      r.on('data', (c) => d += c);
      r.on('end', () => resolve(d));
    }).on('error', reject);
  });
}

fetch('https://www.seaboardfoods.com/').then((html) => {
  const matches = html.match(/src=["']([^"']*?(?:logo|brand)[^"']*?)["']/gi) || [];
  matches.slice(0, 15).forEach((m) => console.log(m));
  if (matches.length === 0) console.log('NO MATCHES');
});
