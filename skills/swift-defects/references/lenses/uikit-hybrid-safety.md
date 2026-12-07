# Линза: UIKit Hybrid Safety (`uikit-hybrid-safety`)

Ищите дефекты на стыке SwiftUI и UIKit (`UIViewRepresentable`, `UIViewControllerRepresentable`, `UIHostingController`), а также в нативных UIKit-экранах, навигации и жизненном цикле сцен.

## 1. `UIViewRepresentable` / `UIViewControllerRepresentable` `[All iOS]`

1. **Цикл удержания `Coordinator`:**
   - Прямая передача ссылки на метод координатора в замыкание UIKit-контрола (`control.onTap = context.coordinator.handleTap`) создаёт **сильный захват** `coordinator`. Если `coordinator` удерживает `parent` или `uiView` — возникает retain cycle.
   - Требуется явный `{ [weak coordinator = context.coordinator] in coordinator?.handleTap() }` или `weak delegate`.
2. **Бесконечный цикл обновления в `updateUIView` / `updateUIViewController`:**
   - Синхронная мутация `@Binding` / `@State` / `@Published` прямо внутри `updateUIView` (или через delegate-коллбек, синхронно срабатывающий в ответ на `uiView.text = ...` / `uiView.setContentOffset(...)` внутри `updateUIView`) вызывает `"Modifying state during view update"` и зацикливание перерисовок.
   - В `updateUIView` данные должны течь только вниз и **с проверкой равенства** (`if uiView.text != text { uiView.text = text }`), а обратные события должны отсекаться флагом или идти строго от пользовательского взаимодействия через `Coordinator`.
3. **Устаревшая ссылка `coordinator.parent`:**
   - `Coordinator` сохраняет `var parent: MyRepresentable` при `makeCoordinator()`, но `updateUIView` забывает обновлять `context.coordinator.parent = self` — в результате коллбеки вызывают устаревшие замыкания или старые значения `@Binding`.
4. **Забытая очистка ресурсов в `dismantleUIView`:**
   - KVO-наблюдатели, `NotificationCenter` токены, `CADisplayLink`, `AVPlayer` periodic time observers, `WKScriptMessageHandler` (`userContentController.add(coordinator, ...)` — сильная ссылка!) без освобождения в `dismantleUIView(_:coordinator:)` или `Coordinator.deinit` приводят к утечкам памяти и крашам после удаления View.

## 2. `UIHostingController` внутри UIKit `[All iOS]`

1. **Сломанная иерархия дочернего контроллера:**
   - Добавление `hostingController.view` в иерархию `UIView` без `addChild(hostingController)` + `hostingController.didMove(toParent: self)` (и симметричного `willMove(toParent: nil)` / `removeFromParent()` при удалении) ломает передачу `traitCollection`, `safeAreaInsets`, появление/исчезновение и `.task`/`.onAppear`.
2. **Переиспользование в `UICollectionViewCell` / `UITableViewCell`:**
   - Создание нового `UIHostingController` на каждый вызов `cellForItemAt` без очистки старого приводит к наслоению subviews и росту памяти.
   - Устаревший размер ячейки при изменении контента SwiftUI без `sizingOptions = .intrinsicContentSize` (`[iOS 16+]`) / `UIHostingConfiguration` (`[iOS 16+]`) или без корректной инвалидации layout родительской коллекции.
3. **Захват `self` в `rootView` замыканиях:**
   - Передача в `UIHostingController(rootView: SomeView(onClose: { self.dismiss(...) }))` сильной ссылки на владеющий `UIViewController`, когда сам контроллер хранит ссылку на `hostingController` — классический retain cycle.

## 3. Нативный UIKit и границы платформы

1. **UIKit-мутации вне `@MainActor`:** обращение к `UIView`, `UIViewController`, `UIApplication`, `UITableView.reloadData()` из фоновых потоков / completion-блоков без возврата на главный поток.
2. **Делегаты и `weak`:** объявление `var delegate: MyDelegate?` без `weak` (при этом протокол допускает классы) — цикл удержания между дочерним и родительским контроллером/координатором.
3. **Презентация и навигация:** повторный `present(...)` на контроллере, у которого уже есть `presentedViewController`, или `popToViewController` на контроллере, которого нет в `navigationController.viewControllers` (краш `NSInvalidArgumentException`).
4. **`[iOS 27+]` Обязательный `UISceneDelegate`:** для таргетов с `ios_min >= 27` (или при сборке под SDK 27 без миграции жизненного цикла) отсутствие `UISceneDelegate` / опора на старый `AppDelegate.window` lifecycle является блокирующим платформенным дефектом.

## 4. Что НЕ считать дефектом

- Сам факт использования UIKit, `UIHostingController` или `UIViewRepresentable` в гибридном модуле (не предлагать «переписать на чистый SwiftUI»).
- Использование `UIHostingController` вместо `UIHostingConfiguration` на проектах с `ios_min: 15.0` (`UIHostingConfiguration` требует `[iOS 16+]`).
