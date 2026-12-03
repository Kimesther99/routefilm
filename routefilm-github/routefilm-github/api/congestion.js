// 서울시 실시간 인구데이터: 핫스팟별 현재 혼잡도 + 12시간 예측 (인증키는 Vercel 환경변수 SEOUL_API_KEY에만 있음)
module.exports = async (req, res) => {
  const key = (process.env.SEOUL_API_KEY || '').trim();
  if (!key) return res.status(500).json({ error: 'Vercel에 SEOUL_API_KEY가 설정되지 않았어요.' });
  const areas = String(req.query.areas || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 8);
  const out = {};
  await Promise.all(areas.map(async a => {
    try {
      const r = await fetch('http://openapi.seoul.go.kr:8088/' + encodeURIComponent(key) + '/json/citydata_ppltn/1/5/' + encodeURIComponent(a));
      const j = await r.json();
      const d = (j['SeoulRtd.citydata_ppltn'] || [])[0];
      if (!d) return;
      const fc = {};
      (d.FCST_PPLTN || []).forEach(f => { fc[String(f.FCST_TIME).slice(0, 13)] = f.FCST_CONGEST_LVL; });
      if (d.PPLTN_TIME) fc[String(d.PPLTN_TIME).slice(0, 13)] = d.AREA_CONGEST_LVL;
      out[a] = { now: d.AREA_CONGEST_LVL, time: d.PPLTN_TIME, fc, replaced: d.REPLACE_YN === 'Y' };
    } catch (e) { /* 이 장소만 건너뜀 */ }
  }));
  res.setHeader('Cache-Control', 's-maxage=600'); // 10분 동안 재사용
  res.json({ areas: out });
};
