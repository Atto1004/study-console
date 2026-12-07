// 자료(PDF, 사진) 올리기 API
// 파일을 Anthropic Files API에 한 번 올려 두고 file_id 만 돌려줍니다.
// 그러면 대화할 때마다 큰 파일을 다시 보내지 않아도 됩니다.
import Anthropic, { toFile } from "@anthropic-ai/sdk";
import { checkPassword, readJson, cors } from "../lib/auth.js";

const client = new Anthropic();

const ALLOWED = {
  "application/pdf": "document",
  "image/jpeg": "image",
  "image/png": "image",
  "image/gif": "image",
  "image/webp": "image",
};

export default async function handler(req, res) {
  if (cors(req, res)) return;
  res.setHeader("Content-Type", "application/json");
  const reply = (status, obj) => {
    res.statusCode = status;
    res.end(JSON.stringify(obj));
  };

  if (req.method !== "POST") return reply(405, { error: "POST only" });

  let body;
  try {
    body = await readJson(req);
  } catch {
    return reply(413, { error: "파일이 너무 커요. 3MB 이하로 올려 주세요." });
  }
  if (!checkPassword(body?.password)) return reply(401, { error: "비밀번호가 틀렸어요." });

  const { name, mediaType, data } = body ?? {};
  const kind = ALLOWED[mediaType];
  if (!kind || typeof data !== "string") {
    return reply(400, { error: "PDF 또는 사진(jpg, png, gif, webp)만 올릴 수 있어요." });
  }

  try {
    const uploaded = await client.files.upload({
      file: await toFile(Buffer.from(data, "base64"), name || "upload", { type: mediaType }),
    });
    return reply(200, { file_id: uploaded.id, kind, name });
  } catch (error) {
    console.error(error);
    const message =
      error instanceof Anthropic.APIError ? `업로드 실패 (${error.status ?? "연결"}): ${error.message}` : "업로드 실패";
    return reply(500, { error: message });
  }
}
