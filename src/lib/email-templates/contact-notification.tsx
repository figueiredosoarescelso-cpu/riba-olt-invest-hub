import React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Text, Hr, Section } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  nome?: string
  email?: string
  telefone?: string
  mensagem?: string
}

const Email = ({ nome, email, telefone, mensagem }: Props) => (
  <Html lang="pt" dir="ltr">
    <Head />
    <Preview>Novo pedido de informação — Riba d'Olt</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={heading}>Novo pedido de informação</Heading>
        <Text style={paragraph}>Recebeu um novo pedido de informação através do site Riba d'Olt.</Text>
        <Hr style={hr} />
        <Section>
          <Text style={label}>Nome:</Text>
          <Text style={value}>{nome || 'N/A'}</Text>

          <Text style={label}>Email:</Text>
          <Text style={value}>{email || 'N/A'}</Text>

          <Text style={label}>Telefone:</Text>
          <Text style={value}>{telefone || 'N/A'}</Text>

          <Text style={label}>Mensagem:</Text>
          <Text style={value}>{mensagem || 'N/A'}</Text>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>Riba d'Olt — Investimento Imobiliário Premium | CFS</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: 'Novo pedido de informação — Riba d\'Olt',
  displayName: 'Contact Form Notification',
  previewData: {
    nome: 'João Silva',
    email: 'joao@example.com',
    telefone: '+351 912 345 678',
    mensagem: 'Gostaria de receber mais informações sobre os apartamentos T2.',
  },
  to: 'info@ribadolt.com',
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '20px 25px', maxWidth: '600px' }
const heading = { fontSize: '24px', fontWeight: 'bold', color: '#1a1a1a', marginBottom: '16px' }
const paragraph = { fontSize: '16px', lineHeight: '1.5', color: '#333333', marginBottom: '12px' }
const label = { fontSize: '14px', fontWeight: 'bold', color: '#555555', marginTop: '12px', marginBottom: '4px' }
const value = { fontSize: '16px', color: '#333333', marginTop: '0', marginBottom: '8px' }
const hr = { border: 'none', borderTop: '1px solid #e5e5e5', margin: '20px 0' }
const footer = { fontSize: '12px', color: '#888888', marginTop: '20px', textAlign: 'center' as const }
