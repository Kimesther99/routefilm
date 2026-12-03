// 해외 장소 검색: 오픈스트리트맵 Nominatim (이용 규칙: 앱 이름 표시, 자주 묻지 않기 → 결과를 하루 동안 재사용)
module.exports = async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 200);
  if (!q) return res.status(400).json({ error: '검색어가 비어 있어요.' });
  const url = 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q, format: 'jsonv2', limit: '5', 'accept-language': 'ko,en' });
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'RouteFilm-MVP/0.1 (student prototype)' } });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (r.ok) res.setHeader('Cache-Control', 's-maxage=86400');
    res.status(r.status).send(await r.text());
  } catch (e) {
    res.status(502).json({ error: '장소 검색에 연결하지 못했어요: ' + e.message });
  }
};
