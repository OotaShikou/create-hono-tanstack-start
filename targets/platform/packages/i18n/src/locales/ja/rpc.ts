export const rpc = {
  tooMany: '呼び出しが多すぎます。少し待ってからやり直してください',
  network: 'サーバにつながりません。通信の状態を確かめて、少し待ってからやり直してください',
  platformUnavailable: 'ログインを確かめられませんでした。少し待ってから、もう一度お試しください',
  failed: '{{action}}に失敗しました (HTTP {{status}})',
  noteNotFound: 'メモが見つかりません',
  actions: {
    fetchHello: 'あいさつの取得',
    fetchMe: 'ログインの状態の確認',
    fetchPlans: '料金の取得',
    fetchNotes: 'メモ一覧の取得',
    addNote: 'メモの追加',
    deleteNote: 'メモの削除',
  },
} as const
