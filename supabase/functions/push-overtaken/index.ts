// Envoie les notifications « vous avez été dépassé » pour un nouveau score.
// Appelée par le déclencheur scores_notify_overtaken ; chaque score n'est traité qu'une fois (voir push_targets).
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const db = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, { auth: { persistSession: false } })
webpush.setVapidDetails('https://erainel.github.io/play/', Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('POST uniquement', { status: 405 })
  let scoreId: number
  try { scoreId = Number((await req.json()).score_id) } catch { return new Response('JSON invalide', { status: 400 }) }
  if (!Number.isSafeInteger(scoreId)) return new Response('score_id invalide', { status: 400 })

  const { data, error } = await db.rpc('push_targets', { p_score_id: scoreId })
  if (error) return new Response(error.message, { status: 500 })
  const rows = (data ?? []) as { endpoint: string; p256dh: string; auth: string; title: string; body: string }[]

  let sent = 0
  await Promise.all(rows.map(async (r) => {
    try {
      await webpush.sendNotification(
        { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } },
        JSON.stringify({ title: r.title, body: r.body, url: '/play/#/classement' }),
        { TTL: 3600, urgency: 'normal' },
      )
      sent++
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode
      // Appareil désabonné ou abonnement expiré : on l'oublie.
      if (code === 404 || code === 410) await db.rpc('push_forget', { p_endpoint: r.endpoint })
    }
  }))
  return Response.json({ targets: rows.length, sent })
})
