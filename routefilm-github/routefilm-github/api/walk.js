// 걷기 경로: TMAP 보행자 경로안내 (앱키는 Vercel 환경변수 TMAP_APP_KEY에만 있음)
const NUM = /^-?\d{1,3}(\.\d+)?$/;

module.exports = async (req, res) => {
  const key = (process.env.TMAP_APP_KEY || '').trim();
  if (!key) return res.status(500).json({ error: 'Vercel에 TMAP_APP_KEY가 설정되지 않았어요.' });
  const { sx, sy, ex, ey } = req.query;
  if (![sx, sy, ex, ey].every(v => NUM.test(String(v || '')))) return res.status(400).json({ error: '좌표 형식이 올바르지 않아요.' });
  try {
    const r = await fetch('https://apis.openapi.sk.com/tmap/routes/pedestrian?version=1', {
      method: 'POST',
      headers: { appKey: key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        startX: String(sx), startY: String(sy), endX: String(ex), endY: String(ey),
        startName: encodeURIComponent('출발'), endName: encodeURIComponent('도착'),
        reqCoordType: 'WGS84GEO', resCoordType: 'WGS84GEO', searchOption: '0'
      })
    });
    const j = await r.json().catch(() => ({}));
    const feats = j.features || [];
    if (!r.ok || !feats.length) return res.status(r.ok ? 502 : r.status).json({ error: (j.error && (j.error.message || j.error.code)) || '걷기 경로를 받지 못했어요.' });
    const p = feats[0].properties || {};
    const path = [];
    feats.forEach(f => { if (f.geometry && f.geometry.type === 'LineString') f.geometry.coordinates.forEach(c => path.push([c[1], c[0]])); });
    res.setHeader('Cache-Control', 's-maxage=86400'); // 같은 구간은 하루 동안 재사용
    res.json({ distance: p.totalDistance, seconds: p.totalTime, path });
  } catch (e) {
    res.status(502).json({ error: '걷기 경로에 연결하지 못했어요: ' + e.message });
  }
};
