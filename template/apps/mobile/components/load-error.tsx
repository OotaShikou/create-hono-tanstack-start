import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Button } from './button'
import { ErrorText } from './error-text'

export function LoadError({
  error,
  onRetry,
  testID,
}: {
  error: string
  onRetry: () => unknown
  testID: string
}) {
  const { t } = useTranslation()
  return (
    <View style={styles.box} testID={testID}>
      <ErrorText>{error}</ErrorText>
      <Button
        label={t('common.retry')}
        outline
        onPress={() => onRetry()}
        testID={`${testID}-retry`}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: 12 },
})
