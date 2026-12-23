// New-message notifications. Each channel turns on when its secret is set:
//   RESEND_API_KEY      email via Resend (to NOTIFY_EMAIL, or the site's contact email)
//   NOTIFY_WEBHOOK_URL  JSON POST to any webhook (n8n, Make, Zapier, Slack, ...)
import { first, run } from './db.js';

// Keep the outcome of the last email attempt so the admin can see why alerts fail.
async function record(env, status) {
  await run(env, "INSERT INTO settings (k, v) VALUES ('notify_last', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", JSON.stringify({ ...status, at: new Date().toISOString() })).catch(() => {});
}

export async function notifyNewMessage(env, msg, origin) {
  const jobs = [];
  if (env.RESEND_API_KEY) {
    const to = env.NOTIFY_EMAIL || (await first(env, "SELECT v FROM settings WHERE k = 'email'"))?.v;
    if (!to) await record(env, { ok: false, error: 'No contact email set' });
    if (to) {
      const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      const row = (k, v) => (v ? `<tr><td style="padding:4px 12px 4px 0;color:#667"><b>${k}</b></td><td>${esc(v)}</td></tr>` : '');
      jobs.push(fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: env.NOTIFY_FROM || 'Portfolio <onboarding@resend.dev>',
          to: [to],
          reply_to: msg.email,
          subject: `New message from ${msg.name}${msg.topic ? ' · ' + msg.topic : ''}`,
          text: `${msg.name} <${msg.email}>${msg.company ? '\nCompany: ' + msg.company : ''}\nTopic: ${msg.topic}\n\n${msg.message}\n\nReply to this email to answer, or open ${origin}/admin/messages`,
          html: `<table style="font:14px system-ui,sans-serif">${row('Name', msg.name)}${row('Email', msg.email)}${row('Company', msg.company)}${row('Topic', msg.topic)}</table>
<p style="font:14px/1.6 system-ui,sans-serif;white-space:pre-wrap">${esc(msg.message)}</p>
<p style="font:13px system-ui,sans-serif;color:#667">Reply to this email to answer, or <a href="${origin}/admin/messages">open your inbox</a>.</p>`,
        }),
      }).then(async (r) => {
        const body = (await r.text()).slice(0, 500);
        if (!r.ok) console.error('Resend', r.status, body);
        await record(env, { ok: r.ok, status: r.status, to, response: body });
      }, (e) => record(env, { ok: false, error: String(e) })));
    }
  }
  if (env.NOTIFY_WEBHOOK_URL) {
    jobs.push(fetch(env.NOTIFY_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'contact_message', ...msg, admin_url: `${origin}/admin/messages`, received_at: new Date().toISOString() }),
    }).then((r) => { if (!r.ok) console.error('Webhook', r.status); }));
  }
  await Promise.allSettled(jobs);
}
