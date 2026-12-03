# RouteFilm — 그 일정, 진짜 가능할까?

인스타·SNS에서 모은 장소로 짠 여행 일정을 **출발 전에 1,000번 시뮬레이션**해서,
시간 안에 끝날 확률과 밀리기 쉬운 구간을 알려주고, 헤매기 쉬운 길은 로드뷰로 미리 걸어보게 해주는 서비스예요.

- 배포 주소: https://routefilm.vercel.app
- 단국대학교 AX 개인과제 · 김에스더

## 주요 기능
1. **일정 검증**: 장소를 담으면 구간별 이동 시간(걷기 TMAP, 대중교통 ODsay)과 장소별 혼잡도를 계산해요.
2. **시뮬레이션**: SimPy로 이동 변동, 배차 대기, 헤맬 확률, 웨이팅 × 실시간 혼잡도, 체류 시간 변동을 섞어 1,000번 돌려요. 성공 확률, 도착 시각 분포, 위험 구간을 보여줘요.
3. **길 미리 걷기**: 위험 구간을 누르면 실제 도로 경로를 따라 카카오 로드뷰가 자동으로 이어져요. (해외는 Mapillary)

## 예비 설문 (응답 9명)
- 여행 중 일정이 밀린 경험 100% (자주 6명)
- 일정 짜는 방법 1위: 인스타·SNS 저장 67%
- 밀린 이유 1위: 한 곳에서 예상보다 오래 머묾 67%

## 구조
| 파일 | 역할 |
|---|---|
| `index.html` | 일정 검증 화면 (장소 담기, 일정표, 시뮬레이션 결과) |
| `preview.html` | 길 미리 걷기 (카카오 로드뷰 / Mapillary) |
| `api/simulate.py` | SimPy 몬테카를로 시뮬레이션 |
| `api/walk.js` | TMAP 보행자 경로 |
| `api/transit.js` | TMAP 대중교통 경로 (예비용) |
| `api/route.js` | 카카오모빌리티 자동차 경로 (미리 걷기용) |
| `api/congestion.js` | 서울시 실시간 인구데이터 |
| `api/geocode.js` | 해외 장소 검색 (OpenStreetMap Nominatim) |
| `api/config.js` | 화면용 공개 키 전달 |

## 사용 데이터 (모두 무료 API)
카카오 지도·로드뷰·장소 검색, 카카오모빌리티 길찾기, TMAP 보행자·대중교통, ODsay 대중교통,
서울시 실시간 인구데이터, Mapillary, OpenStreetMap

## 직접 배포하기 (Vercel)
키는 코드에 넣지 않고 Vercel 환경변수로 설정해요.

| 이름 | 내용 |
|---|---|
| `KAKAO_JS_KEY` | 카카오 JavaScript 키 (JavaScript SDK 도메인에 배포 주소 등록 필요) |
| `KAKAO_REST_KEY` | 카카오 REST API 키 |
| `TMAP_APP_KEY` | SK open API 앱키 |
| `ODSAY_API_KEY` | ODsay API 키 (URI에 배포 주소 등록 필요) |
| `SEOUL_API_KEY` | 서울 열린데이터광장 인증키 |
| `MAPILLARY_TOKEN` | Mapillary Client Token |

## 한계
시뮬레이션의 헤맬 확률, 웨이팅, 혼잡도 배수는 가정값이며 사용자 테스트로 보정할 예정이에요.
결과는 예측이며 실제 도착 시각을 보장하지 않아요.
