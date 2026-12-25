import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { NOTE_BODY_MAX, useAddNote, useDeleteNote, useNotes } from '@app/rpc'
import { colors } from '../lib/theme'
import { Button } from './button'
import { Loading } from './center-screen'
import { ErrorText } from './error-text'
import { Input } from './input'

export function Notes() {
  const { t } = useTranslation()
  const addNote = useAddNote()

  return (
    <View style={styles.section} testID="notes">
      <Text style={styles.title}>{t('notes.title')}</Text>
      <NoteForm addNote={addNote} />
      <NoteList addError={addNote.error?.message} />
    </View>
  )
}

function NoteForm({ addNote }: { addNote: ReturnType<typeof useAddNote> }) {
  const { t } = useTranslation()
  const [body, setBody] = useState('')

  const canAdd = !addNote.isPending && body.trim() !== ''

  const submit = () => {
    if (canAdd) addNote.mutate({ body }, { onSuccess: () => setBody('') })
  }

  return (
    <View style={styles.form}>
      <Input
        style={styles.grow}
        value={body}
        onChangeText={setBody}
        onSubmitEditing={submit}
        maxLength={NOTE_BODY_MAX}
        placeholder={t('notes.label')}
        accessibilityLabel={t('notes.label')}
        returnKeyType="done"
        testID="notes-input"
      />
      <Button label={t('notes.add')} onPress={submit} disabled={!canAdd} testID="notes-add" />
    </View>
  )
}

function NoteList({ addError }: { addError?: string }) {
  const { t } = useTranslation()
  const { notes, error, isLoading, isEmpty } = useNotes()
  const remove = useDeleteNote()
  const failure = addError ?? remove.error?.message ?? error

  return (
    <>
      {failure && <ErrorText testID="notes-error">{failure}</ErrorText>}
      {isLoading && <Loading label={t('common.loading')} />}
      {isEmpty && (
        <Text style={styles.empty} testID="notes-empty">
          {t('notes.empty')}
        </Text>
      )}
      {notes.length > 0 && (
        <View testID="notes-list">
          {notes.map((note) => (
            <View key={note.id} style={styles.row} testID="notes-row">
              <Text style={styles.body}>{note.body}</Text>
              <Button
                label={t('notes.delete')}
                outline
                disabled={remove.isPending}
                onPress={() => remove.mutate(note.id)}
                testID="notes-delete"
              />
            </View>
          ))}
        </View>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  section: { gap: 16 },
  title: { color: colors.foreground, fontSize: 18, fontWeight: '600' },
  form: { flexDirection: 'row', gap: 8 },
  grow: { flex: 1 },
  empty: { color: colors.muted, fontSize: 14 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  body: { flex: 1, color: colors.foreground, fontSize: 15 },
})
