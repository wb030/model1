# 실험 설계 및 추론 도우미

통합과학 실험 분석·추론 연습·탐구 설계 피드백 웹앱.

- 정적 사이트: `index.html`, `config.js` (빌드 없음, Vercel 배포)
- 로그인·데이터: Supabase (이메일 가입, GitHub 로그인)
- DB 설정: `supabase/schema.sql`

## 설정
1. `supabase/schema.sql`을 Supabase SQL Editor에서 실행
2. `config.js`에 Supabase URL과 anon(publishable) 키 입력
3. Vercel에서 이 저장소를 Import → Framework: Other → Deploy
