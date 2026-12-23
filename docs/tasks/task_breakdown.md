# タスク分解: 英語脈（Trunk-to-Branch）

ブランチ名: `feature/issue-<num>-<desc>`。完了時は `gh pr create`、マージはユーザーのみ。

## Phase 0: 基盤
- [x] **#1 プロジェクト初期化＆型定義**
  - Vite/React18/TS strict/Tailwind/Lucide/Zustand/react-i18next(`useSuspense:false`)/Dexie/Vitest
  - `vite.config.ts` polling、`ja.json`/`en.json`、`data_models.md` に沿った型
  - GitHub Pages CI（`deploy-pages.yml`、404.html、BASE_URL）、LICENSE、THIRD_PARTY_LICENSES.md
  - 固定概念コアリスト `src/data/coreConcepts.ts`
  - Dexieスキーマ＋Repository

## Phase 1: MVP1（幹）
- [x] **#2 グラフ計算＆解読エンジン**: 連結成分（孤島数・最大大陸）、合流検出、名寄せキー、`???`ローカル判定、ランク判定（単体テスト）
- [x] **#3 フォーカス・カード＆開拓ボード＆スターターパック**: ヘッダー/ステータス、カード一覧、中央カード＋3軸ホップ、`???`手入力。スターターパックを設定画面/初回起動から実DBへ任意インポート

## Phase 2: MVP2
- [x] **#4 Gemini連携＆投入画面（処理①）**: APIキー設定、JSON Schema、AI訳・2軸判定・語彙抽出、履歴保存
- [x] **#5 取り込み確認**: 語順一覧、既知語グレーアウト、句動詞ワンタップ結合、名寄せ登録、大陸合流通知
- [x] **#6 オンデマンド深掘り（処理②）＆バックアップ**: 3軸展開、`locked`保存、自動合流、JSONエクスポート/インポート

## Phase 3: MVP3
- [x] **#7 ローカル学習アシスト**: compromiseルビ、手持ちカードレーダー、句動詞候補ハイライト
- [x] **#8 AI別解審判＆EX枠**
- [x] **#9 シソーラス＆履歴画面**

## Phase 4: 公開準備＆デザイン洗練
- [x] **#10 PWA、About/Credits、`/about/` ランディング、ヘルプ(`/guide/:topic`)、README、`portfolio/`**
- [x] **#11 地質図・鉱物図鑑風デザイン洗練**: フォーカス・カード画面中心のビジュアル強化、3軸カラー分け

## Phase 5: Milestone 1（実用性・辞書体験の完成）
- [x] **#12 固定概念コア拡充（12→60語）＋ UI言語切替（日/英）**
- [x] **#13 音声再生（Web Speech API）＋ フォーカス画面の例文・メモ・多義語切替**

## Phase 6: Milestone 2（大陸の可視化・快適操作）
- [x] **#14 開拓ボードの「大陸グルーピング」表示 ＋ ミッシングリンク通知**
- [x] **#15 クイック検索モーダル（`Ctrl/Cmd + K`）＋ 開拓レコードカード画像出力（PNG）**

## Phase 7: Milestone 3（定着・アウトプット強化）
- [x] **#16 錆びた橋（忘却防止クエスト）**
- [x] **#17 制約付きライティング（手持ちカード英作文チャレンジ）**

## 共通DoD
`npm run type-check` エラー0、`any`禁止、日本語ハードコード禁止、テスト通過、本番ルートにダミー混在なし。
