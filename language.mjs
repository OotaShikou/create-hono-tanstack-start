export const LANGUAGES = ['ja', 'en']

const LOCALE_VARIABLES = ['LC_ALL', 'LC_MESSAGES', 'LANG']

export const languageOfLocale = (env = process.env) => {
  const setting =
    LOCALE_VARIABLES.map((name) => env[name]).find(Boolean) ??
    Intl.DateTimeFormat().resolvedOptions().locale
  return /^ja/i.test(setting) ? 'ja' : 'en'
}

export const languageOfArgv = (argv) => {
  const at = argv.findIndex((arg) => arg === '--lang' || arg.startsWith('--lang='))
  if (at === -1) return undefined
  const value = argv[at] === '--lang' ? argv[at + 1] : argv[at].slice('--lang='.length)
  return LANGUAGES.includes(value) ? value : undefined
}

export const LANGUAGE_QUESTION = {
  message: '言語 / Language',
  options: [
    { value: 'ja', label: '日本語' },
    { value: 'en', label: 'English' },
  ],
}

export const JOINERS = {
  ja: { or: ' か ', any: '・', choices: ' ／ ' },
  en: { or: ' or ', any: ', ', choices: ' / ' },
}

export const format = (template, params = {}) =>
  template.replace(/\{(\w+)\}/g, (_, key) => {
    if (!(key in params)) throw new Error(`message parameter missing: ${key}`)
    return String(params[key])
  })

export const sortedTable = (translations) =>
  Object.entries(translations).sort(([a], [b]) => b.length - a.length)

export const translated = (text, table) =>
  table.reduce((result, [ja, en]) => result.replaceAll(ja, () => en), text)

