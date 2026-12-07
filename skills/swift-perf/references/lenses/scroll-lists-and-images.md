# Линза: Scroll, Lists & Images (`scroll-lists-and-images`)

Ищите причины рывков прокрутки (scroll hitches), неконтролируемого роста памяти до Jetsam OOM в длинных лентах и декодирования изображений на главном потоке.

## 1. Списки и переиспользование ячеек `[All iOS / iOS 15+]`

1. **`LazyVStack` / `LazyVGrid` вместо `List` на длинных медиа-лентах:**
   - `LazyVStack` в `ScrollView` откладывает создание ячеек, но **не выгружает и не переиспользует** уже материализованные View — на лентах сотен/тысяч карточек, чатах или каталогах с фото память растёт монотонно вплоть до Jetsam OOM.
   - `List` (на базе `UICollectionView` с `[iOS 16+]`) и `UICollectionView` обеспечивают настоящее переиспользование ячеек и плоский профиль памяти.
   - **`[iOS 27+]` Особый риск:** появление `.reorderable()` и `.swipeActionsContainer()` для `ScrollView` провоцирует перенос длинных списков с `List` на `LazyVStack` — проверяйте верхнюю границу числа элементов и вес каждой ячейки!
2. **Eager `VStack`/`HStack` внутри `ScrollView` на динамических коллекциях:**
   - `ScrollView { VStack { ForEach(items) { ... } } }` для потенциально больших серверных/BDUI-списков материализует **все** N элементов сразу при открытии экрана (блокируя первый кадр и раздувая память).
3. **Циклы расчёта геометрии (`GeometryReader` + `PreferenceKey`):**
   - Использование `GeometryReader` в каждой ячейке списка для проброса размеров/offset наверх через `PreferenceKey` и записи в `@State` родителя вызывает повторные проходы layout на каждом кадре скролла.
   - На `[iOS 18+]` предпочтительны `.onGeometryChange` / `.onScrollGeometryChange`; на `[iOS 15–17]` требуйте минимизации триггеров (порог изменения / `Equatable` сравнение до записи в `@State`).
4. **Нестабильные ID в лентах (двойной удар по перфомансу):**
   - `UUID()` в computed `id`, `.id(UUID())` или пересоздание хеша/индекса при пагинации заставляют SwiftUI заново строить ячейки и перезапускать загрузку изображений.

## 2. Декодирование и кеширование изображений `[All iOS]`

1. **Декодирование полноразмерных изображений на `@MainActor`:**
   - Синхронный `UIImage(data: data)` или отрисовка 12 МП фото (~48 МБ несжатого RGBA в памяти) прямо в ячейке скролла без downsampling вызывает hitches 20–100 мс и скачки RAM.
   - **Правильные паттерны (совместимы с `[iOS 15+]`):**
     - downsampling в фоне через ImageIO (`CGImageSourceCreateThumbnailAtIndex` с `kCGImageSourceShouldCache: false`, `kCGImageSourceCreateThumbnailFromImageAlways: true`, `kCGImageSourceThumbnailMaxPixelSize`, `kCGImageSourceCreateThumbnailWithTransform: true`);
     - преддекодирование в фоне через `UIImage.preparingForDisplay()` / `byPreparingForDisplay()` (`[iOS 15+]`) — на `[Swift 6.2+]` с `SE-0461` обязательно под `@concurrent`.
2. **Ловушка встроенного `AsyncImage` в лентах:**
   - На `[iOS 15–26]` стандартный `AsyncImage(url:)` не даёт контроля над дисковым кэшем, downsampling и кастомными HTTP-заголовками — в скроллируемых лентах это приводит к повторным загрузкам/декодингу при пересоздании ячеек. Проверьте, есть ли в проекте `Nuke` / `Kingfisher` / `SDWebImage` / собственный `CachedAsyncImage` (см. `shared_ui_roots`)!
   - На `[iOS 27+]` доступен `AsyncImage(request: URLRequest)` с поддержкой общего `URLSession`/cache policy, но вопрос downsampling тяжёлых оригиналов остаётся.
3. **Эффекты слоёв в ячейках скролла:**
   - Неоправданные `.shadow(...)` без фиксированной формы/пути, `.blur(...)`, `.compositingGroup()` / `.drawingGroup()` на каждой ячейке длинного списка без необходимости создают offscreen render passes на GPU.

## 3. Обязательная трассировка

Укажите: (1) контейнер и источник данных (почему N может быть велико или почему ячейка тяжёлая), (2) конкретную дорогую операцию (строки кода), (3) влияние на FPS или RAM, (4) совместимое с `ios_min` исправление.
