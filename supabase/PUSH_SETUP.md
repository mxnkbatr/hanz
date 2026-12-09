# App: "My enrolments" and push notifications — one-time setup

The mobile app (`mobile/`) shows a signed-in student their enrolments and can
send a push when an admin changes the status. Until these steps are done the
app works as before: the "My enrolments" section stays hidden and no pushes go out.

## 1. Database (SQL Editor, once)

Run `supabase/enrollments-user.sql`. It:

- adds `enrollments.user_id` (filled automatically for signed-in users),
- lets each user read only their own enrolments,
- creates `push_tokens` (each user manages only their own tokens).

## 2. EAS project (for push tokens)

Expo push tokens need an EAS project id:

```bash
cd mobile
npx eas-cli@latest login
npx eas-cli@latest init      # writes extra.eas.projectId into app.json
```

Pushes need a development or store build (Expo Go on Android can't receive them).

## 3. Edge function

```bash
npx supabase secrets set WEBHOOK_SECRET=<random string> --project-ref <ref>
npx supabase functions deploy push-status --no-verify-jwt --project-ref <ref>
```

## 4. Database Webhook

Supabase → Database → Webhooks → Create:

- Table `public.enrollments`, event **Update**
- Type: Supabase Edge Function → `push-status`
- HTTP header `x-webhook-secret: <the same random string>`

Test: sign in on the app, enrol, then change that enrolment's status in
Admin → Хүсэлтүүд. The phone should get "Бүртгэл хүлээн авлаа ✅".
