// 배포용 파일 만들기: app/ 을 dist/ 로 복사하고, 서버 주소와 공개 키를 config.js 에 넣어요.
// Vercel · Cloudflare Pages · Netlify 에서 똑같이 동작해요 (빌드 명령: node build.mjs, 결과 폴더: dist)
import { cpSync, rmSync, writeFileSync } from 'node:fs';

const env = process.env;
const url0 = (env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const key = (env.SUPABASE_ANON_KEY || env.SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '').trim();
const stop = m => { console.error(`\n[설정 오류] ${m}\n`); process.exit(1); };

if (!!url0 !== !!key) stop('SUPABASE_URL 과 SUPABASE_ANON_KEY 를 둘 다 넣어 주세요. (체험판으로 배포하려면 둘 다 비워 두세요)');
let url = '';
if (url0) {
  try { url = new URL(/^https?:\/\//.test(url0) ? url0 : `https://${url0}`).origin; } catch { stop('SUPABASE_URL 모양이 이상해요. 예) https://abcdefgh.supabase.co'); }
  if (/supabase\.com$/.test(new URL(url).hostname)) stop('SUPABASE_URL 에 대시보드 주소를 넣었어요. https://(프로젝트 ID).supabase.co 주소를 넣어 주세요.');
  // 서버 전용 키가 공개 파일에 들어가면 회원 정보가 전부 새 나가요
  let role = '';
  try { role = JSON.parse(Buffer.from(key.split('.')[1] || '', 'base64url').toString()).role || ''; } catch { /* 새 방식 키 */ }
  if (key.startsWith('sb_secret_') || role === 'service_role') stop('SUPABASE_ANON_KEY 에 비밀 키를 넣었어요. anon(public) 또는 sb_publishable_ 로 시작하는 키를 넣어 주세요. 방금 넣은 비밀 키는 Supabase에서 새로 바꾸는 게 안전해요.');
  if (role !== 'anon' && !key.startsWith('sb_publishable_')) stop('SUPABASE_ANON_KEY 값이 키가 아니에요. anon(public) 키나 sb_publishable_ 로 시작하는 키를 넣어 주세요.');
}

if (key.startsWith('eyJ')) console.warn('\n[알림] 예전 방식(anon) 키예요. Supabase가 2027년 초에 없앨 예정이니 sb_publishable_ 로 시작하는 키로 바꿔 주세요.\n');
rmSync('dist', { recursive: true, force: true });
cpSync('app', 'dist', { recursive: true });
cpSync('supabase/setup.sql', 'dist/install/setup.txt');
cpSync('supabase/functions/send-reminders/index.ts', 'dist/install/send-reminders.txt');
if (url) writeFileSync('dist/config.js', `window.GYM_CONFIG = ${JSON.stringify({ supabaseUrl: url, supabaseAnonKey: key })};\n`);

// 체험판(서버 없이 배포한 원본)의 사용법 페이지에는 [내 Vercel에 설치] 버튼이 이 저장소로 연결돼요
// TEMPLATE_REPO=none 이면 버튼을 숨겨요 (저장소가 아직 비공개일 때)
const repo = env.TEMPLATE_REPO === 'none' ? '' : env.TEMPLATE_REPO || (!url && env.VERCEL_GIT_REPO_OWNER && env.VERCEL_GIT_REPO_SLUG ? `https://github.com/${env.VERCEL_GIT_REPO_OWNER}/${env.VERCEL_GIT_REPO_SLUG}` : '');
writeFileSync('dist/guide-config.js', `window.GUIDE_REPO = ${JSON.stringify(repo)};\n`);
console.log(url ? `완료: ${url} 에 연결돼요` : '완료: 체험 모드 (예시 데이터)');
