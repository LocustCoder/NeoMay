# NeoMay

Мобильный редактор интерфейсов: нативная оболочка на Kotlin + Jetpack Compose и ядро холста на React + Konva, встроенное в `WebView`.

## Структура

```
android/      Kotlin + Jetpack Compose, Room, WebView, MediaStore
web-editor/   React 19 + TypeScript (strict) + Konva, сборка Vite
```

## Зависимости

Веб-часть (список из файла `requet`):

```bash
cd web-editor
npm install
```

Android-часть: Gradle-проект, зависимости объявлены в `android/gradle/libs.versions.toml`.
Требуется JDK 17 и Android SDK (compileSdk 35).

## Сборка

```bash
# 1. Собрать редактор в assets Android-приложения
cd web-editor
npm run build          # -> android/app/src/main/assets/editor/

# 2. Собрать APK
cd ../android
./gradlew :app:assembleDebug
```

`npm run build` выполняет `tsc -b` (строгая проверка типов) и `vite build`.

Готовые артефакты:

- `dist/NeoMay-0.1.0-release.apk` — подписанный release, работает офлайн из встроенных ассетов (3 МБ)
- `android/app/build/outputs/apk/release/app-release.apk`
- `android/app/build/outputs/apk/debug/app-debug.apk`

Release подписан ключом `android/keystore/neomay-release.jks`
(параметры — в `android/keystore.properties`). Ключ **лежит в репозитории намеренно**:
это публичный ключ сборки, а не секрет. Он нужен, чтобы новые APK ставились поверх
старых с той же подписью. Для Google Play он не годится, для GitHub-релизов — полностью подходит.

Установка по USB (debug и release имеют одинаковый `applicationId`, поэтому перед установкой release удалите debug):

```bash
adb uninstall com.neomay.app
adb install -r dist/NeoMay-0.1.0-release.apk
```

Установка с GitHub без ADB: скачайте APK из раздела **Releases**, откройте его на телефоне
и разрешите установку из этого источника.

Приложение не требует сети: редактор загружается из `assets/editor` через
`WebViewAssetLoader` (`https://appassets.androidplatform.net`), dev-сервер используется
только если собрать с `-Pneomay.devServer=...` и только в debug.

## Релиз на GitHub

GitHub Actions собирает веб-часть, подписывает APK и прикладывает его к релизу.
Workflow: `.github/workflows/release.yml`.

```bash
git tag v0.1.0
git push origin v0.1.0
```

Тег `v*` → сборка + публикация релиза с файлом `NeoMay-0.1.0.apk`.
Ручной запуск (`workflow_dispatch`) собирает APK как артефакт без публикации релиза.
Номер версии из тега попадает в `versionName` приложения.

## Разработка веб-части в браузере

```bash
cd web-editor
npm run dev
```

Откройте `http://localhost:5173/?projectId=dev&projectName=NeoMay&workspaceType=frame&frameWidth=360&frameHeight=800`.
Без нативного моста включается `mockBridge`: проект хранится в `localStorage`, импорт картинки открывает файловый диалог, экспорт скачивает файл.

Подключение к dev-серверу из приложения (эмулятор):

```bash
cd android
./gradlew :app:installDebug -Pneomay.devServer=http://10.0.2.2:5173
```

Для устройства в той же сети укажите `http://<IP-компьютера>:5173`. В release-сборке dev-сервер отключён.

## Архитектура

- `android/app/src/main/java/com/neomay/app/`
  - `ui/home` — список проектов, создание (бесконечный холст / фрейм с пресетами).
  - `ui/editor` — экран редактора, WebView, ViewModel, импорт изображений.
  - `web/` (в `ui/editor/EditorWebView.kt`) — `WebViewAssetLoader`, загрузка бандла.
  - `bridge/` — реализация контракта `AndroidBridge` (`@JavascriptInterface`).
  - `data/db` — Room: `projects`, `canvases`, `elements`, `assets`, `project_snapshots`.
  - `data/repository` — загрузка/сохранение документа, импорт ассетов, превью.
  - `util` — JSON, имена файлов, обработка изображений, экспорт в MediaStore.
- `web-editor/src/`
  - `types/canvas.ts` — модель документа (элементы, градиенты, скругления).
  - `bridge/` — типизированный фасад моста, диспетчер событий, mock для браузера.
  - `state/` — reducer, история (undo/redo), автосохранение.
  - `canvas/` — Konva Stage, слои, элементы, жесты, экспорт в изображение.
  - `ui/` — Material 3 интерфейс: верхняя панель, нижняя панель, инспектор, шторки.
  - `library/` — каталог элементов и превью.

## Контракт моста

Kotlin → JS: `window.AndroidBridgeHost.dispatch(json)`.

JS → Kotlin: `window.AndroidBridge.*`, каждый метод возвращает JSON-envelope:

```json
{ "ok": true, "requestId": "r-1", "data": { } }
{ "ok": false, "error": { "code": "SAVE_FAILED", "message": "..." } }
```

| Метод | Назначение |
| --- | --- |
| `getDeviceInfo()` | версия приложения, плотность экрана, лимиты |
| `getProject(projectId)` | загрузка документа, ответ событием `onProjectLoaded` |
| `saveProjectToSql(json)` | транзакционное сохранение `ProjectDocument` |
| `openImagePicker(requestJson)` | системный пикер, ответ событием `onImageSelected` |
| `exportCanvas(base64, fileName, format)` | сохранение PNG/JPEG в `Pictures/NeoMay` |
| `beginExport` / `appendExportChunk` / `finishExport` | передача больших изображений частями |
| `loadAssetUrl(assetId)` | URL импортированного изображения |
| `saveThumbnail(base64)` | превью проекта для главного меню |
| `showToast`, `hapticFeedback`, `requestExit`, `log` | служебные |

События из Kotlin: `onProjectLoaded`, `onImageSelected`, `onExportFinished`, `onSaveAck`, `hostPause`, `hostBack`.

## Схема базы данных

- `projects` — id, имя, тип области, размеры фрейма, превью, ревизия, даты, soft delete.
- `canvases` — холст проекта: размеры, фон (цвет/градиент), камера (x, y, scale).
- `elements` — слой: координаты, размеры, поворот, масштаб, прозрачность, `cornerRadius`/`cornerRadii`,
  заливка (цвет/градиент), обводка, тень, текст и его стиль, ссылка на ассет, `componentKey`, `props`, z-порядок.
- `assets` — импортированные изображения (файл в `filesDir/imported`, sha256 для дедупликации).
- `project_snapshots` — JSON-снимки для восстановления (хранится 20 последних).

Экспорт схемы Room: `android/app/schemas/`.
