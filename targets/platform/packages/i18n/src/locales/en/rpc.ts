export const rpc = {
  tooMany: 'Too many attempts. Please wait a moment and try again',
  network: "Couldn't connect. Check your connection and try again in a moment",
  platformUnavailable: "Couldn't confirm your sign-in. Please wait a moment and try again",
  failed: '{{action}} failed. Please wait a moment and try again',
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
