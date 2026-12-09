import { Pressable, StyleSheet, Text } from 'react-native'
import { colors } from '../lib/theme'

export function Button({
  label,
  onPress,
  disabled,
  outline,
  testID,
}: {
  label: string
  onPress: () => void
  disabled?: boolean
  outline?: boolean
  testID?: string
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, outline && styles.outline, disabled && styles.disabled]}
      testID={testID}
    >
      <Text style={[styles.label, outline && styles.outlineLabel]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.foreground,
    backgroundColor: colors.foreground,
  },
  outline: { borderColor: colors.border, backgroundColor: colors.background },
  disabled: { opacity: 0.5 },
  label: { color: colors.background, fontSize: 15, fontWeight: '500' },
  outlineLabel: { color: colors.foreground },
})
