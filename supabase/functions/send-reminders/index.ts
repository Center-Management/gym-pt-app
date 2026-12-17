// 수업 알림 발송 (Supabase Edge Function)
// 1) 10분마다 실행돼서 전날 알림을 웹 푸시로 보내요.
// 2) 회원이 식단·개인 운동을 기록하거나 숙제를 끝내면 앱이 이 함수를 불러서 담당 트레이너·관리자에게 알려요.
//    (Supabase 함수 설정의 Verify JWT 는 꺼 두세요 — 로그인 확인은 이 코드 안에서 해요)
//  - 오후 8시(한국 시간) 이후, 다음 날 수업이 있는 회원·트레이너에게 한 번
//  - 알림 설정에서 '수업 전날 알림 받기'를 끈 사람에게는 보내지 않아요
// 3) 관리자가 앱에서 [알림 연결하기]를 누르면 알림 키를 스스로 만들어 저장해요. 따로 넣을 비밀값은 없어요.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

// 서버 전용 키는 Supabase가 함수에 자동으로 넣어 줘요. 새 방식 키를 먼저 쓰고, 없을 때만 예전 방식 키를 써요 (예전 키는 2027년 초에 없어져요)
const envKey = (legacy: string, json: string) => {
  try {
    const keys = JSON.parse(Deno.env.get(json) || "{}") as Record<string, string>;
    const v = keys.default || Object.values(keys)[0];
    if (v) return v;
  } catch (_) { /* 아래에서 예전 방식 키를 써요 */ }
  return Deno.env.get(legacy);
};
const db = createClient(Deno.env.get("SUPABASE_URL")!, envKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS")!, {
  auth: { persistSession: false },
});

type Secrets = Record<string, string>;
async function loadSecrets(): Promise<Secrets> {
  const { data, error } = await db.from("app_secrets").select("key,value");
  if (error) throw error;
  return Object.fromEntries((data || []).map((r: { key: string; value: string }) => [r.key, r.value]));
}
const putSecret = async (key: string, value: string) => {
  const { error } = await db.from("app_secrets").upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw error;
};
// 알림 보낼 준비. 아직 연결 전이면 false
function ready(s: Secrets) {
  if (!s.vapid_public || !s.vapid_private) return false;
  webpush.setVapidDetails(s.vapid_subject || "mailto:admin@example.com", s.vapid_public, s.vapid_private);
  return true;
}
// 알림에 보일 센터 이름과 아이콘
async function brand() {
  const { data } = await db.from("settings").select("data").eq("key", "brand").maybeSingle();
  const b = (data?.data || {}) as { name?: string; icon192?: string };
  return { name: b.name || "PT", icon: b.icon192 || undefined };
}
async function caller(req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  if (!data?.user) return null;
  const { data: p } = await db.from("profiles").select("role,member_id").eq("id", data.user.id).maybeSingle();
  return { id: data.user.id, email: data.user.email || "", role: p?.role || "pending", member_id: p?.member_id as string | null };
}
// 관리자가 [알림 연결하기]를 누르면: 알림 키를 만들고(처음 한 번), 10분 예약이 부를 주소를 저장
async function setup(s: Secrets, email: string) {
  if (!s.vapid_public || !s.vapid_private) {
    const k = webpush.generateVAPIDKeys();
    await putSecret("vapid_public", k.publicKey);
    await putSecret("vapid_private", k.privateKey);
    s.vapid_public = k.publicKey;
  }
  await putSecret("vapid_subject", `mailto:${email || "admin@example.com"}`);
  await putSecret("function_url", `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-reminders`);
  const anon = envKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
  if (anon) await putSecret("anon_key", anon);
  return jres({ publicKey: s.vapid_public });
}

const KST = 9 * 3600e3;
const DAYS = "일월화수목금토";
const k = (d: Date) => new Date(d.getTime() + KST); // UTC getter로 한국 시간을 읽기 위한 변환
const pad = (n: number) => String(n).padStart(2, "0");
const hm = (d: Date) => `${pad(k(d).getUTCHours())}:${pad(k(d).getUTCMinutes())}`;
const md = (d: Date) => `${k(d).getUTCMonth() + 1}.${k(d).getUTCDate()}(${DAYS[k(d).getUTCDay()]})`;