export const MESSAGES = {
  ja: {
    nodeTooOld:
      'Node.js {major} 以上が要ります（いまは {current}）。Node.js を上げてから、もう一度流してください。',
    badLang: '--lang には ja か en を指定してください（{value}）',
    yes: 'はい',
    no: 'いいえ',
    cancelled: 'やめました',
    askStart: 'このまま手元で起動しますか？',
    askDir: '作るフォルダの名前（「.」なら今のフォルダ）',
    askDeploy: 'どこにデプロイしますか？',
    askDb: 'DB はどうしますか？',
    askDockerDb: '手元の PostgreSQL はどう動かしますか？',
    askExpo: 'Expo（スマホアプリ）も入れますか？',
    deployCloudflareHint: 'サーバと画面を Workers に出します',
    deployAwsHint: 'CloudFront + API Gateway + Lambda + RDS。手元では Docker が要ります',
    deployNodeLabel: 'Node.js のサーバ',
    deployNodeHint: 'Docker。自分のサーバや VPS に',
    awsNeedsPostgres: 'SQLite では選べません。PostgreSQL だけです',
    dbPostgresCloudflareHint: '既定。Hyperdrive を通して、Neon などにつなぎます',
    dbPostgresNodeHint: '既定',
    dbSqliteCloudflareHint: 'D1',
    dbSqliteNodeHint: 'libSQL。ファイルか、Turso など',
    dockerDbPgliteHint: '既定。何も入れずに動きます',
    dockerDbDockerHint: 'Docker が要ります',
    dbIsRds: 'DB は RDS の PostgreSQL です（手元では、Docker の Floci の RDS を使います）',
    dbIsPostgresForDockerDb:
      'DB は PostgreSQL にします（--docker-db は PostgreSQL のときだけ使えます）',
    choiceDeploy: '公開先: {label}',
    choiceDbPostgres: 'DB: PostgreSQL（手元は {local}）',
    choiceDbSqlite: 'DB: SQLite',
    choiceMobile: 'スマホアプリ: {state}',
    choiceMobileYes: 'あり',
    choiceMobileNo: 'なし',
    choicePlatform: 'ログイン: プラットフォーム（{platform}）',
    outro: 'この内容で作ります',
    folderPersonal:
      '{target} は、ふだん使うフォルダ（ホーム・デスクトップ・書類・ダウンロード）かディスクの一番上なので、ここには作りません。新しいフォルダを作ってその中で実行するか、フォルダの名前を指定してください',
    folderIsFile: '{target} は、ファイルです。別の名前か、空のフォルダを指定してください',
    folderHereNotEmpty:
      '今のフォルダは空ではありません（{target}）。空のフォルダで実行するか、フォルダの名前を指定してください',
    folderNotEmpty: '{target} は空ではありません。別の名前か、空のフォルダを指定してください',
    optionRenamed: '{name} は、{renamed} になりました',
    optionUnknown: '知らないオプションです: {name}',
    optionNoValue: '{name} には、値を付けられません',
    optionNeedsValue: '{name} には、値が要ります',
    badDb: '--db には {choices} を指定してください（{value}）',
    badDeploy: '--deploy には {choices} のどれかを指定してください（{value}）',
    postgresOnlyAws: '--deploy aws は PostgreSQL（RDS）で動かします',
    postgresOnlyDockerDb: '--docker-db は手元の PostgreSQL を Docker で動かします',
    postgresOnly: '{reason}。--db sqlite とは一緒に使えません',
    awsDockerDb:
      '--docker-db は手元の PostgreSQL を Docker で動かします。--deploy aws の手元の DB は Floci の RDS（PostgreSQL）なので、一緒には使えません',
    badPlatformName:
      '--platform には、プラットフォームの Worker の名前の頭（小文字の英数字とハイフン。{max} 字まで）を指定してください（{value}）',
    platformOnly:
      '--platform は、Cloudflare + SQLite・スマホアプリなしでだけ使えます（Worker どうしを binding でつなぐため）。{option} とは一緒に使えません',
    tooManyFolders:
      'フォルダは 1 つだけ指定してください（{list}）。名前に空白があるときは引用符で囲みます',
    installing: '依存を入れます（pnpm install）\n',
    installFailed:
      'pnpm install に失敗しました（終了コード {status}）。作ったファイルは {target} に残してあります。原因を直してから、流し直してください: {command}',
    gitExisting:
      'すでに git の管理の中にあるフォルダなので、git init はしていません。コミット前の確認（husky）は、このフォルダが git リポジトリの一番上（.git がある場所）のときだけ入ります。',
    gitMissing:
      'git が見つからなかったので、git init と依存の追加（pnpm install）はしていません。コミット前の確認（husky）は git を使うので、git を入れて git init をしてから、pnpm install してください。',
    gitInitFailed: 'git init に失敗しました: {detail}',
    gitBranchFailed: 'ブランチ名を {branch} にできませんでした: {detail}',
    exitCode: '終了コード {status}',
    pnpmMissing:
      'pnpm が見つからなかったので、依存は入れていません。pnpm を入れて（npm install -g pnpm）から、上の手順を進めてください。',
    created: 'できました: {target}{withoutMobile}',
    withoutMobile: '（スマホアプリなし）',
    renamedApp:
      'アプリの名前は「{name}」にしました（フォルダの名前「{folder}」のままでは、アプリの名前に使えないため）。',
    next: '次に:',
    openCloudflare:
      '画面は http://localhost:{web} 、サーバは http://localhost:{api}/api/health で開きます。',
    openServer:
      '画面も API も http://localhost:{web} で開きます（API の確認は http://localhost:{web}/api/health）。',
    mobileHint: 'スマホアプリ（Expo）は別のターミナルで pnpm dev:mobile を実行します。',
    dbPostgres:
      'DB は PostgreSQL です。手元では、何も入れずに動く PostgreSQL（PGlite）が pnpm dev と一緒に起きます。',
    dbDocker:
      'DB は PostgreSQL です。手元では、Docker の PostgreSQL（compose.dev.yaml）が pnpm dev と一緒に起きます（Docker が要ります）。',
    dbFloci:
      'DB は PostgreSQL です。手元では、Docker の Floci の RDS（PostgreSQL）につなぎます。pnpm dev が Floci を起こします（Docker が要ります。初回は 2〜3 分かかります）。',
    dbSqliteD1: 'DB は SQLite（D1）です。',
    dbSqliteLibsql: 'DB は SQLite（libSQL）です。',
    dbStudio: 'DB の中身は pnpm db:studio で見られます。',
    secretCloudflareLocal: '手元用の秘密を apps/api/.dev.vars に作りました（git には入りません）。',
    secretCloudflareDeploy:
      '公開用の秘密を apps/api/.env.deploy に作りました（git には入りません）。',
    secretPlatform:
      '手元用の秘密のファイル apps/api/.dev.vars と、公開用の apps/api/.env.deploy を作りました（git には入りません）。どちらも PLATFORM_SECRET は空です。プラットフォームの側と同じ値を書きます。',
    secretLocalEnv: '手元用の秘密を .env に作りました（git には入りません）。',
    secretAws: 'AWS 用の秘密を .env.aws と .env.aws.local に作りました（git には入りません）。',
    deployCloudflare:
      'Cloudflare に公開するには pnpm deploy:cf を実行します。手順は README.md の「Cloudflare に公開する」にあります。',
    deployCloudflareDatabaseUrl:
      '先に apps/api/.env.deploy の DATABASE_URL に、公開先の PostgreSQL の接続文字列を書きます。',
    deployAwsLocal:
      'AWS の手元（Floci）で、Lambda に載せた形を試すには、pnpm deploy:aws:local を実行します（pnpm dev で動くのは、画面と API です）。',
    deployAws:
      'AWS に公開するには、.env.aws に TF_STATE_BUCKET と AWS_REGION を書いてから、pnpm deploy:aws を実行します。DB（RDS の PostgreSQL）も一緒にできます。手順は README.md の「AWS に公開する」にあります。',
    deployNode:
      'Node.js のサーバで公開するには、pnpm build:node のあと pnpm start を実行します。手順は README.md の「Node.js のサーバで公開する」にあります。',
    platformNote:
      'ログインは、プラットフォーム（{platform}）が持ちます。手元では、プラットフォームも起こしておきます（画面 http://localhost:{platformWeb}・サーバ http://localhost:{platformApi}）。手順は README.md の「ログインを設定する」にあります。',
    usage: `使い方: npm create hono-tanstack-start@latest [フォルダ] -- [--lang ja|en] [--deploy cloudflare|aws|node] [--db postgres|sqlite] [--docker-db] [--no-expo] [--platform <名前>] [--no-install] [--yes]

  フォルダ      作る場所。「.」なら今のフォルダ（空のとき）に作る
  --lang        言語。ja（日本語）か en（English）。作るアプリの説明書きと、コードの中の文も、この言語になる。決めないと、対話のときは最初に聞き、--yes や端末につながっていないときは、パソコンの言語の設定で決める（ja で始まれば日本語、それ以外は英語）
  --deploy      どこにデプロイするか。cloudflare（既定）・aws（CloudFront + API Gateway + Lambda + RDS。手元の開発は、Docker の Floci の RDS）・node（Node.js のサーバ。Docker）。選んだ 1 つに合うものだけを作る
  --db          DB の種類。postgres（既定）か sqlite（cloudflare では D1、node では libSQL）。aws は postgres（RDS）だけ
  --docker-db   手元の PostgreSQL を Docker で動かす（既定は、何も入れずに動く PGlite）。postgres のときだけ（aws は、手元も Floci の RDS なので付けられません）
  --no-expo     スマホアプリ（Expo）を入れない
  --expo        スマホアプリ（Expo）を入れる（既定）
  --platform    ログインを自分で持たず、共通のログインと課金を持つプラットフォームに聞くアプリを作る。<名前> は、プラットフォームの Worker の名前の頭（<名前>-api・<名前>-web）。cloudflare・sqlite・スマホなしでだけ使える（聞かずに、この組み合わせにする）
  --no-install  作ったあとに pnpm install をしない
  --yes, -y     何も聞かずに既定で作る（作ったあとの起動もしない）
  --help, -h    この説明を出す

何も付けずに端末で流すと、フラグで決まっていないものを、この順に選べます。
  1. 言語（Language）
  2. 作るフォルダの名前
  3. どこにデプロイしますか？ Cloudflare（既定）・AWS・Node.js のサーバ
  4. DB はどうしますか？ PostgreSQL か SQLite（AWS は PostgreSQL だけなので聞きません）
  5. 手元の PostgreSQL はどう動かしますか？ PGlite か Docker（PostgreSQL のとき。AWS は、手元も Floci の RDS なので聞きません）
  6. Expo（スマホアプリ）も入れますか？
--yes か、端末につながっていないときは、聞かずに既定（Cloudflare・PostgreSQL・PGlite・Expo あり）で作ります。

作ると、pnpm install まで流します。対話のときは、そのまま手元で起動する（pnpm dev）かを聞きます。
公開は、cloudflare なら pnpm deploy:cf、aws なら pnpm deploy:aws（手元の Floci で試すのは pnpm deploy:aws:local。Docker が要ります。DB の RDS は公開のときに一緒にできます）、node なら pnpm build:node のあと pnpm start です。`,
    templateConflict: 'テンプレートの誤り: {path} は、すでにあるファイルに重なります',
    templateMissingPort: 'テンプレートの誤り: {limits} に {name} がありません',
  },
  en: {
    nodeTooOld:
      'Node.js {major} or later is required (you are on {current}). Upgrade Node.js and run this again.',
    badLang: '--lang must be ja or en (got {value})',
    yes: 'Yes',
    no: 'No',
    cancelled: 'Cancelled',
    askStart: 'Start the app locally now?',
    askDir: 'Folder name (use "." for the current folder)',
    askDeploy: 'Where do you want to deploy?',
    askDb: 'Which database?',
    askDockerDb: 'How do you want to run PostgreSQL locally?',
    askExpo: 'Include Expo (the mobile app)?',
    deployCloudflareHint: 'Deploys the server and the web app to Workers',
    deployAwsHint: 'CloudFront + API Gateway + Lambda + RDS. Needs Docker locally',
    deployNodeLabel: 'Node.js server',
    deployNodeHint: 'Docker, on your own server or VPS',
    awsNeedsPostgres: 'Not available with SQLite. PostgreSQL only',
    dbPostgresCloudflareHint: 'Default. Connects to Neon or similar through Hyperdrive',
    dbPostgresNodeHint: 'Default',
    dbSqliteCloudflareHint: 'D1',
    dbSqliteNodeHint: 'libSQL. A file, Turso, etc.',
    dockerDbPgliteHint: 'Default. Needs no install',
    dockerDbDockerHint: 'Requires Docker',
    dbIsRds: 'The database is PostgreSQL on RDS (locally, the RDS on Floci in Docker)',
    dbIsPostgresForDockerDb: 'Using PostgreSQL (--docker-db works with PostgreSQL only)',
    choiceDeploy: 'Deploy target: {label}',
    choiceDbPostgres: 'Database: PostgreSQL (locally: {local})',
    choiceDbSqlite: 'Database: SQLite',
    choiceMobile: 'Mobile app: {state}',
    choiceMobileYes: 'yes',
    choiceMobileNo: 'no',
    choicePlatform: 'Sign-in: platform ({platform})',
    outro: 'Creating the app with these choices',
    folderPersonal:
      '{target} is a folder you use every day (Home, Desktop, Documents or Downloads) or the top of a disk, so the app is not created here. Run this in a new folder, or give a folder name',
    folderIsFile: '{target} is a file. Use another name or an empty folder',
    folderHereNotEmpty:
      'The current folder is not empty ({target}). Run this in an empty folder, or give a folder name',
    folderNotEmpty: '{target} is not empty. Use another name or an empty folder',
    optionRenamed: '{name} is now {renamed}',
    optionUnknown: 'Unknown option: {name}',
    optionNoValue: '{name} does not take a value',
    optionNeedsValue: '{name} needs a value',
    badDb: '--db must be {choices} (got {value})',
    badDeploy: '--deploy must be one of {choices} (got {value})',
    postgresOnlyAws: '--deploy aws runs on PostgreSQL (RDS)',
    postgresOnlyDockerDb: '--docker-db runs the local PostgreSQL in Docker',
    postgresOnly: '{reason}, so it cannot be used with --db sqlite',
    awsDockerDb:
      '--docker-db runs the local PostgreSQL in Docker. With --deploy aws, the local database is the RDS (PostgreSQL) on Floci, so the two cannot be used together',
    badPlatformName:
      '--platform must be the prefix of the platform Worker names: lowercase letters, digits and hyphens, up to {max} characters (got {value})',
    platformOnly:
      '--platform works only with Cloudflare, SQLite and no mobile app (the Workers are connected by a binding). It cannot be used with {option}',
    tooManyFolders: 'Give only one folder ({list}). Put quotes around a name that contains spaces',
    installing: 'Installing dependencies (pnpm install)\n',
    installFailed:
      'pnpm install failed (exit code {status}). The files are kept in {target}. Fix the cause, then run: {command}',
    gitExisting:
      'This folder is already inside a git repository, so git init was not run. The pre-commit checks (husky) are set up only when this folder is the top of the repository (where .git is).',
    gitMissing:
      'git was not found, so git init and pnpm install were not run. The pre-commit checks (husky) need git: install git, run git init, then run pnpm install.',
    gitInitFailed: 'git init failed: {detail}',
    gitBranchFailed: 'Could not rename the branch to {branch}: {detail}',
    exitCode: 'exit code {status}',
    pnpmMissing:
      'pnpm was not found, so dependencies were not installed. Install pnpm (npm install -g pnpm), then follow the steps above.',
    created: 'Created: {target}{withoutMobile}',
    withoutMobile: ' (without the mobile app)',
    renamedApp:
      'The app name is "{name}" (the folder name "{folder}" cannot be used as an app name).',
    next: 'Next:',
    openCloudflare:
      'Open the web app at http://localhost:{web} and the server at http://localhost:{api}/api/health.',
    openServer:
      'The web app and the API both open at http://localhost:{web} (to check the API, open http://localhost:{web}/api/health).',
    mobileHint: 'Run pnpm dev:mobile in another terminal for the mobile app (Expo).',
    dbPostgres:
      'The database is PostgreSQL. Locally, a PostgreSQL that needs no install (PGlite) starts together with pnpm dev.',
    dbDocker:
      'The database is PostgreSQL. Locally, a PostgreSQL in Docker (compose.dev.yaml) starts together with pnpm dev (Docker is required).',
    dbFloci:
      'The database is PostgreSQL. Locally, it connects to the RDS (PostgreSQL) on Floci in Docker, which pnpm dev starts (Docker is required; the first run takes 2 to 3 minutes).',
    dbSqliteD1: 'The database is SQLite (D1).',
    dbSqliteLibsql: 'The database is SQLite (libSQL).',
    dbStudio: 'Browse the database with pnpm db:studio.',
    secretCloudflareLocal:
      'Created the local secrets in apps/api/.dev.vars (not committed to git).',
    secretCloudflareDeploy:
      'Created the deploy secrets in apps/api/.env.deploy (not committed to git).',
    secretPlatform:
      'Created the local secrets file apps/api/.dev.vars and the deploy file apps/api/.env.deploy (not committed to git). PLATFORM_SECRET is empty in both: set it to the same value as on the platform side.',
    secretLocalEnv: 'Created the local secrets in .env (not committed to git).',
    secretAws: 'Created the AWS secrets in .env.aws and .env.aws.local (not committed to git).',
    deployCloudflare:
      'To deploy to Cloudflare, run pnpm deploy:cf. The steps are in README.md, under "Deploy to Cloudflare".',
    deployCloudflareDatabaseUrl:
      'First, set DATABASE_URL in apps/api/.env.deploy to the connection string of the deployed PostgreSQL database.',
    deployAwsLocal:
      'To try the Lambda deployment on AWS locally (Floci), run pnpm deploy:aws:local (pnpm dev runs the web app and the API).',
    deployAws:
      'To deploy to AWS, write TF_STATE_BUCKET and AWS_REGION in .env.aws, then run pnpm deploy:aws. It also creates the database (PostgreSQL on RDS). The steps are in README.md, under "Deploy to AWS".',
    deployNode:
      'To deploy to a Node.js server, run pnpm build:node and then pnpm start. The steps are in README.md, under "Deploy to a Node.js server".',
    platformNote:
      'Sign-in is handled by the platform ({platform}). Run the platform locally too (web app http://localhost:{platformWeb}, server http://localhost:{platformApi}). The steps are in README.md, under "Set up sign-in".',
    usage: `Usage: npm create hono-tanstack-start@latest [folder] -- [--lang ja|en] [--deploy cloudflare|aws|node] [--db postgres|sqlite] [--docker-db] [--no-expo] [--platform <name>] [--no-install] [--yes]

  folder        Where to create the app. "." means the current folder (it must be empty)
  --lang        Language: ja (Japanese) or en (English). It applies to the prompts, the docs of the new app and the text inside its code. Without it, an interactive run asks first; with --yes or without a terminal, your system language decides (ja if it starts with ja, otherwise en)
  --deploy      Where to deploy: cloudflare (default), aws (CloudFront + API Gateway + Lambda + RDS; local development uses the RDS on Floci in Docker) or node (a Node.js server, Docker). Only the files for the chosen deploy target are created
  --db          Database: postgres (default) or sqlite (D1 on cloudflare, libSQL on node). aws supports postgres (RDS) only
  --docker-db   Run the local PostgreSQL in Docker (default: PGlite, which needs no install). postgres only (not with aws, whose local database is also the RDS on Floci)
  --no-expo     Leave out the mobile app (Expo)
  --expo        Include the mobile app (Expo) (default)
  --platform    Create an app that signs in through a platform (shared sign-in and billing) instead of having its own login. <name> is the prefix of the platform Worker names (<name>-api, <name>-web). Works only with cloudflare, sqlite and no mobile app (those choices are made for you, without asking)
  --no-install  Do not run pnpm install after creating the app
  --yes, -y     Create the app with the defaults, without asking (and do not start it afterwards)
  --help, -h    Show this help

Run it in a terminal without flags and it asks for whatever the flags did not decide, in this order:
  1. Language
  2. Folder name
  3. Where do you want to deploy? Cloudflare (default), AWS or a Node.js server
  4. Which database? PostgreSQL or SQLite (not asked for AWS, which supports PostgreSQL only)
  5. How do you want to run PostgreSQL locally? PGlite or Docker (PostgreSQL only; not asked for AWS, whose local database is also the RDS on Floci)
  6. Include Expo (the mobile app)?
With --yes, or when no terminal is attached, it does not ask and creates the app with the defaults (Cloudflare, PostgreSQL, PGlite, with Expo).

After creating the app it runs pnpm install. In a terminal it then asks whether to start the app locally (pnpm dev).
To deploy: pnpm deploy:cf on Cloudflare; pnpm deploy:aws on AWS (to try it on a local Floci, run pnpm deploy:aws:local, which needs Docker; the RDS database is created during deployment); pnpm build:node and then pnpm start on a Node.js server.`,
    templateConflict: 'Template error: {path} overlaps an existing file',
    templateMissingPort: 'Template error: {limits} has no {name}',
  },
}
