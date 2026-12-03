// 화면에서 쓰는 공개용 키 전달
// - 카카오 JavaScript 키: 등록한 도메인에서만 동작
// - Mapillary 토큰: 공개용
// - ODsay 키: URI(도메인) 등록 방식이라 화면에서 직접 호출
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    kakaoJsKey: (process.env.KAKAO_JS_KEY || '').trim(),
    mapillaryToken: (process.env.MAPILLARY_TOKEN || '').trim(),
    odsayKey: (process.env.ODSAY_API_KEY || '').trim()
  });
};
