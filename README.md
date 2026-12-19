# 英語脈 (Eigo-myaku)

自力の英訳・和訳トレーニングを入口に、英単語を **「基本コア＋様態」**・**「句動詞（基本動詞＋触媒）」**・**「語源（接頭辞・語根）」** の3軸で構造化・合成しながら、自分だけの語彙ネットワークを育てる学習アプリです。

- **公開ページ**: https://nonamini.github.io/eigo-myaku/
- **紹介ページ**: https://nonamini.github.io/eigo-myaku/about/

## 主な特徴

- **100% ローカル完結・ログイン不要**: 学習データはお使いのブラウザ内（IndexedDB）に保存され、JSON バックアップでいつでも書き出し・復元できます。
- **2段階・遅延生成フロー**: 投入時の軽量抽出（AI処理①）と、気になった単語を「掘る」ときのオンデマンド深掘り（AI処理②）で、API 消費と情報過多を抑えます。
- **「???」枠と EX 枠**: 周辺の未発見語をヒント付き（銀）・ノーヒント（金）で手入力解読。想定外の妥当な別解は AI 別解審判で EX 枠として並列追加できます。
- **ゼロ API ローカル学習アシスト**: 英→日では既知語に和訳・オノマトペルビを表示し、日→英では手持ちカードをレーダー提示します。
- **自分専用シソーラス**: 開拓済みの単語を日本語・オノマトペ・基本動詞・触媒前置詞から逆引き検索できます。

## プライバシーと API キー

- AI 機能（翻訳・2軸判定・深掘り・別解審判）を使う場合は、ご自身の **Google AI Studio (Gemini API 無料枠)** のキーを設定画面に入力してください。
- API キーはお使いのブラウザの `localStorage` にのみ保存され、バックアップ JSON にも含まれません。
- アプリは個人学習・OSS 利用を前提としており、開発者サーバーへのデータ送信やトラッキングは行いません。

## 開発コマンド

```bash
npm install
npm run dev
npm run type-check
npm test
npm run build
```

仕様書: [docs/spec](docs/spec) / タスク一覧: [docs/tasks/task_breakdown.md](docs/tasks/task_breakdown.md)

## ライセンス

MIT License. 詳細は [LICENSE](LICENSE) および [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) をご覧ください。
