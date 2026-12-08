import { StyleSheet, TextInput, type TextInputProps } from 'react-native'
import { colors } from '../lib/theme'

export function Input({ style, ...props }: TextInputProps) {
  return <TextInput style={[styles.input, style]} {...props} />
}

const styles = StyleSheet.create({
  input: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    color: colors.foreground,
    fontSize: 15,
  },
})
