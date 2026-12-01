'use client'

import classNames from 'classnames'
import { useActionState, useState } from 'react'

import { HONEYPOT_FIELD, NO_LINKEDIN_FIELD } from '@/lib/membershipApplication'

import { requestSlackInvitation } from './actions'
import styles from './RequestSlackInvitationForm.module.css'

const RequestSlackInvitationForm = () => {
  const [state, formAction, isPending] = useActionState(
    requestSlackInvitation,
    { status: 'IDLE' },
  )
  // After an error, the form shows what was written; React resets the fields
  // to these defaults.
  const values = state.values ?? {}
  // Greys out the link field. After an error, React resets the form to the
  // defaults below, so both follow the answer from the server.
  const [noLinkedin, setNoLinkedin] = useState(false)
  const [answeredState, setAnsweredState] = useState(state)
  if (state !== answeredState) {
    setAnsweredState(state)
    setNoLinkedin(state.noLinkedin ?? false)
  }

  if (state.status === 'SUCCESS') {
    return (
      <div className={styles['success-box']} role="status">
        Grattis! Din ansökan är inskickad.
      </div>
    )
  }

  return (
    <div className={styles['form-wrapper']}>
      <h1 className={styles['form-title']}>
        Ansök om medlemskap i Slack-gruppen för frilansare
      </h1>

      <p className={styles['form-description']}>
        Vi godkänner bara ansökningar för dig som redan är frilansare.
      </p>

      {state.status === 'ERROR' && (
        <div className={styles['error-box']} role="alert">
          {state.error ?? 'Något gick fel. Försök igen.'}
        </div>
      )}

      <form className={styles.form} action={formAction}>
        <div className={styles.item}>
          <div>
            <label className={styles.label} htmlFor="name">
              Namn
            </label>
          </div>
          <input
            id="name"
            name="name"
            defaultValue={values.name}
            type="text"
            autoComplete="name"
            required
          />
        </div>

        <div className={styles.item}>
          <div>
            <label className={styles.label} htmlFor="email">
              E-mail
            </label>
          </div>
          <input
            id="email"
            name="email"
            defaultValue={values.email}
            type="email"
            autoComplete="email"
            required
          />
        </div>

        <div className={styles.item}>
          <div>
            <label className={styles.label} htmlFor="howlong">
              Hur länge har du varit frilansare?
            </label>
          </div>
          <input
            id="howlong"
            name="howlong"
            defaultValue={values.howlong}
            type="text"
            required
          />
        </div>

        <div className={styles.item}>
          <div>
            <label className={styles.label} htmlFor="companyName">
              Vad heter ditt företag? Eller har du enskild firma?
            </label>
          </div>
          <input
            id="companyName"
            name="companyName"
            defaultValue={values.companyName}
            type="text"
            required
          />
        </div>

        <div className={styles.item}>
          <div>
            <label className={styles.label} htmlFor="linkedin">
              Länk till din Linkedin-profil
            </label>
          </div>
          <input
            id="linkedin"
            name="linkedin"
            defaultValue={values.linkedin}
            type="text"
            inputMode="url"
            placeholder="https://www.linkedin.com/in/ditt-namn"
            // A disabled field isn't sent, nor required.
            disabled={noLinkedin}
            required={!noLinkedin}
          />
          <div className={classNames(styles.checkboxContainer, styles.subItem)}>
            <input
              id={NO_LINKEDIN_FIELD}
              name={NO_LINKEDIN_FIELD}
              type="checkbox"
              className={classNames(styles.flex, styles.checkbox)}
              defaultChecked={state.noLinkedin ?? false}
              onChange={(event) => setNoLinkedin(event.target.checked)}
            />
            <label
              className={classNames(styles.label, styles.flex)}
              htmlFor={NO_LINKEDIN_FIELD}
            >
              Jag har ingen Linkedin-profil
            </label>
          </div>
        </div>

        <div className={classNames(styles.item, styles.checkboxContainer)}>
          <input
            id="freelancer-confirmation"
            name="freelancer-confirmation"
            type="checkbox"
            className={classNames(styles.flex, styles.checkbox)}
            required
          />
          <label
            className={classNames(styles.label, styles.flex)}
            htmlFor="freelancer-confirmation"
          >
            Jag är igång som frilansare, d v s har ett bolag att fakturera genom
            och tecknat avtal med åtminstone min första kund.
          </label>
        </div>

        <div className={styles.item}>
          <div>
            <label className={styles.label} htmlFor="motivation">
              Motivering (berätta kort om vad du gör och varför du vill vara med
              i vårt community). Observera att vi endast godkänner medlemmar som
              ÄR frilansare.
            </label>
          </div>
          <textarea
            id="motivation"
            name="motivation"
            defaultValue={values.motivation}
            required
          ></textarea>
        </div>

        {/* Hidden from people, but bots that fill in every field fill in
            this one too, and their application is dropped. */}
        <div className={styles.honeypot} aria-hidden="true">
          <label htmlFor={HONEYPOT_FIELD}>Lämna det här fältet tomt</label>
          <input
            id={HONEYPOT_FIELD}
            name={HONEYPOT_FIELD}
            type="text"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        <button type="submit" className="primary-button" disabled={isPending}>
          {isPending ? 'Skickar …' : 'Skicka in ansökan'}
        </button>
      </form>
    </div>
  )
}

export default RequestSlackInvitationForm
