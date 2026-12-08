import { useDeleteNote } from './deleteNote'
import { useNotes } from './useNotes'

export function useNoteList(addError?: string) {
  const { notes, error, isLoading, isEmpty } = useNotes()
  const deleteNote = useDeleteNote()
  return {
    notes,
    isLoading,
    isEmpty,
    failure: addError ?? deleteNote.error?.message ?? error,
    remove: deleteNote.mutate,
    removing: deleteNote.isPending,
  }
}
