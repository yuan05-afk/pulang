import { answer, auth, body, limit, Refusal, setCookie, sql, text, user, visitor } from './_shared.js'

/** Who is signed in. */
export const GET = answer(async r => ({ email: (await user(r))?.email ?? null }))

/** With an email: sends a code. With an email and a code: signs in. */
export const POST = answer(async r => {
  const b = await body(r), email = text(b.email, 200).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Refusal(400, 'Please check the email address.')
  if (b.code === undefined) {
    await limit(visitor(r), 'code', 8); await limit(email, 'code', 4)
    const sent = await auth('email-otp/send-verification-otp', r, { email, type: 'sign-in' })
    if (!sent.ok) { console.error('code not sent', sent.status, sent.data?.code); throw new Refusal(sent.status === 429 ? 429 : 502, sent.status === 429 ? 'Too many tries. Please wait a few minutes.' : 'We could not send the code. Please try again.') }
    return { sent: true }
  }
  await limit(email, 'try', 10)
  const got = await auth('sign-in/email-otp', r, { email, otp: text(b.code, 10).replace(/\D/g, '') })
  if (!got.ok || !got.session || !got.data?.user) throw new Refusal(got.status === 429 || got.data?.code === 'TOO_MANY_ATTEMPTS' ? 429 : 400, got.data?.code === 'OTP_EXPIRED' ? 'That code has expired. Ask for a new one.' : got.data?.code === 'TOO_MANY_ATTEMPTS' ? 'Too many wrong codes. Ask for a new one.' : 'That code is not right. Please check it.')
  // only codes are used here, so a password someone else set for this address must not work
  await sql()`delete from neon_auth.account where "userId" = ${got.data.user.id}::uuid and "providerId" = 'credential'`
  return Response.json({ email: got.data.user.email }, { headers: { 'Set-Cookie': setCookie(got.session, 60 * 60 * 24 * 7), 'Cache-Control': 'no-store' } })
})

/** Signs out. */
export const DELETE = answer(async r => { await body(r); await auth('sign-out', r, {}); return Response.json({ email: null }, { headers: { 'Set-Cookie': setCookie('', 0) } }) })
