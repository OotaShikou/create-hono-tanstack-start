export const rpc = {
  tooMany: 'Too many requests. Please wait a moment and try again',
  network: "Can't reach the server. Check your connection and try again in a moment",
  server:
    'The server returned an error (HTTP {{status}}). Wait a moment and try again. If it keeps happening, check the server logs',
  failed: '{{action}} failed (HTTP {{status}})',
  noteNotFound: 'Note not found',
  actions: {
    fetchHello: 'Fetching the greeting',
    fetchSignInOptions: 'Checking the sign-in options',
    fetchNotes: 'Fetching the notes',
    addNote: 'Adding the note',
    deleteNote: 'Deleting the note',
  },
} as const
