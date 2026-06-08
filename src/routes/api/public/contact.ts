import { createClient } from '@supabase/supabase-js'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

const contactSchema = z.object({
  nome: z.string().trim().min(1, 'Nome obrigatório').max(200),
  email: z.string().trim().email('Email inválido').max(255),
  telefone: z.string().trim().min(3, 'Telefone obrigatório').max(40),
  mensagem: z.string().trim().min(1, 'Mensagem obrigatória').max(2000),
})

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')

const buildContactEmailHtml = ({
  nome,
  email,
  telefone,
  mensagem,
}: z.infer<typeof contactSchema>) => `
<!doctype html>
<html lang="pt">
  <body style="margin:0;background:#ffffff;font-family:Arial,sans-serif;color:#333333;">
    <main style="max-width:620px;margin:0 auto;padding:28px 24px;">
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#1a1a1a;">Novo pedido de informação</h1>
      <p style="margin:0 0 20px;font-size:16px;line-height:1.5;">Recebeu um novo pedido de informação através do site Riba d'Olt.</p>
      <hr style="border:none;border-top:1px solid #e5e5e5;margin:20px 0;" />
      <p style="margin:0 0 6px;font-size:14px;font-weight:bold;color:#555555;">Nome</p>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.5;">${escapeHtml(nome)}</p>
      <p style="margin:0 0 6px;font-size:14px;font-weight:bold;color:#555555;">Email</p>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.5;">${escapeHtml(email)}</p>
      <p style="margin:0 0 6px;font-size:14px;font-weight:bold;color:#555555;">Telefone</p>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.5;">${escapeHtml(telefone)}</p>
      <p style="margin:0 0 6px;font-size:14px;font-weight:bold;color:#555555;">Mensagem</p>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.5;white-space:pre-wrap;">${escapeHtml(mensagem)}</p>
      <hr style="border:none;border-top:1px solid #e5e5e5;margin:20px 0;" />
      <p style="margin:0;text-align:center;font-size:12px;color:#888888;">Riba d'Olt — Investimento Imobiliário Premium | CFS</p>
    </main>
  </body>
</html>`

function generateToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export const Route = createFileRoute('/api/public/contact')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

        if (!supabaseUrl || !supabaseServiceKey) {
          return Response.json(
            { error: 'Server configuration error' },
            { status: 500 }
          )
        }

        let body: unknown
        try {
          body = await request.json()
        } catch {
          return Response.json(
            { error: 'Invalid JSON body' },
            { status: 400 }
          )
        }

        const parsed = contactSchema.safeParse(body)
        if (!parsed.success) {
          return Response.json(
            { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' },
            { status: 400 }
          )
        }

        const { nome, email, telefone, mensagem } = parsed.data
        const supabase = createClient(supabaseUrl, supabaseServiceKey)
        const text = `Novo pedido de informação — Riba d'Olt\n\nNome: ${nome}\nEmail: ${email}\nTelefone: ${telefone}\nMensagem:\n${mensagem}`
        const recipientEmail = 'info@ribadolt.com'

        // 1. Insert lead
        const { error: insertError } = await supabase.from('leads').insert({
          nome,
          email,
          telefone,
          mensagem,
          valor: null,
        })

        if (insertError) {
          console.error('Failed to insert lead', { error: insertError })
          return Response.json(
            { error: 'Failed to save lead' },
            { status: 500 }
          )
        }

        const normalizedRecipient = recipientEmail.toLowerCase()
        const { data: existingToken, error: tokenLookupError } = await supabase
          .from('email_unsubscribe_tokens')
          .select('token, used_at')
          .eq('email', normalizedRecipient)
          .maybeSingle()

        if (tokenLookupError) {
          console.error('Failed to look up unsubscribe token', { error: tokenLookupError })
          return Response.json(
            { error: 'Failed to prepare email' },
            { status: 500 }
          )
        }

        let unsubscribeToken = existingToken?.used_at ? null : existingToken?.token
        if (!unsubscribeToken) {
          const newToken = generateToken()
          const { data: storedToken, error: tokenError } = await supabase
            .from('email_unsubscribe_tokens')
            .upsert(
              { token: newToken, email: normalizedRecipient, used_at: null },
              { onConflict: 'email' }
            )
            .select('token')
            .single()

          if (tokenError || !storedToken) {
            console.error('Failed to create unsubscribe token', { error: tokenError })
            return Response.json(
              { error: 'Failed to prepare email' },
              { status: 500 }
            )
          }
          unsubscribeToken = storedToken.token
        }

        // 2. Enqueue notification email
        const messageId = crypto.randomUUID()
        const idempotencyKey = `contact-${messageId}`

        const { error: enqueueError } = await supabase.rpc('enqueue_email', {
          queue_name: 'transactional_emails',
          payload: {
            message_id: messageId,
            to: recipientEmail,
            from: 'Riba d\'Olt <noreply@ribadolt.com>',
            sender_domain: 'notify.ribadolt.com',
            subject: `Novo pedido de informação — ${nome}`,
            html: buildContactEmailHtml(parsed.data),
            text,
            purpose: 'transactional',
            label: 'contact-notification',
            idempotency_key: idempotencyKey,
            unsubscribe_token: unsubscribeToken,
            queued_at: new Date().toISOString(),
          },
        })

        if (enqueueError) {
          console.error('Failed to enqueue email', { error: enqueueError })
          // Don't fail the request — the lead was saved
        }

        // 3. Enqueue acknowledgement email to the user
        try {
          const userEmail = email.toLowerCase()
          const { data: existingUserToken, error: userTokenLookupError } = await supabase
            .from('email_unsubscribe_tokens')
            .select('token, used_at')
            .eq('email', userEmail)
            .maybeSingle()

          if (userTokenLookupError) {
            console.error('Failed to look up user unsubscribe token', { error: userTokenLookupError })
          } else {
            let userUnsubscribeToken = existingUserToken?.used_at ? null : existingUserToken?.token
            if (!userUnsubscribeToken) {
              const newUserToken = generateToken()
              const { data: storedUserToken, error: userTokenError } = await supabase
                .from('email_unsubscribe_tokens')
                .upsert(
                  { token: newUserToken, email: userEmail, used_at: null },
                  { onConflict: 'email' }
                )
                .select('token')
                .single()
              if (userTokenError || !storedUserToken) {
                console.error('Failed to create user unsubscribe token', { error: userTokenError })
              } else {
                userUnsubscribeToken = storedUserToken.token
              }
            }

            if (userUnsubscribeToken) {
              const ackMessageId = crypto.randomUUID()
              const ackText = `Olá,\n\nObrigado pelo seu contacto através do nosso website.\nRecebemos os seus dados com sucesso e a nossa equipa vai analisar o seu pedido o mais brevemente possível.\n\nAtenciosamente,\nEquipa Riba d'Olt / CFS`
              const ackHtml = `<!doctype html>
<html lang="pt">
  <body style="margin:0;background:#ffffff;font-family:Arial,sans-serif;color:#333333;">
    <main style="max-width:620px;margin:0 auto;padding:28px 24px;">
      <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#1a1a1a;">Recebemos o seu pedido</h1>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.6;">Olá${nome ? ` ${escapeHtml(nome)}` : ''},</p>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.6;">Obrigado pelo seu contacto através do nosso website.</p>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.6;">Recebemos os seus dados com sucesso e a nossa equipa vai analisar o seu pedido o mais brevemente possível.</p>
      <p style="margin:24px 0 4px;font-size:16px;line-height:1.6;">Atenciosamente,</p>
      <p style="margin:0 0 14px;font-size:16px;line-height:1.6;"><strong>Equipa Riba d'Olt / CFS</strong></p>
      <hr style="border:none;border-top:1px solid #e5e5e5;margin:24px 0;" />
      <p style="margin:0;text-align:center;font-size:12px;color:#888888;">Riba d'Olt — Investimento Imobiliário Premium | CFS</p>
    </main>
  </body>
</html>`

              const { error: ackEnqueueError } = await supabase.rpc('enqueue_email', {
                queue_name: 'transactional_emails',
                payload: {
                  message_id: ackMessageId,
                  to: email,
                  from: 'Riba d\'Olt <noreply@ribadolt.com>',
                  sender_domain: 'notify.ribadolt.com',
                  subject: 'Recebemos o seu pedido de informação - Riba d\'Olt',
                  html: ackHtml,
                  text: ackText,
                  purpose: 'transactional',
                  label: 'contact-acknowledgement',
                  idempotency_key: `contact-ack-${ackMessageId}`,
                  unsubscribe_token: userUnsubscribeToken,
                  queued_at: new Date().toISOString(),
                },
              })

              if (ackEnqueueError) {
                console.error('Failed to enqueue acknowledgement email', { error: ackEnqueueError })
              }
            }
          }
        } catch (ackErr) {
          console.error('Unexpected error enqueueing acknowledgement email', { error: ackErr })
        }

        return Response.json({ success: true })

      },
    },
  },
})
