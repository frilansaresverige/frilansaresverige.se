'use server'

import {
  checkApplication,
  type ApplicationValues,
} from '@/lib/membershipApplication'

export interface RequestSlackInvitationState {
  status: 'IDLE' | 'SUCCESS' | 'ERROR'
  // What to fix, when the application wasn't accepted.
  error?: string
  // What was written, so the form can show it again.
  values?: Partial<ApplicationValues>
  noLinkedin?: boolean
}

const FAILED = 'Något gick fel. Försök igen.'

export async function requestSlackInvitation(
  _previousState: RequestSlackInvitationState,
  formData: FormData,
): Promise<RequestSlackInvitationState> {
  const check = checkApplication(formData)

  // Bots get the same answer as people, so they have no reason to try again.
  if (check.kind === 'spam') {
    console.log(`Dropped a membership application as spam: ${check.reason}.`)
    return { status: 'SUCCESS' }
  }

  if (check.kind === 'invalid') {
    return {
      status: 'ERROR',
      error: check.error,
      values: check.values,
      noLinkedin: check.noLinkedin,
    }
  }

  const webhookUrl = process.env.SLACK_REQUEST_INVITE_WEBHOOK_URL

  if (!webhookUrl) {
    console.error('SLACK_REQUEST_INVITE_WEBHOOK_URL is not set')
    return {
      status: 'ERROR',
      error: FAILED,
      values: check.values,
      noLinkedin: check.noLinkedin,
    }
  }

  const { name, email, howlong, companyName, linkedin, motivation } =
    check.values
  const companySearchUrl = `https://www.allabolag.se/what/${encodeURIComponent(companyName)}`

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'Request for Slack invitation',
        icon_emoji: ':raised_hands:',
        text:
          'Ny frilansare på ingång! \n' +
          `Namn: ${name} \n` +
          `Email: ${email} \n` +
          `Tid som frilansare: ${howlong} \n` +
          `Företagsnamn: ${companyName}, ${companySearchUrl} \n` +
          `Linkedin: ${check.noLinkedin ? 'Har ingen Linkedin-profil' : linkedin} \n` +
          `Motivering: ${motivation}`,
      }),
      signal: AbortSignal.timeout(10_000),
    })

    if (!response.ok) {
      throw new Error(
        `Slack responded with ${response.status}: ${await response.text()}`,
      )
    }
  } catch (error) {
    console.error('Failed to forward a Slack invitation request:', error)
    return {
      status: 'ERROR',
      error: FAILED,
      values: check.values,
      noLinkedin: check.noLinkedin,
    }
  }

  return { status: 'SUCCESS' }
}
