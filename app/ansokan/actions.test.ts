import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { requestSlackInvitation } from './actions'

const application = {
  name: 'Anna Andersson',
  email: 'anna@example.com',
  howlong: '2 år',
  companyName: 'Anna Konsult AB',
  linkedin: 'https://www.linkedin.com/in/anna',
  motivation: 'Jag frilansar.',
  'freelancer-confirmation': 'on',
}

const form = (values: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value)
  }
  return data
}

describe('requestSlackInvitation', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.stubEnv('SLACK_REQUEST_INVITE_WEBHOOK_URL', 'https://hooks.example/x')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset().mockResolvedValue(new Response('ok'))
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('forwards a real application to Slack', async () => {
    const result = await requestSlackInvitation(
      { status: 'IDLE' },
      form(application),
    )

    expect(result).toEqual({ status: 'SUCCESS' })
    expect(fetchMock).toHaveBeenCalledOnce()
    const body = JSON.parse(fetchMock.mock.calls[0]![1].body)
    expect(body.text).toContain('Namn: Anna Andersson')
  })

  it('tells the admins when someone has no Linkedin profile', async () => {
    await requestSlackInvitation(
      { status: 'IDLE' },
      form({ ...application, linkedin: '', 'no-linkedin': 'on' }),
    )

    const body = JSON.parse(fetchMock.mock.calls[0]![1].body)
    expect(body.text).toContain('Linkedin: Har ingen Linkedin-profil')
  })

  it('thanks bots without forwarding anything', async () => {
    const result = await requestSlackInvitation(
      { status: 'IDLE' },
      form({ ...application, contact_me_by_fax_only: 'https://spam.example' }),
    )

    expect(result).toEqual({ status: 'SUCCESS' })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns mistakes with what was written', async () => {
    const result = await requestSlackInvitation(
      { status: 'IDLE' },
      form({ ...application, linkedin: 'anna' }),
    )

    expect(result.status).toBe('ERROR')
    expect(result.error).toContain('Linkedin')
    expect(result.values?.name).toBe('Anna Andersson')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
