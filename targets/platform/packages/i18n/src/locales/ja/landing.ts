export const landing = {
  meta: {
    title: '{{app}}｜ここに、アプリの一言の説明を書きます',
    description:
      'ここに、アプリが何をするものかを、1〜2 文で書きます。検索の結果と、共有したときの説明に出ます。',
  },
  start: '無料で始める',
  header: {
    login: 'ログイン',
  },
  hero: {
    title: 'ここに、アプリの|いちばんの約束を|書きます',
    lead: 'ここに、このアプリで何ができて、誰の役に立つのかを、2〜3 文で書きます。作る人が、自分の言葉に書き換えてください。',
    note: 'アカウントは、共通のログイン「{{platform}}」で作ります',
  },
  pricing: {
    title: '料金',
    free: { name: '無料', price: '0 円' },
    light: { name: 'ライト' },
    standard: { name: 'スタンダード' },
    size: 'メモは {{max}} 件まで',
    amount: '月 {{price}} 円',
    tax: { included: '税込', excluded: '税別' },
    closed: '有料のプランは、準備中です',
    unknown: '料金は、下のリンクで見られます',
    see: '料金を見る',
  },
  footer: {
    legal: {
      nav: '規約',
      terms: '利用規約',
      privacy: 'プライバシーポリシー',
      tokushoho: '運営者（特定商取引法に基づく表記）',
    },
  },
} as const
