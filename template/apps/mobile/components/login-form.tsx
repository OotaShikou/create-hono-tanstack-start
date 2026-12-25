import { StyleSheet, Text, View, type TextInputProps } from 'react-native'
import Constants from 'expo-constants'
import { useTranslation } from 'react-i18next'
import {
  PASSWORD_MAX,
  SOCIAL_PROVIDERS,
  signInWithEmail,
  signUpWithEmail,
  useSignInForm,
  useSignInOptions,
} from '@app/rpc'
import { authClient, signInWithProvider } from '../lib/auth-client'
import { colors } from '../lib/theme'
import { Button } from './button'
import { CenterScreen, Loading } from './center-screen'
import { ErrorText } from './error-text'
import { Input } from './input'
import { LoadError } from './load-error'

export function LoginForm() {
  const { t } = useTranslation()
  const { options, error, refetch } = useSignInOptions()
  const form = useSignInForm()

  return (
    <CenterScreen testID="login">
      <Text style={styles.title}>{Constants.expoConfig?.name}</Text>
      <EmailForm form={form} />
      {error && <LoadError error={error} onRetry={refetch} testID="login-options-error" />}
      {!options && !error && <Loading label={t('common.loading')} />}
      {options && <SocialButtons options={options} form={form} />}
      {form.failure && <ErrorText testID="login-error">{form.failure.message}</ErrorText>}
    </CenterScreen>
  )
}

function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Input accessibilityLabel={label} {...props} />
    </View>
  )
}

function EmailForm({ form }: { form: ReturnType<typeof useSignInForm> }) {
  const { t } = useTranslation()
  const canSubmit = !form.pending && form.email !== '' && form.password !== ''
  const submit = (action: typeof signInWithEmail) => () => {
    if (canSubmit) form.run(() => action(authClient, form.email, form.password))
  }
  const signIn = submit(signInWithEmail)
  const signUp = submit(signUpWithEmail)

  return (
    <View style={styles.form}>
      <Field
        label={t('auth.login.email')}
        value={form.email}
        onChangeText={form.setEmail}
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="you@example.com"
        testID="login-email"
      />
      <Field
        label={t('auth.login.password')}
        value={form.password}
        onChangeText={form.setPassword}
        onSubmitEditing={signIn}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        maxLength={PASSWORD_MAX}
        returnKeyType="go"
        testID="login-password"
      />
      <Button
        label={t('auth.login.submit')}
        disabled={!canSubmit}
        onPress={signIn}
        testID="login-submit"
      />
      <Button
        label={t('auth.login.signUp')}
        outline
        disabled={!canSubmit}
        onPress={signUp}
        testID="login-sign-up"
      />
    </View>
  )
}

function SocialButtons({
  options,
  form,
}: {
  options: NonNullable<ReturnType<typeof useSignInOptions>['options']>
  form: ReturnType<typeof useSignInForm>
}) {
  const { t } = useTranslation()
  return (
    <View style={styles.form}>
      {SOCIAL_PROVIDERS.filter((provider) => options[provider]).map((provider) => (
        <Button
          key={provider}
          label={t(`auth.login.${provider}`)}
          outline
          disabled={form.pending}
          onPress={() => form.run(() => signInWithProvider(provider))}
          testID={`login-${provider}`}
        />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  title: { color: colors.foreground, fontSize: 24, fontWeight: '600' },
  form: { alignSelf: 'stretch', gap: 12, marginTop: 12 },
  field: { gap: 6 },
  label: { color: colors.foreground, fontSize: 14, fontWeight: '500' },
})
