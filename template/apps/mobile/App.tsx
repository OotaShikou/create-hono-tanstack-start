import './lib/i18n'
import { useLayoutEffect } from 'react'
import { Alert, ScrollView, StyleSheet } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { useTranslation } from 'react-i18next'
import {
  RpcProvider,
  clearRpcCache,
  configureRpc,
  sessionFailure,
  setWriteErrorHandler,
} from '@app/rpc'
import { AppHeader } from './components/app-header'
import { CenterScreen, LoadingScreen } from './components/center-screen'
import { LoadError } from './components/load-error'
import { LoginForm } from './components/login-form'
import { Notes } from './components/notes'
import { API_URL } from './lib/api-url'
import { authClient, type SessionUser } from './lib/auth-client'
import { colors } from './lib/theme'

configureRpc(API_URL, {
  init: { credentials: 'omit' },
  headers: async () => ({ cookie: await authClient.getCookie() }),
})

setWriteErrorHandler((error) => Alert.alert(error.message))

function Home({ user }: { user: SessionUser }) {
  return (
    <ScrollView
      style={styles.home}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      testID="app-shell"
    >
      <AppHeader user={user} />
      <Notes />
    </ScrollView>
  )
}

function Screens() {
  const { t } = useTranslation()
  const { data: session, error, isPending, refetch } = authClient.useSession()
  const loggedOut = !isPending && !session && (error === null || error.status === 401)

  useLayoutEffect(() => {
    if (loggedOut) clearRpcCache()
  }, [loggedOut])

  if (isPending) return <LoadingScreen label={t('auth.checkingSession')} />
  if (session) return <Home user={session.user} />
  if (loggedOut) return <LoginForm />
  return (
    <CenterScreen testID="session-error-page">
      <LoadError error={sessionFailure(error)} onRetry={refetch} testID="session-error" />
    </CenterScreen>
  )
}

export default function App() {
  return (
    <RpcProvider>
      <Screens />
      <StatusBar style="dark" />
    </RpcProvider>
  )
}

const styles = StyleSheet.create({
  home: { flex: 1, backgroundColor: colors.background },
  content: { gap: 24, padding: 24, paddingTop: 64 },
})
