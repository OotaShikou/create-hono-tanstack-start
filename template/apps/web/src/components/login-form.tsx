import { useEffect, type ChangeEvent } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  PASSWORD_MAX,
  PASSWORD_MIN,
  SOCIAL_PROVIDERS,
  signInWithEmail,
  signUpWithEmail,
  useSignInForm,
  useSignInOptions,
} from '@app/rpc'
import { APP_TITLE } from '@/lib/app-title'
import { authClient, signInWithProvider } from '@/lib/auth-client'
import { useFormError } from '@/lib/form-error'
import { useOnce } from '@/lib/once'
import { TEXT_LINK } from '@/lib/text-link'
import { Loading } from '@/components/center-screen'
import { ErrorText } from '@/components/error-text'
import { FormField } from '@/components/form-field'
import { LoadError } from '@/components/load-error'
import { PasswordInput } from '@/components/password-input'
import { SubmitButton } from '@/components/submit-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Form = ReturnType<typeof useSignInForm>

export function LoginForm({ callbackError, signup }: { callbackError?: string; signup: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: session } = authClient.useSession()
  const { options, error: optionsError, refetch } = useSignInOptions()
  const form = useSignInForm(authClient)

  useEffect(() => {
    if (session) navigate({ to: '/', replace: true })
  }, [session, navigate])

  return (
    <div className="flex w-full max-w-xs flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{APP_TITLE}</h1>
        <p className="text-sm text-muted-foreground">
          {t(signup ? 'auth.login.signUpLead' : 'auth.login.lead')}
        </p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <EmailForm form={form} signup={signup} callbackError={callbackError} />
        {optionsError && (
          <LoadError error={optionsError} onRetry={refetch} testId="login-options-error" />
        )}
        {!options && !optionsError && <Loading label={t('common.loading')} />}
        {options && <SocialButtons options={options} form={form} />}
      </div>
    </div>
  )
}

function useLoginActions(form: Form, signup: boolean) {
  const { t } = useTranslation()
  const once = useOnce()
  const errors = useFormError(
    { error: form.failure, reset: form.reset },
    (field) => `login-${field}`,
  )
  const start = () => {
    const missing = (['email', 'password'] as const)
      .filter((field) => form[field] === '')
      .map((field) => ({ field, message: t(`auth.login.${field}Required`) }))
    if (missing.length > 0) {
      errors.failAll(missing)
      return
    }
    const signInOrUp = signup ? signUpWithEmail : signInWithEmail
    once((done) =>
      form.run(() => signInOrUp(authClient, form.email, form.password), { onSettled: done }),
    )
  }
  return { errors, start }
}

function LoginFields({
  form,
  signup,
  errors,
}: {
  form: Form
  signup: boolean
  errors: ReturnType<typeof useFormError>
}) {
  const { t } = useTranslation()
  const edit = (set: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => {
    errors.clear()
    set(event.target.value)
  }
  return (
    <>
      <FormField id="login-email" label={t('auth.login.email')} error={errors.errorOf('email')}>
        {(props) => (
          <Input
            {...props}
            type="email"
            autoComplete="email"
            autoFocus
            value={form.email}
            onChange={edit(form.setEmail)}
            placeholder="you@example.com"
          />
        )}
      </FormField>
      <FormField
        id="login-password"
        label={t('auth.login.password')}
        hint={
          signup
            ? t('auth.login.passwordHint', { min: PASSWORD_MIN, max: PASSWORD_MAX })
            : undefined
        }
        error={errors.errorOf('password')}
      >
        {(props) => (
          <PasswordInput
            {...props}
            autoComplete={signup ? 'new-password' : 'current-password'}
            maxLength={PASSWORD_MAX}
            value={form.password}
            onChange={edit(form.setPassword)}
          />
        )}
      </FormField>
    </>
  )
}

function ModeSwitch({ signup, onSwitch }: { signup: boolean; onSwitch: () => void }) {
  const { t } = useTranslation()
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-muted-foreground">
      {t(signup ? 'auth.login.toSignInLead' : 'auth.login.toSignUpLead')}
      <Link
        to="/login"
        search={{ mode: signup ? undefined : 'signup' }}
        onClick={onSwitch}
        className={TEXT_LINK}
        data-testid="login-switch"
      >
        {t(signup ? 'auth.login.submit' : 'auth.login.signUp')}
      </Link>
    </p>
  )
}

function EmailForm({
  form,
  signup,
  callbackError,
}: {
  form: Form
  signup: boolean
  callbackError?: string
}) {
  const { t } = useTranslation()
  const { errors, start } = useLoginActions(form, signup)
  const formError = errors.formError ?? (callbackError ? t('auth.signInFailed') : null)

  return (
    <form
      className="flex w-full flex-col gap-3 text-left"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        start()
      }}
    >
      <LoginFields form={form} signup={signup} errors={errors} />
      {formError && (
        <ErrorText id="login-error" className="text-balance" testId="login-error">
          {formError}
        </ErrorText>
      )}
      <SubmitButton
        size="lg"
        pending={form.pending}
        pendingLabel={t(signup ? 'auth.login.signingUp' : 'auth.login.submitting')}
        data-testid={signup ? 'login-sign-up' : 'login-submit'}
      >
        {t(signup ? 'auth.login.signUp' : 'auth.login.submit')}
      </SubmitButton>
      <ModeSwitch signup={signup} onSwitch={errors.clear} />
    </form>
  )
}

function SocialButtons({
  options,
  form,
}: {
  options: NonNullable<ReturnType<typeof useSignInOptions>['options']>
  form: Form
}) {
  const { t } = useTranslation()
  const once = useOnce()
  return SOCIAL_PROVIDERS.filter((provider) => options[provider]).map((provider) => (
    <Button
      key={provider}
      variant="outline"
      size="lg"
      className="w-full"
      disabled={form.pending}
      onClick={() =>
        once((done) => form.run(() => signInWithProvider(provider, '/'), { onSettled: done }))
      }
      data-testid={`login-${provider}`}
    >
      {t(`auth.login.${provider}`)}
    </Button>
  ))
}
