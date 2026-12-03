// 대중교통 경로 (예비용): TMAP 대중교통. 주로 화면에서 ODsay를 먼저 쓰고, 실패하면 이걸 써요.
const NUM = /^-?\d{1,3}(\.\d+)?$/;
const MODE = { WALK: 'walk', SUBWAY: 'subway', BUS: 'bus', EXPRESSBUS: 'bus', TRAIN: 'train', AIRPLANE: 'other', FERRY: 'other' };

module.exports = async (req, res) => {
  const key = (process.env.TMAP_APP_KEY || '').trim();
  if (!key) return res.status(500).json({ error: 'Vercel에 TMAP_APP_KEY가 설정되지 않았어요.' });
  const { sx, sy, ex, ey } = req.query;
  if (![sx, sy, ex, ey].every(v => NUM.test(String(v || '')))) return res.status(400).json({ error: '좌표 형식이 올바르지 않아요.' });
  try {
    const r = await fetch('https://apis.openapi.sk.com/transit/routes', {
      method: 'POST',
      headers: { appKey: key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ startX: String(sx), startY: String(sy), endX: String(ex), endY: String(ey), count: 1, lang: 0, format: 'json' })
    });
    const j = await r.json().catch(() => ({}));
    const it = j.metaData && j.metaData.plan && j.metaData.plan.itineraries && j.metaData.plan.itineraries[0];
    if (!r.ok || !it) return res.status(r.ok ? 502 : r.status).json({ error: (j.result && j.result.message) || (j.error && j.error.message) || '대중교통 경로를 받지 못했어요.' });
    res.setHeader('Cache-Control', 's-maxage=86400');
    res.json({
      minutes: Math.round(it.totalTime / 60),
      transfers: it.transferCount || 0,
      legs: (it.legs || []).map(l => ({ mode: MODE[l.mode] || 'other', name: l.route || '', minutes: Math.max(1, Math.round((l.sectionTime || 0) / 60)) })),
      source: 'TMAP'
    });
  } catch (e) {
    res.status(502).json({ error: '대중교통 경로에 연결하지 못했어요: ' + e.message });
  }
};
