// 국내 길찾기: 카카오모빌리티 API를 대신 요청 (REST 키는 Vercel 환경변수에만 있음)
const COORD = /^-?\d{1,3}(\.\d+)?,-?\d{1,3}(\.\d+)?$/;

module.exports = async (req, res) => {
  const key = (process.env.KAKAO_REST_KEY || '').trim();
  if (!key) return res.status(500).json({ error: 'Vercel에 KAKAO_REST_KEY가 설정되지 않았어요.' });
  const origin = String(req.query.origin || ''), destination = String(req.query.destination || '');
  if (!COORD.test(origin) || !COORD.test(destination)) return res.status(400).json({ error: '출발지/도착지 좌표 형식이 올바르지 않아요.' });
  const url = 'https://apis-navi.kakaomobility.com/v1/directions?' + new URLSearchParams({ origin, destination, priority: 'RECOMMEND' });
  try {
    const r = await fetch(url, { headers: { Authorization: 'KakaoAK ' + key } });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (r.ok) res.setHeader('Cache-Control', 's-maxage=3600'); // 같은 경로는 1시간 재사용
    res.status(r.status).send(await r.text());
  } catch (e) {
    res.status(502).json({ error: '길찾기 API에 연결하지 못했어요: ' + e.message });
  }
};
