// 김주영 스앵님 대화 API (에이토 학습앱)
// 브라우저에서 대화 내용을 받아 Claude에게 보내고, 답변을 실시간(스트리밍)으로 돌려줍니다.
// API 키는 서버 환경변수 ANTHROPIC_API_KEY 에만 있고, 브라우저에는 절대 전달되지 않습니다.
import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, MODEL, EFFORT } from "../lib/tutor.js";
import { checkPassword, readJson, cors } from "../lib/auth.js";

const client = new Anthropic();

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== "POST") {
    res.statusCode = 405;
    return res.end("POST only");
  }

  const body = await readJson(req);
  if (!checkPassword(body?.password)) {
    res.statusCode = 401;
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ error: "비밀번호가 틀렸어요." }));
  }

  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json");
    return res.end(JSON.stringify({ error: "보낼 메시지가 없어요." }));
  }

  // 한 줄에 JSON 하나씩(NDJSON) 보내서 브라우저가 글자가 써지는 걸 바로 보여줄 수 있게 합니다.
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  const send = (obj) => res.write(JSON.stringify(obj) + "\n");

  try {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      // 시스템 프롬프트는 항상 똑같이 유지해야 캐시가 적용되어 비용이 줄어듭니다.
      system: SYSTEM_PROMPT,
      output_config: { effort: EFFORT },
      cache_control: { type: "ephemeral" },
      // 안전 필터가 드물게 답변을 거절하면, 다른 모델이 자동으로 이어서 답하게 합니다.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages,
    });

    let thinkingNotified = false;
    for await (const event of stream) {
      if (event.type === "content_block_start" && event.content_block.type === "thinking" && !thinkingNotified) {
        thinkingNotified = true;
        send({ type: "thinking" });
      } else if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        send({ type: "text", text: event.delta.text });
      }
    }

    const final = await stream.finalMessage();
    // 다음 질문 때 이 답변 블록들을 "그대로" 다시 보내야 대화 맥락이 이어집니다.
    send({
      type: "done",
      content: final.content,
      stop_reason: final.stop_reason,
      usage: final.usage,
    });
  } catch (error) {
    let message = "알 수 없는 오류가 났어요.";
    if (error instanceof Anthropic.AuthenticationError) {
      message = "API 키가 잘못됐어요. 서버의 ANTHROPIC_API_KEY 를 확인해 주세요.";
    } else if (error instanceof Anthropic.PermissionDeniedError) {
      message = "이 API 키로는 사용할 수 없는 기능이에요.";
    } else if (error instanceof Anthropic.RateLimitError) {
      message = "요청이 너무 많아요. 잠시 후 다시 시도해 주세요.";
    } else if (error instanceof Anthropic.BadRequestError) {
      message = `요청 오류: ${error.message} (크레딧 부족 문구라면 Console의 Billing에서 잔액을 확인해 주세요.)`;
    } else if (error instanceof Anthropic.APIError) {
      message = `Claude API 오류 (${error.status ?? "연결"}): ${error.message}`;
    }
    console.error(error);
    send({ type: "error", error: message });
  }
  res.end();
}
