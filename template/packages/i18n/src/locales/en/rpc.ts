export const rpc = {
  tooMany: 'Too many attempts. Please wait a moment and try again',
  network: "Couldn't connect. Check your connection and try again in a moment",
  server: 'Something went wrong. Please wait a moment and try again',
  failed: '{{action}} failed. Please wait a moment and try again',
  noteNotFound: 'Note not found',
  actions: {
    fetchHello: 'Fetching the greeting',
    fetchSignInOptions: 'Checking the sign-in options',
    fetchNotes: 'Fetching the notes',
    addNote: 'Adding the note',
    deleteNote: 'Deleting the note',
  },
} as const
