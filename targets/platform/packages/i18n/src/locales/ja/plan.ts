const standardLimit =
  'スタンダードプランで書けるメモは {{max}} 件までです。足すには、いらないメモを消してください'

export const plan = {
  noteLimit: {
    closed: {
      free: '無料プランで書けるメモは {{max}} 件までです。足すには、いらないメモを消してください。有料のプランは、準備中です',
      light:
        'ライトプランで書けるメモは {{max}} 件までです。足すには、いらないメモを消してください',
      standard: standardLimit,
    },
    open: {
      free: '無料プランで書けるメモは {{max}} 件までです。足すには、いらないメモを消すか、アカウントのページでプランを変えてください',
      light:
        'ライトプランで書けるメモは {{max}} 件までです。足すには、いらないメモを消すか、アカウントのページでプランを変えてください',
      standard: standardLimit,
    },
  },
} as const
