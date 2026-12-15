# 要件定義: 英語脈 (Eigo-myaku)

ベース: 基本設計書 v2.2

## 1. 目的
自力の英訳・和訳トレーニングを入口に、英単語を「コア＋様態」「基本動詞＋触媒(前置詞/副詞)」「語源」の3軸で構造化し、自分専用の語彙ネットワークを育てる学習アプリ。

## 2. 対象ユーザー
- 個人学習者（英語学習中の日本語話者）。公開OSSとして誰でも自分のGemini APIキーで利用可能。

## 3. 非機能要件・方針
| 項目 | 方針 |
| :--- | :--- |
| コスト | 完全無料・クレカ不要・課金リスク0 |
| インフラ | Firebase不使用。100%ローカル完結（IndexedDB/Dexie）＋ GitHub Pages |
| ログイン | なし（Rule 14: ローカルファースト） |
| AI | Google AI Studio Gemini API 無料枠。ユーザーAPIキーを LocalStorage 保存。JSON Schema 構造化出力 |
| 端末 | PWA、スマホ/PC両対応、単一SPA |
| i18n | UI文言は `ja.json` / `en.json` に外部化 |
| バックアップ | JSON エクスポート／インポート |
| 描画 | グラフ描画ライブラリ不使用。フォーカス・カード型UI |
| 公開 | `LICENSE`, `THIRD_PARTY_LICENSES.md`, Credits画面、GitHub Pages デプロイ |

## 4. 技術スタック
React 18 / Vite / TypeScript(strict) / Tailwind CSS / Lucide / Zustand / react-i18next(`useSuspense:false`) / Dexie.js / compromise / Vitest。
`vite.config.ts` は `server.watch.usePolling: true, interval: 500`（Rule 10）。

## 5. スコープ
- MVP1: フォーカス・カード、解読体験、孤島/大陸計算（スターターパック利用）
- MVP2: 投入画面、AI処理①②、取り込み確認、名寄せ、永続化、バックアップ
- MVP3: ローカル学習アシスト、AI別解審判(EX枠)、シソーラス
- Backlog: 忘却防止クエスト、漂着ボトル、ミッシングリンク、制約付きライティング、多言語転生、熟語脈

## 6. 制約・決定事項
- 本番ルートにモック/ダミーデータを混在させない。サンプルは「スターターパック」として実DBへ任意インポート。
- GAS翻訳は廃止、AIに一本化。
- 兄弟語は1グループ最大4〜5語（CEFR B2/英検準1級程度）。
- AIへは固定概念コア(50〜100)のみ送り、入力量を一定化。
