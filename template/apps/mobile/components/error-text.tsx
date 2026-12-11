import type { ReactNode } from 'react'
import { StyleSheet, Text } from 'react-native'
import { colors } from '../lib/theme'

export function ErrorText({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <Text accessibilityRole="alert" style={styles.error} testID={testID}>
      {children}
    </Text>
  )
}

const styles = StyleSheet.create({
  error: { color: colors.destructive, fontSize: 14, textAlign: 'center' },
})
