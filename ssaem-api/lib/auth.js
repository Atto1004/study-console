import { timingSafeEqual } from "node:crypto";

// 링크를 아는 사람이 내 크레딧을 쓰지 못하도록, 서버 환경변수 APP_PASSWORD 로 잠급니다.
export function checkPassword(given) {
  const expected = process.env.APP_PASSWORD;
  if (!expected) return false; // 비밀번호를 설정하지 않으면 아무도 못 쓰게 막습니다.
  const a = Buffer.from(String(given ?? ""));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Vercel은 req.body 를 미리 읽어 두고, 로컬 테스트 서버는 그렇지 않아서 둘 다 처리합니다.
export async function readJson(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

// 에이토 앱(GitHub Pages·atom 등 다른 주소)에서 이 서버를 부를 수 있게 허용합니다.
// ALLOWED_ORIGINS 환경변수에 쉼표로 주소를 적으면 그 주소만 허용합니다. 비워 두면 모두 허용(비밀번호로 보호).
export function cors(req, res) {
  const origin = req.headers.origin;
  const allowed = (process.env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (origin && (allowed.length === 0 || allowed.includes(origin))) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}
