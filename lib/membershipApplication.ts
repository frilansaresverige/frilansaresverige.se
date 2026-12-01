// Checks membership applications from /ansokan. Applications that are clearly
// from bots are reported as spam, so the form can thank them and drop them;
// mistakes a person could make get a message saying what to fix.

export const HONEYPOT_FIELD = 'contact_me_by_fax_only'
// Ticked by applicants without a Linkedin profile; the link is otherwise
// required.
export const NO_LINKEDIN_FIELD = 'no-linkedin'

export const fields = [
  'name',
  'email',
  'howlong',
  'companyName',
  'linkedin',
  'motivation',
] as const

export type Field = (typeof fields)[number]
export type ApplicationValues = Record<Field, string>

const maxLengths: Record<Field, number> = {
  name: 100,
  email: 254,
  howlong: 200,
  companyName: 200,
  linkedin: 300,
  motivation: 5000,
}

export type ApplicationCheck =
  | { kind: 'valid'; values: ApplicationValues; noLinkedin: boolean }
  | {
      kind: 'invalid'
      values: ApplicationValues
      noLinkedin: boolean
      error: string
    }
  | { kind: 'spam'; reason: string }

const URL_PATTERN = /https?:\/\/|www\./i
// Placeholders that spam tools leave unfilled, and forum-style links.
const SPAM_MARKUP = /<LINK::|LINK:END>|\[url[=\]]|<a\s+href/i
const EMAIL_PATTERN = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i
const LINKEDIN_PATTERN = /^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/\S+$/i

const text = (formData: FormData, field: string) => {
  const value = formData.get(field)
  return typeof value === 'string' ? value.trim() : ''
}

export const checkApplication = (formData: FormData): ApplicationCheck => {
  const noLinkedin = formData.get(NO_LINKEDIN_FIELD) === 'on'
  const values = Object.fromEntries(
    fields.map((field) => [field, text(formData, field)]),
  ) as ApplicationValues
  // Whatever is in the field doesn't count when they say they have no profile.
  if (noLinkedin) {
    values.linkedin = ''
  }

  // 1. Clear signs of a bot: thanked and dropped.
  if (text(formData, HONEYPOT_FIELD)) {
    return { kind: 'spam', reason: 'hidden field filled in' }
  }
  if (fields.some((field) => SPAM_MARKUP.test(values[field]))) {
    return { kind: 'spam', reason: 'link markup' }
  }
  const filled = fields
    .map((field) => values[field].toLowerCase())
    .filter(Boolean)
  const mostRepeated = Math.max(
    0,
    ...filled.map((value) => filled.filter((other) => other === value).length),
  )
  if (mostRepeated >= 3) {
    return { kind: 'spam', reason: 'the same text in several fields' }
  }
  if (URL_PATTERN.test(values.name)) {
    return { kind: 'spam', reason: 'a link as the name' }
  }

  // 2. Mistakes a person could make.
  const invalid = (error: string) => ({
    kind: 'invalid' as const,
    values,
    noLinkedin,
    error,
  })

  for (const field of fields) {
    if (field === 'linkedin' && !values.linkedin) {
      if (!noLinkedin) {
        return invalid(
          'Ange länken till din Linkedin-profil, eller kryssa i att du inte har någon.',
        )
      }
      continue
    }
    if (!values[field]) {
      return invalid('Fyll i alla fält.')
    }
    if (values[field].length > maxLengths[field]) {
      return invalid('Något av fälten är för långt.')
    }
  }
  if (!EMAIL_PATTERN.test(values.email)) {
    return invalid('Kontrollera e-postadressen.')
  }
  if (
    URL_PATTERN.test(values.howlong) ||
    URL_PATTERN.test(values.companyName)
  ) {
    return invalid(
      'Skriv företagsnamnet och hur länge du har frilansat utan länkar.',
    )
  }
  if (!noLinkedin && !LINKEDIN_PATTERN.test(values.linkedin)) {
    return invalid(
      'Ange länken till din Linkedin-profil, t.ex. https://www.linkedin.com/in/ditt-namn.',
    )
  }
  if (formData.get('freelancer-confirmation') !== 'on') {
    return invalid('Bekräfta att du är igång som frilansare.')
  }

  return { kind: 'valid', values, noLinkedin }
}
