import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSignOut } from '@app/rpc'
import { authClient, type SessionUser } from '../lib/auth-client'
import { colors } from '../lib/theme'
import { Button } from './button'
import { ErrorText } from './error-text'

export function AppHeader({ user }: { user: SessionUser }) {
  const { t } = useTranslation()
  const out = useSignOut(authClient)
  return (
    <View style={styles.header} testID="header">
      <View style={styles.row}>
        <Text style={styles.user} numberOfLines={1} testID="header-user">
          {user.name}
        </Text>
        <Button
          label={t('auth.signOut')}
          outline
          disabled={out.pending}
          onPress={() => out.signOut()}
          testID="header-sign-out"
        />
      </View>
      {out.error && <ErrorText testID="header-error">{out.error}</ErrorText>}
    </View>
  )
}

const styles = StyleSheet.create({
  header: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  user: { flexShrink: 1, color: colors.muted, fontSize: 14 },
})
