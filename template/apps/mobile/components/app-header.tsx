import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { signOut } from '@app/rpc'
import { authClient, type SessionUser } from '../lib/auth-client'
import { colors } from '../lib/theme'
import { Button } from './button'
import { ErrorText } from './error-text'

export function AppHeader({ user }: { user: SessionUser }) {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  return (
    <View style={styles.header} testID="header">
      <View style={styles.row}>
        <Text style={styles.user} numberOfLines={1} testID="header-user">
          {user.name}
        </Text>
        <Button
          label={t('auth.signOut')}
          outline
          onPress={async () => setError(await signOut(authClient))}
          testID="header-sign-out"
        />
      </View>
      {error && <ErrorText testID="header-error">{error}</ErrorText>}
    </View>
  )
}

const styles = StyleSheet.create({
  header: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  user: { flexShrink: 1, color: colors.muted, fontSize: 14 },
})
