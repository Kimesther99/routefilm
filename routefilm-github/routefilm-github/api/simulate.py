"""RouteFilm 일정 시뮬레이션 (SimPy, 몬테카를로)

같은 일정을 여러 번(기본 1,000번) 돌리면서 매번 이런 변수를 확률적으로 섞어요.
- 걷기: 이동 시간 변동 + 처음 가는 길에서 헤맬 확률
- 대중교통: 이동 시간 변동 + 배차 대기 + 환승 + 출구·환승 헤맴/열차 놓침
- 웨이팅: 업종별 기본 웨이팅 x 도착 시각의 혼잡도 배수
- 체류: 예상보다 오래 머무는 경향, 붐비면 조금 더 길어짐
결과: 마감 안에 도착할 확률, 도착 시각 분포, 위험 구간 순위
"""
from http.server import BaseHTTPRequestHandler
import json
import random

import simpy

CONGEST = {"여유": 0.7, "보통": 1.0, "약간 붐빔": 1.3, "붐빔": 1.7}
WAIT = {"FD6": (5, 50, 20), "CE7": (0, 25, 8)}   # (최소, 최대, 보통) 분: 음식점, 카페
WAIT_DEFAULT = (0, 30, 10)
WALK_LOST_P, WALK_LOST = 0.25, (2, 8)            # 처음 가는 길에서 헤맬 확률과 추가 시간
TRANSIT_SLIP_P, TRANSIT_SLIP = 0.12, (4, 10)      # 출구 찾기/환승 헤맴/열차 놓침


def level_at(stop, minute):
    return stop.get("congest", {}).get(str(int(minute // 60) % 24))


def run_once(data, rnd):
    env = simpy.Environment()
    stops, legs, start = data["stops"], data["legs"], data["start"]
    arrivals, parts = [start], []

    def traveler():
        for i, leg in enumerate(legs):
            base = max(0.0, float(leg.get("minutes") or 0))
            if base <= 0:
                t = 0.0
            elif leg.get("kind") == "walk":
                t = base * rnd.lognormvariate(0, 0.12)
                if rnd.random() < WALK_LOST_P:
                    t += rnd.uniform(*WALK_LOST)
            else:
                t = base * rnd.lognormvariate(0, 0.10) + rnd.uniform(0, 6)
                t += int(leg.get("transfers") or 0) * rnd.uniform(1, 4)
                if rnd.random() < TRANSIT_SLIP_P:
                    t += rnd.uniform(*TRANSIT_SLIP)
            yield env.timeout(t)
            parts.append(("leg", i, t - base))

            s = stops[i + 1]
            arrivals.append(start + env.now)
            if s.get("role") != "place":
                continue
            m = CONGEST.get(level_at(s, start + env.now), 1.0)
            if s.get("wait"):
                lo, hi, mode = WAIT.get(s.get("cat"), WAIT_DEFAULT)
                w = rnd.triangular(lo * m, hi * m, mode * m)
                yield env.timeout(w)
                parts.append(("wait", i + 1, w))
            stay = float(s.get("stay") or 0)
            if stay > 0:
                st = rnd.triangular(stay * 0.8, stay * 1.4, stay * (1 + 0.15 * (m - 1)))
                yield env.timeout(st)
                parts.append(("stay", i + 1, st - stay))

    env.process(traveler())
    env.run()
    return arrivals, parts


def pct(values, p):
    v = sorted(values)
    if not v:
        return 0
    k = (len(v) - 1) * p / 100
    f = int(k)
    c = min(f + 1, len(v) - 1)
    return v[f] + (v[c] - v[f]) * (k - f)


def simulate(data):
    stops, legs = data.get("stops") or [], data.get("legs") or []
    if len(stops) < 2 or len(legs) != len(stops) - 1 or len(stops) > 30:
        raise ValueError("일정 형식이 올바르지 않아요.")
    runs = max(100, min(int(data.get("runs") or 1000), 3000))
    deadline = float(data.get("deadline") or 0)
    rnd = random.Random(42)  # 같은 일정이면 같은 결과가 나오도록 고정

    ends, per_stop, comp = [], [[] for _ in stops], {}
    for _ in range(runs):
        arrivals, parts = run_once(data, rnd)
        ends.append(arrivals[-1])
        for i, a in enumerate(arrivals):
            per_stop[i].append(a)
        for kind, idx, extra in parts:
            comp.setdefault((kind, idx), []).append(extra)

    base = data["start"] + sum(float(l.get("minutes") or 0) for l in legs) + \
        sum(float(s.get("stay") or 0) for s in stops if s.get("role") == "place")

    lo, hi = min(ends), max(ends)
    width = 5 if hi - lo <= 90 else 10
    start_bin = int(lo // width) * width
    counts = [0] * (int((hi - start_bin) // width) + 1)
    for e in ends:
        counts[int((e - start_bin) // width)] += 1

    risks = [{"type": k[0], "idx": k[1], "mean": round(sum(v) / len(v), 1), "p90": round(pct(v, 90), 1)}
             for k, v in comp.items()]
    risks.sort(key=lambda r: r["p90"], reverse=True)

    return {
        "runs": runs,
        "success": sum(1 for e in ends if e <= deadline) / runs,
        "p10": round(pct(ends, 10), 1), "p50": round(pct(ends, 50), 1), "p90": round(pct(ends, 90), 1),
        "base": base,
        "hist": {"start": start_bin, "width": width, "counts": counts},
        "stops": [{"p50": round(pct(v, 50), 1), "p90": round(pct(v, 90), 1)} for v in per_stop],
        "risks": risks[:6],
    }


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            n = int(self.headers.get("content-length") or 0)
            data = json.loads(self.rfile.read(n) or b"{}")
            out, code = simulate(data), 200
        except Exception as e:  # 잘못된 입력 등
            out, code = {"error": str(e)}, 400
        body = json.dumps(out, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)