type Msg = { title: string; body: string; tag: string };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const jres = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const cut = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + "…" : t);

// 회원이 식단·개인 운동을 기록하거나 숙제를 다 끝내면, 담당 트레이너와 관리자에게 알림
async function memberEvent(req: Request, ev: { event: string; id: string }) {
  const me = await caller(req);
  if (!me) return jres({ error: "login required" }, 401);
  if (me.role !== "member" || !me.member_id) return jres({ skipped: "not a member" });
  if (!ready(await loadSecrets())) return jres({ skipped: "push not linked" });
  const br = await brand();
  const table = ({ meal: "meals", personal: "personal", plan: "plans" } as Record<string, string>)[ev.event];
  if (!table || !ev.id) return jres({ error: "bad event" }, 400);
  const { data: row } = await db.from(table).select("id,member_id,data").eq("id", ev.id).maybeSingle();
  if (!row || row.member_id !== me.member_id) return jres({ error: "not found" }, 404);
  const d = row.data || {};
  if (ev.event === "plan" && !((d.done || []).length >= (d.items || []).length && (d.items || []).length)) return jres({ skipped: "not done" });
  const { data: m } = await db.from("members").select("id,trainer_id,data").eq("id", me.member_id).maybeSingle();
  const name = m?.data?.name || "회원";
  const { data: t } = m?.trainer_id ? await db.from("trainers").select("user_id").eq("id", m.trainer_id).maybeSingle() : { data: null };
  const { data: staff } = await db.from("profiles").select("id,role,notify").or(`role.eq.admin${t?.user_id ? `,id.eq.${t.user_id}` : ""}`);
  const to = (staff || []).filter((p) => (p.notify || {}).member !== false).map((p) => p.id);
  let msg: Msg;
  if (ev.event === "meal") {
    const first = String(d.foods || "").split("\n").filter(Boolean);
    msg = { title: `${name} 회원 식단 기록`, body: `${d.slot || ""}${d.time ? " " + d.time : ""} · ${cut(first.join(", "), 40)}${d.kcal ? ` · ${d.kcal}kcal` : ""}`, tag: `meal-${row.id}` };
  } else if (ev.event === "personal") {
    const names = (d.log || []).map((x: { name: string }) => x.name).filter(Boolean);
    msg = { title: `${name} 회원 개인 운동 기록`, body: cut(names.join(" · ") || "운동 기록을 남겼어요", 60), tag: `pw-${row.id}` };
  } else {
    msg = { title: `${name} 회원 숙제 완료`, body: `'${cut(d.title || "숙제", 30)}' ${(d.items || []).length}개 항목을 모두 끝냈어요`, tag: `plan-${row.id}` };
  }
  let sent = 0;
  if (to.length) {
    const { data: subs } = await db.from("push_subscriptions").select("*").in("user_id", to);
    for (const sub of subs || []) {
      try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify({ ...msg, icon: br.icon }), { TTL: 3600 }); sent++; }
      catch (e) { const code = (e as { statusCode?: number }).statusCode; if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint); }
    }
  }
  return jres({ sent, staff: to.length });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const raw = await req.text();
  let body: { test?: boolean; setup?: boolean; event?: string; id?: string } = {};
  try { body = raw ? JSON.parse(raw) : {}; } catch (_) { /* 빈 요청 */ }
  if (body.event) return await memberEvent(req, body as { event: string; id: string });
  const secrets = await loadSecrets();
  if (body.setup || body.test) {
    const me = await caller(req);
    if (me?.role !== "admin") return jres({ error: "admin only" }, 403);
    if (body.setup) return await setup(secrets, me.email);
  } else if (!secrets.cron_secret || req.headers.get("x-cron-secret") !== secrets.cron_secret) {
    return new Response("forbidden", { status: 403 });
  }
  if (!ready(secrets)) return jres({ skipped: "push not linked" });
  const br = await brand();
  const now = new Date();
  const out = { before: 0, sent: 0, removed: 0 };

  // 시험 발송: 관리자 계정(들)의 휴대폰으로 바로 한 번 보내요
  if (body.test) {
    const { data: admins } = await db.from("profiles").select("id").eq("role", "admin");
    const ids = (admins || []).map((a) => a.id);
    const { data: subs } = ids.length ? await db.from("push_subscriptions").select("*").in("user_id", ids) : { data: [] };
    for (const sub of subs || []) {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys },
          JSON.stringify({ title: `${br.name} 알림 시험`, body: "이 알림이 보이면 수업 알림 설정이 끝난 거예요.", tag: "test", icon: br.icon }), { TTL: 600 });
        out.sent++;
      } catch (e) { (out as Record<string, unknown>).error = String((e as Error).message || e); }
    }
    return jres({ ...out, admin_devices: (subs || []).length });
  }

  await putSecret("last_run", now.toISOString());

  const [mRes, tRes, pRes] = await Promise.all([
    db.from("members").select("id,user_id,data"),
    db.from("trainers").select("id,user_id,data"),
    db.from("profiles").select("id,notify"),
  ]);
  if (mRes.error || tRes.error || pRes.error) {
    return Response.json({ error: mRes.error || tRes.error || pRes.error }, { status: 500 });
  }
  const mem = new Map(mRes.data!.map((m) => [m.id, m]));
  const tr = new Map(tRes.data!.map((t) => [t.id, t]));
  const pref = new Map(pRes.data!.map((p) => [p.id, p.notify || {}]));
  const inbox = new Map<string, Msg[]>();
  const add = (uid: string | null | undefined, kind: "before", msg: Msg) => {
    if (!uid) return;
    if ((pref.get(uid) || {})[kind] === false) return;
    if (!inbox.has(uid)) inbox.set(uid, []);
    inbox.get(uid)!.push(msg);
  };

  // 전날 알림 (한국 시간 20:00 이후)
  if (k(now).getUTCHours() >= 20) {
    const t = k(new Date(now.getTime() + 864e5));
    const ymd = `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
    const start = new Date(`${ymd}T00:00:00+09:00`);
    const end = new Date(start.getTime() + 864e5);
    const { data: ss } = await db.from("sessions").select("id,member_id,trainer_id,starts_at")
      .eq("status", "planned").eq("reminded_before", false)
      .gte("starts_at", start.toISOString()).lt("starts_at", end.toISOString()).order("starts_at");
    const perTrainer = new Map<string, string[]>();
    for (const s of ss || []) {
      const m = mem.get(s.member_id), tt = tr.get(s.trainer_id), d = new Date(s.starts_at);
      add(m?.user_id, "before", { title: "내일 PT 수업이 있어요", body: `${md(d)} ${hm(d)} · ${tt?.data?.name ?? ""} 트레이너`, tag: `b-${s.id}` });
      if (tt?.user_id) {
        if (!perTrainer.has(tt.user_id)) perTrainer.set(tt.user_id, []);
        perTrainer.get(tt.user_id)!.push(`${hm(d)} ${m?.data?.name ?? ""}`);
      }
    }
    for (const [uid] of perTrainer) add(uid, "before", { title: `${br.name} · 내일 수업 안내`, body: "다음 날 수업 스케줄 확인하세요.", tag: "b-day" });
    if (ss?.length) {
      await db.from("sessions").update({ reminded_before: true }).in("id", ss.map((s) => s.id));
      out.before = ss.length;
    }
  }

  // 발송
  if (inbox.size) {
    const { data: subs } = await db.from("push_subscriptions").select("*").in("user_id", [...inbox.keys()]);
    for (const sub of subs || []) {
      for (const msg of inbox.get(sub.user_id) || []) {
        try {
          await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify({ ...msg, icon: br.icon }), { TTL: 3600 });
          out.sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) {
            await db.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
            out.removed++;
            break;
          }
        }
      }
    }
  }
  return Response.json(out);
});
