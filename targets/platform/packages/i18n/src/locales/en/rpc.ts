export const rpc = {
  tooMany: 'Too many requests. Please wait a moment and try again',
  network: "Can't reach the server. Check your connection and try again in a moment",
  platformUnavailable: "Couldn't confirm your sign-in. Please wait a moment and try again",
  failed: '{{action}} failed (HTTP {{status}})',
  noteNotFound: 'Note not found',
  actions: {
    fetchHello: 'Fetching the greeting',
    fetchMe: 'Checking your sign-in status',
    fetchPlans: 'Fetching the prices',
    fetchNotes: 'Fetching the notes',
    addNote: 'Adding the note',
    deleteNote: 'Deleting the note',
  },
} as const
