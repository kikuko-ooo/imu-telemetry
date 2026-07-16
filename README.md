# imu-telemetry

M5Atom (IMU6886) の加速度センサー値を読み取り、フィルタリングしてターミナルにリアルタイム表示する TypeScript ツール。同フォルダの `ATOM_IMU6886 (1).ino` が出力するシリアルデータ（`accX,accY,accZ mg`）を想定している。

## 背景・課題設定

`.ino` のコメントに「acc value is unstable. I recommend to add filters.」とある通り、生の加速度値はノイズが多い。このツールでは複数のフィルタアルゴリズムを実装し、生データと比較しながら効果を確認できるようにした。

実機がなくても開発・テストできるよう、シリアル入力とシミュレータ（疑似センサー波形生成）を同じインターフェースで扱えるように設計した。

## 使い方

```bash
npm install
npm run build

# シミュレータで動作確認（実機不要）
npm start -- --sim --filter exponential --alpha 0.3

# 実機を COM3 に接続している場合
npm start -- --serial COM3 --filter kalman

# 開発中はビルド不要で実行できる
npm run dev -- --sim --filter moving-average --window 8
```

`--filter` は `none | moving-average | exponential | kalman` から選択。Ctrl+C で終了。

## テスト

```bash
npm test
```

フィルタのロジック（収束性、ウィンドウの入れ替わり、不正な引数の拒否など）を vitest で検証している。

## 設計とTypeScriptで意識した点

- **データソースの抽象化** (`src/sources/DataSource.ts`): `SerialSource` と `SimulatedSource` はどちらも `AsyncIterable<SensorReading>` を実装する共通インターフェース。CLI 側はどちらから来たデータかを一切気にしない。
- **ジェネリックな `Filter<T>` インターフェース** (`src/filters/Filter.ts`): 移動平均・指数移動平均・カルマンフィルタを同じ形で差し替え可能にした。
- **`ReadingFilter`**: 3軸それぞれに独立したフィルタインスタンスを持たせる合成クラス。ファクトリ関数 (`() => Filter<number>`) を受け取ることで、軸間で状態が混ざらないことを型と設計の両方で保証している。
- **strict tsconfig**: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` を有効化し、`undefined` の取りこぼしをコンパイル時に検出できるようにした。
- **コールバック→非同期イテレータ変換** (`src/sources/SerialSource.ts` 内の `AsyncQueue`): `serialport` のイベントベース API を `for await...of` で消費できる形に変換する小さなアダプタ。

## 既知の制約

- `SerialSource` は未検証（手元に実機接続していないため）。パース処理とキュー変換ロジックは型チェック・ビルドは通しているが、実機での動作確認はしていない。
- カルマンフィルタは1次元の定数モデルを仮定した簡易版。
