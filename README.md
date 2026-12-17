# PT 회원 관리 앱

우리 센터 이름, 로고, 색으로 쓰는 PT 회원 관리 웹앱이에요. 휴대폰과 PC에서 쓰고, 휴대폰 홈 화면에 앱처럼 설치할 수 있어요.

- **관리자**: 대시보드, 트레이너 관리, 전체 스케줄과 회원, 매출과 정산, 공지, 자료실, 센터 설정
- **트레이너**: 스케줄, 담당 회원, 수업 일지, 숙제와 추천 식단, 피드백, 본인 매출과 정산
- **회원**: 다음 수업, 남은 횟수, 수업 일지, 식단과 개인 운동 기록, 인바디, 비포·애프터 사진

데이터는 설치한 사람의 Supabase 계정에만 저장돼요.

## 설치와 사용법

자세한 안내는 [`app/guide.html`](app/guide.html)에 있어요. 앱을 올린 뒤에는 `앱주소/guide.html`에서 볼 수 있어요.

1. Supabase에서 새 프로젝트를 만들어요 (Seoul).
2. SQL Editor에 `supabase/setup.sql` 전체를 붙여넣고 실행해요. 결과에 나온 **관리자 가입 코드**를 적어 둬요.
3. Authentication → Sign In / Providers에서 **Confirm email**을 꺼요.
4. Vercel에서 이 저장소를 가져오고 환경 변수 두 개를 넣어 배포해요.

   | 이름 | 값 |
   |---|---|
   | `SUPABASE_URL` | `https://프로젝트ID.supabase.co` |
   | `SUPABASE_ANON_KEY` | Publishable key (`sb_publishable_...`) 또는 anon public 키 |

5. 생긴 주소를 Supabase → Authentication → URL Configuration에 넣어요.
6. 앱에서 관리자 가입 코드로 가입하고, **센터 설정**에서 이름, 로고, 색, 개인정보 안내를 채워요.
7. (선택) 휴대폰 알림: `supabase/functions/send-reminders/index.ts`를 Edge Function으로 올리고 Verify JWT를 끈 뒤, 센터 설정 → 휴대폰 알림 → 알림 연결하기를 눌러요.

**알아둘 점**
- Vercel 무료(Hobby) 요금제는 비상업적 용도만 허용해요. 센터 운영에 쓰려면 Pro 요금제를 확인해 주세요.
- Supabase 무료 요금제는 일주일 동안 거의 쓰지 않으면 멈추고, 자동 백업이 없어요.
- `service_role`, `sb_secret_` 키는 어디에도 넣지 마세요. 환경 변수에 넣으면 빌드가 멈춰요.
- 회원을 받기 전에 개인정보 안내를 채우고 전문가 검토를 받으세요.

## 이 앱을 나눠 주는 사람에게

1. 이 폴더를 **새 GitHub 저장소**에 올리고 Public으로 바꿔요. (Vercel 설치 버튼은 공개 저장소만 복제할 수 있어요)
2. 그 저장소를 Vercel에 **환경 변수 없이** 배포해요. 예시 데이터로 도는 체험판이 돼요.
3. 홍보 글에는 체험판 주소를 걸어요. 체험판 위쪽 안내를 누르면 `/guide.html`로 이어지고, 그 안의 **내 Vercel에 설치하기** 버튼이 내 저장소로 연결돼요.
   - 저장소가 비공개인 동안에는 Vercel 환경 변수에 `TEMPLATE_REPO` = `none`을 넣어 버튼을 숨기세요. 공개한 뒤 이 값을 지우고 다시 배포하면 버튼이 나와요.
   - 버튼이 안 보이면 Vercel 환경 변수에 `TEMPLATE_REPO` = `https://github.com/내아이디/저장소이름`을 넣고 다시 배포하세요.

## 다른 곳에 올리기

빌드 명령 `node build.mjs`, 결과 폴더 `dist`, 환경 변수 두 개만 맞추면 정적 파일을 올릴 수 있는 다른 서비스에서도 돌아가요.

## 파일 구성

| 파일 | 내용 |
|---|---|
| `app/` | 앱 화면 전체 |
| `app/brand.js`, `app/brandadmin.js` | 이름, 로고, 색 적용과 센터 설정 |
| `app/live.js` | 로그인, 서버 저장, 사진, 알림 |
| `app/sales.js`, `app/settle.js` | 매출과 정산 |
| `app/guide.html` | 설치와 사용법 |
| `supabase/setup.sql` | 데이터베이스와 권한 설치 |
| `supabase/functions/send-reminders/` | 알림 발송 |
| `build.mjs`, `vercel.json` | 배포 설정 |
