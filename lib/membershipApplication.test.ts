import { describe, expect, it } from 'vitest'

import { checkApplication, HONEYPOT_FIELD } from './membershipApplication'

const valid = {
  name: 'Anna Andersson',
  email: 'anna@example.com',
  howlong: '2 år',
  companyName: 'Anna Konsult AB',
  linkedin: 'https://www.linkedin.com/in/anna-andersson',
  motivation: 'Jag frilansar som utvecklare och vill hitta kollegor.',
  'freelancer-confirmation': 'on',
}

const form = (values: Record<string, string>) => {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value)
  }
  return data
}

describe('checkApplication', () => {
  it('accepts a real application, trimmed', () => {
    const result = checkApplication(
      form({ ...valid, name: '  Anna Andersson ' }),
    )

    expect(result.kind).toBe('valid')
    expect(result.kind === 'valid' && result.values.name).toBe('Anna Andersson')
  })

  it('accepts LinkedIn links without https or with a country prefix', () => {
    for (const linkedin of [
      'linkedin.com/in/anna',
      'se.linkedin.com/in/anna',
      'http://www.linkedin.com/in/anna/',
    ]) {
      expect(checkApplication(form({ ...valid, linkedin })).kind).toBe('valid')
    }
  })

  it('drops the spam the admins saw', () => {
    const junk =
      'New message :<LINK::START https://www.frilansaresverige.se/ansokan:https://www.frilansaresverige.se/ansokan<LINK:END>:>'
    const result = checkApplication(
      form({
        ...valid,
        name: junk,
        howlong: junk,
        companyName: junk,
        linkedin: junk,
        motivation: junk,
      }),
    )

    expect(result.kind).toBe('spam')
  })

  it('drops applications with the hidden field filled in', () => {
    expect(checkApplication(form({ ...valid, [HONEYPOT_FIELD]: 'x' }))).toEqual(
      { kind: 'spam', reason: 'hidden field filled in' },
    )
  })

  it('drops the same text in several fields, and links as names', () => {
    expect(
      checkApplication(
        form({
          ...valid,
          howlong: 'Hello',
          companyName: 'hello',
          motivation: 'Hello',
        }),
      ).kind,
    ).toBe('spam')
    expect(
      checkApplication(form({ ...valid, name: 'Visit https://spam.example' }))
        .kind,
    ).toBe('spam')
  })

  it('tells people what to fix, keeping what they wrote', () => {
    const cases: [Record<string, string>, string][] = [
      [{ email: 'anna@' }, 'e-postadressen'],
      [{ linkedin: 'Anna Andersson' }, 'LinkedIn'],
      [{ companyName: 'Anna AB, www.anna.se' }, 'utan länkar'],
      [{ 'freelancer-confirmation': '' }, 'frilansare'],
      [{ motivation: '' }, 'alla fält'],
      [{ name: 'A'.repeat(101) }, 'för långt'],
    ]

    for (const [change, message] of cases) {
      const result = checkApplication(form({ ...valid, ...change }))
      expect(result.kind).toBe('invalid')
      if (result.kind === 'invalid') {
        expect(result.error).toContain(message)
        expect(result.values.email).toBe(change.email ?? valid.email)
      }
    }
  })
})
