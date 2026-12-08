# Hybrid Studio Pocket Edition 0.7.8

**Think. Create. Don't memorize. Anywhere.**

[English](README.md) · [Сборки Android](https://github.com/Rolvod/hybrid-studio-mobile/actions/workflows/android.yml?query=branch%3Ahspe-0.7.8) · [Настольная версия](https://github.com/Rolvod/hybrid-studio)

Ветка сборки — `hspe-0.7.8`. В разделе Android APK выберите успешную сборку этой ветки и скачайте артефакт `HybridStudio-PE-0.7.8`.

Hybrid Studio: Pocket Edition — визуальная среда программирования для Android, адаптированная под сенсорное управление. Собирайте алгоритмы из блоков, получайте настоящий код Python или JavaScript и запускайте программы прямо на телефоне. Вы определяете логику, редактор помогает с синтаксисом.

## Возможности

- Рабочее пространство Blockly с масштабированием, отменой и повтором действий.
- Поиск действий по смыслу, категории блоков и контекстная вставка.
- Переменные, функции, циклы, коллекции и другие конструкции Python и JavaScript.
- Выполнение программ на устройстве, интерактивная консоль и ввод данных.
- Просмотр кода с подсветкой синтаксиса и экспорт исходников.
- Локальное автосохранение, импорт и экспорт JSON-проектов.
- Совместимость с поддерживаемыми блоками настольной версии Hybrid Studio.

## Установка

Откройте [GitHub Actions](https://github.com/Rolvod/hybrid-studio-mobile/actions/workflows/android.yml?query=branch%3Ahspe-0.7.8), выберите успешную сборку Android APK, скачайте архив артефакта, распакуйте его и установите APK. Может потребоваться вход в GitHub и доступ к репозиторию. Это отладочные сборки, а не релиз с постоянной подписью. При конфликте подписей может понадобиться удалить старую версию; предварительно экспортируйте проекты.

## Сборка из исходников

Необходимы Node.js 22, Java 21 и настроенный Android SDK. Команды рассчитаны на Linux-совместимую оболочку:

```sh
git switch hspe-0.7.8
npm install
npm run build
npx cap add android
npx cap sync android
cd android
bash gradlew assembleDebug
```

Если платформа Android уже добавлена, пропустите команду add. APK находится в android/app/build/outputs/apk/debug/app-debug.apk относительно корня репозитория. Автоматические сборки также выполняются через GitHub Actions.

## Архитектура и ограничения

Blockly и Vite обеспечивают работу редактора, Capacitor упаковывает приложение для Android. Python выполняется через встроенный Pyodide, JavaScript — в Web Worker. Интерактивный ввод реализован асинхронным преобразованием кода без общей памяти. Экспортируемый код остаётся обычным Python или JavaScript.

Это пока не полный перенос настольной версии. Нативные пакеты Python, API Node.js и некоторые сложные сценарии интерактивного ввода могут не работать. Совместимость проектов зависит от поддерживаемых типов блоков.

## История разработки

| Версия | Название |
| --- | --- |
| 0.1 | MOBILE EXPERIMENT |
| 0.2 | MOBILE REDESIGN |
| 0.3 | TOUCH FIRST |
| 0.4 | LIVE EXECUTION |
| 0.4.1 | PYTHON HOTFIX |
| 0.5 | UNIFICATION |
| 0.5.1 | INPUT FIX |
| 0.5.2 | INPUT REWORK |
| 0.5.3 | POLISH |
| 0.5.4 | VISUAL CATALOG |
| 0.5.5 | PREVIEW FIX |
| 0.7.0 | Pocket Context |
| 0.7.8 | Английский и казахский интерфейс |

## Экосистема Hybrid

[Hybrid Code Helper](https://github.com/Rolvod/hybrid-code-helper) появился как расширение VS Code для поиска функций по смыслу и подключения собственных JSON-шаблонов. Hybrid Studio развивает эту идею в визуальной среде программирования. Pocket Edition переносит её на Android.

Справка показывает пример из блоков и соответствующий код. Для расширений HBP используется собственный перевод JSON. Интерфейс поддерживает русский, английский и казахский.
