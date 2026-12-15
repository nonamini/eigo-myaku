# タスク分解: 英語脈（Trunk-to-Branch）

ブランチ名: `feature/issue-<num>-<desc>`。完了時は `gh pr create`、マージはユーザーのみ。

## Phase 0: 基盤
- [ ] **#1 プロジェクト初期化＆型定義**
  - Vite/React18/TS strict/Tailwind/Lucide/Zustand/react-i18next(`useSuspense:false`)/Dexie/Vitest
  - `vite.config.ts` polling、`ja.json`/`en.json`、`data_models.md` に沿った型
  - GitHub Pages CI（`deploy-pages.yml`、404.html、BASE_URL）、LICENSE、THIRD_PARTY_LICENSES.md
  - 固定概念コアリスト `src/data/coreConcepts.ts`
  - Dexieスキーマ＋Repository

## Phase 1: MVP1（幹）
- [ ] **#2 グラフ計算＆解読エンジン**: 連結成分（孤島数・最大大陸）、合流検出、名寄せキー、`???`ローカル判定、ランク判定（単体テスト）
- [ ] **#3 フォーカス・カード＆開拓ボード＆スターターパック**: ヘッダー/ステータス、カード一覧、中央カード＋3軸ホップ、`???`手入力。スターターパックを設定画面/初回起動から実DBへ任意インポート

## Phase 2: MVP2
- [ ] **#4 Gemini連携＆投入画面（処理①）**: APIキー設定、JSON Schema、AI訳・2軸判定・語彙抽出、履歴保存
- [ ] **#5 取り込み確認**: 語順一覧、既知語グレーアウト、句動詞ワンタップ結合、名寄せ登録、大陸合流通知
- [ ] **#6 オンデマンド深掘り（処理②）＆バックアップ**: 3軸展開、`locked`保存、自動合流、JSONエクスポート/インポート

## Phase 3: MVP3
- [ ] **#7 ローカル学習アシスト**: compromiseルビ、手持ちカードレーダー、句動詞候補ハイライト
- [ ] **#8 AI別解審判＆EX枠**
- [ ] **#9 シソーラス＆履歴画面**

## Phase 4: 公開準備
- [ ] **#10 PWA、About/Credits、`/about/` ランディング、ヘルプ(`/guide/:topic`)、README、`portfolio/`、PORTFOLIO.md登録**

## 共通DoD
`npm run type-check` エラー0、`any`禁止、日本語ハードコード禁止、テスト通過、本番ルートにダミー混在なし。
