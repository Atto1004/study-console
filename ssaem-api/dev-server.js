// 내 컴퓨터에서 서버만 테스트할 때 씁니다. (Vercel에 올릴 때는 쓰이지 않아요)
// 실행: ANTHROPIC_API_KEY=... APP_PASSWORD=... node dev-server.js  → http://localhost:3000/api/chat
import http from "node:http";
import chat from "./api/chat.js";
import upload from "./api/upload.js";

http
  .createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    if (pathname === "/api/chat") return chat(req, res);
    if (pathname === "/api/upload") return upload(req, res);
    res.statusCode = 404;
    res.end("Not found");
  })
  .listen(process.env.PORT || 3000, () => console.log(`http://localhost:${process.env.PORT || 3000}`));
