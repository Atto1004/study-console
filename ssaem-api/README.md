# 김주영 스앵님 서버 (API 크레딧)

aTTo 학습앱의 김주영 스앵님이 **Claude API 크레딧**으로 답하게 해 주는 작은 서버입니다.
atom(집 컴퓨터 서버)이 꺼져 있거나 GitHub Pages·다른 기기에서 앱을 열어도 스앵님에게 질문할 수 있습니다.

- `api/chat.js` — 질문을 Claude에게 보내고 답을 실시간으로 돌려줌
- `api/upload.js` — PDF·판서 사진을 올려 둠(자료 정리용)
- `lib/tutor.js` — **스앵님의 말투와 역할** (여기만 고치면 성격이 바뀝니다)
- `lib/auth.js` — 비밀번호 잠금, 앱 주소 허용(CORS)

앱 쪽 파일은 저장소 맨 위의 `ssaem.html`(전체 대화 화면)과 `ssaem-api.js`(앱에 버튼·질문 패널 연결)입니다.

## 올리기 (Vercel, 무료)

1. https://vercel.com 에 GitHub 계정으로 가입 → **Add New → Project** → `study-console` 저장소 선택.
2. **Root Directory**를 `ssaem-api` 로 바꿉니다. (중요: 저장소 전체가 아니라 이 폴더만 올립니다)
3. **Environment Variables**에 넣기:
   - `ANTHROPIC_API_KEY` : https://console.anthropic.com → API Keys 에서 발급한 키
   - `APP_PASSWORD` : 스앵님에게 들어갈 때 쓸 비밀번호 (길게)
   - (선택) `ALLOWED_ORIGINS` : 앱 주소만 허용하고 싶을 때. 예: `https://atto1004.github.io`
4. **Deploy** → `https://○○○.vercel.app` 주소가 나옵니다.
5. 앱에서 오른쪽 아래 **스앵님** 버튼 → 서버 주소와 비밀번호를 한 번 넣으면 끝. (기기마다 한 번)

## 안전하게

- API 키는 Vercel 환경변수에만. 코드·GitHub에 절대 넣지 마세요.
- Console → Settings → Limits 에서 **월 사용 한도**를 받은 크레딧(100달러) 이하로 걸어 두세요.
- 비밀번호를 아는 사람은 내 크레딧으로 질문할 수 있습니다.

## 비용 감각

- 모델 `claude-opus-5-5`, 생각 깊이 `medium` (`lib/tutor.js`에서 조절).
- 대화가 길어질수록 질문마다 앞 대화가 다시 전송돼 비용이 늘어납니다. 주제가 바뀌면 **새 대화**.
- PDF·사진은 파일당 3MB까지.

## 내 컴퓨터에서 시험

```bash
cd ssaem-api && npm install
ANTHROPIC_API_KEY=발급받은키 APP_PASSWORD=비밀번호 node dev-server.js
```
