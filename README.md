# 家計帳

## ローカルで試す
```
npm install
npm run dev
```

## Vercelで公開する手順
1. このフォルダの中身をGitHubの新しいリポジトリにアップロードする
   - GitHub.com → 右上「+」→「New repository」→ 空のリポジトリを作成
   - このフォルダ内のファイルをそのままアップロード（Add file → Upload files でドラッグ&ドロップでもOK）
2. https://vercel.com にアクセスし、GitHubアカウントでログイン
3. 「Add New...」→「Project」→ 先ほどのリポジトリを選択
4. 設定はそのまま（Framework Preset: Vite が自動選択されます）→「Deploy」をクリック
5. 数十秒で `https://好きな名前.vercel.app` のようなURLが発行されます

## データについて
入力したデータはブラウザの localStorage に保存されます。
- 同じ端末・同じブラウザで開けば、次回もデータが残っています
- ブラウザの履歴/データを消去すると記録も消えるのでご注意ください
- 別の端末（スマホとPCなど）ではデータは共有されません
