export const rpc = {
  tooMany: '呼び出しが多すぎます。少し待ってからやり直してください',
  network: 'サーバにつながりません。通信の状態を確かめて、少し待ってからやり直してください',
  server:
    'サーバがエラーを返しました (HTTP {{status}})。少し待ってからやり直してください。直らないときは、サーバのログを確かめてください',
  failed: '{{action}}に失敗しました (HTTP {{status}})',
  noteNotFound: 'メモが見つかりません',
  actions: {
    fetchHello: 'あいさつの取得',
    fetchSignInOptions: 'ログイン方法の確認',
    fetchNotes: 'メモ一覧の取得',
    addNote: 'メモの追加',
    deleteNote: 'メモの削除',
  },
} as const
