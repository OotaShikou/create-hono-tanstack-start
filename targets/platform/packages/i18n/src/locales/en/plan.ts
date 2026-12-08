const standardLimit = 'The Standard plan allows up to {{max}} notes. To add another, delete a note'

export const plan = {
  noteLimit: {
    closed: {
      free: 'The Free plan allows up to {{max}} notes. To add another, delete a note. Paid plans are coming soon',
      light: 'The Light plan allows up to {{max}} notes. To add another, delete a note',
      standard: standardLimit,
    },
    open: {
      free: 'The Free plan allows up to {{max}} notes. To add another, delete a note or change your plan on the account page',
      light:
        'The Light plan allows up to {{max}} notes. To add another, delete a note or change your plan on the account page',
      standard: standardLimit,
    },
  },
} as const
