import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { requestSlackInvitation } from './actions'
import RequestSlackInvitationForm from './RequestSlackInvitationForm'

vi.mock('./actions', () => ({ requestSlackInvitation: vi.fn() }))

const fillInAndSubmit = async () => {
  const user = userEvent.setup()

  await user.type(screen.getByLabelText('Namn'), 'Anna')
  await user.type(screen.getByLabelText('E-mail'), 'anna@example.com')
  await user.type(
    screen.getByLabelText('Hur länge har du varit frilansare?'),
    '2 år',
  )
  await user.type(screen.getByLabelText(/Vad heter ditt företag/), 'Anna AB')
  await user.type(
    screen.getByLabelText('Länk till din Linkedin-profil'),
    'https://linkedin.com/in/anna',
  )
  await user.click(screen.getByLabelText(/Jag är igång som frilansare/))
  await user.type(screen.getByLabelText(/Motivering/), 'Jag frilansar')
  await user.click(screen.getByRole('button', { name: 'Skicka in ansökan' }))
}

describe('RequestSlackInvitationForm', () => {
  beforeEach(() => {
    vi.mocked(requestSlackInvitation).mockReset()
  })

  it('confirms a successful application', async () => {
    vi.mocked(requestSlackInvitation).mockResolvedValue({ status: 'SUCCESS' })
    render(<RequestSlackInvitationForm />)

    await fillInAndSubmit()

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Din ansökan är inskickad',
    )
    const formData = vi.mocked(requestSlackInvitation).mock.calls[0]![1]
    expect(formData.get('companyName')).toBe('Anna AB')
    // The hidden field is sent, empty.
    expect(formData.get('contact_me_by_fax_only')).toBe('')
  })

  it('says what to fix and keeps what was written', async () => {
    vi.mocked(requestSlackInvitation).mockImplementation(async (_, data) => ({
      status: 'ERROR',
      error: 'Kontrollera e-postadressen.',
      values: { name: String(data.get('name')), email: 'anna@' },
    }))
    render(<RequestSlackInvitationForm />)

    await fillInAndSubmit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Kontrollera e-postadressen.',
    )
    expect(screen.getByLabelText('Namn')).toHaveValue('Anna')
    expect(screen.getByLabelText('E-mail')).toHaveValue('anna@')
    expect(
      screen.getByRole('button', { name: 'Skicka in ansökan' }),
    ).toBeEnabled()
  })

  it('lets people without a Linkedin profile say so', async () => {
    // Like the real action, the answer says what was ticked.
    vi.mocked(requestSlackInvitation).mockImplementation(async (_, data) => ({
      status: 'ERROR',
      error: 'Kontrollera e-postadressen.',
      noLinkedin: data.get('no-linkedin') === 'on',
    }))
    const user = userEvent.setup()
    render(<RequestSlackInvitationForm />)

    const link = screen.getByLabelText('Länk till din Linkedin-profil')
    expect(link).toBeRequired()

    await user.click(screen.getByLabelText('Jag har ingen Linkedin-profil'))
    expect(link).toBeDisabled()
    expect(link).not.toBeRequired()

    await user.type(screen.getByLabelText('Namn'), 'Anna')
    await user.type(screen.getByLabelText('E-mail'), 'anna@example.com')
    await user.type(
      screen.getByLabelText('Hur länge har du varit frilansare?'),
      '2 år',
    )
    await user.type(screen.getByLabelText(/Vad heter ditt företag/), 'Anna AB')
    await user.click(screen.getByLabelText(/Jag är igång som frilansare/))
    await user.type(screen.getByLabelText(/Motivering/), 'Jag frilansar')
    await user.click(screen.getByRole('button', { name: 'Skicka in ansökan' }))

    const formData = vi.mocked(requestSlackInvitation).mock.calls[0]![1]
    expect(formData.get('no-linkedin')).toBe('on')
    expect(formData.has('linkedin')).toBe(false)

    // The choice survives the form being reset after an error.
    await screen.findByRole('alert')
    expect(screen.getByLabelText('Jag har ingen Linkedin-profil')).toBeChecked()
    expect(link).toBeDisabled()
  })

  it('keeps the hidden field away from people', () => {
    render(<RequestSlackInvitationForm />)

    expect(
      screen.queryByRole('textbox', { name: /Lämna det här fältet tomt/ }),
    ).toBeNull()
  })
})
