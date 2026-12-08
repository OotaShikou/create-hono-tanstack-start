export const landing = {
  meta: {
    title: '{{app}} | Write a one-line description of the app here',
    description:
      'Write what the app does in one or two sentences here. It appears in search results and when the page is shared.',
  },
  start: 'Start for free',
  header: {
    login: 'Sign in',
  },
  hero: {
    title: 'Write the main promise of your app here',
    lead: 'Write what the app can do and who it helps, in two or three sentences. Replace this text with your own words.',
    note: 'You create your account with the shared sign-in, {{platform}}',
  },
  pricing: {
    title: 'Pricing',
    free: { name: 'Free', price: '¥0' },
    light: { name: 'Light' },
    standard: { name: 'Standard' },
    size: 'Up to {{max}} notes',
    amount: '¥{{price}} / month',
    tax: { included: 'tax included', excluded: 'excluding tax' },
    closed: 'Paid plans are coming soon',
    unknown: 'See the prices at the link below',
    see: 'See pricing',
  },
  footer: {
    legal: {
      nav: 'Legal',
      terms: 'Terms of Service',
      privacy: 'Privacy Policy',
      tokushoho: 'Operator (notice under the Specified Commercial Transactions Act)',
    },
  },
} as const
