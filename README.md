# YoSight

**Мобильное приложение-помощник для слепых и слабовидящих людей**

YoSight — кросс-платформенное мобильное приложение (iOS/Android), которое помогает людям с нарушениями зрения взаимодействовать с окружающим миром через камеру и голосовые команды. Приложение использует GPT-4o-mini для анализа изображений и предоставляет голосовые ответы на вопросы пользователя.

## Возможности

- Фотосъемка одним нажатием
- Распознавание голосовых команд (русский язык)
- Анализ изображений с помощью AI
- Автоматическое озвучивание ответов
- Поддержка диалогового режима (уточняющие вопросы)
- Полная поддержка VoiceOver и TalkBack
- Мониторинг стоимости запросов к API

## Технологический стек

- React Native 0.81.5
- Expo SDK 54
- Expo Router (навигация)
- Expo Camera (работа с камерой)
- Expo Speech Recognition (распознавание речи)
- Expo Speech (синтез речи)
- OpenRouter API (доступ к GPT-4o-mini)
- TypeScript

## Системные требования

### Общие требования

- Node.js версии 18.x или выше
- npm или yarn
- Git

### Для разработки под iOS

- macOS
- Xcode 14.0 или выше
- CocoaPods
- Apple Developer аккаунт (для тестирования на физическом устройстве)

### Для разработки под Android

- Android Studio (последняя версия)
- Java Development Kit (JDK) 17 или выше
- Android SDK (API level 33 или выше)
- Настроенные переменные окружения: `ANDROID_HOME`, `JAVA_HOME`

## Установка

### 1. Клонирование репозитория

```bash
git clone https://github.com/your-username/yosight.git
cd yosight
```

### 2. Установка зависимостей

```bash
npm install
```

### 3. Настройка API ключа

Приложение использует OpenRouter API для доступа к модели GPT-4o-mini.

#### Получение API ключа

1. Зарегистрируйтесь на https://openrouter.ai/
2. Перейдите в раздел Keys: https://openrouter.ai/keys
3. Создайте новый API ключ
4. Пополните баланс (рекомендуется минимум $5)

#### Конфигурация

Откройте файл `config/api.config.ts` и укажите ваш API ключ:

```typescript
export const API_CONFIG = {
  OPENROUTER_API_KEY: 'ваш-api-ключ',
  // остальные настройки
};
```

**ВАЖНО:** Не коммитьте файл с реальным API ключом в публичный репозиторий.

### 4. Генерация нативных папок

Expo использует Continuous Native Generation. Для генерации нативного кода выполните:

```bash
npx expo prebuild
```

Команда создаст директории `/ios` и `/android`.

При изменении конфигурации в `app.json` (разрешения, плагины) необходимо повторно выполнить prebuild:

```bash
npx expo prebuild --clean
```

## Запуск приложения

### iOS (только macOS)

#### Запуск на симуляторе

```bash
npm run ios
```

или

```bash
npx expo run:ios
```

#### Запуск на физическом устройстве

1. Подключите iPhone к Mac через USB
2. Откройте `ios/yosight.xcworkspace` в Xcode
3. Выберите устройство в списке
4. Настройте Signing & Capabilities (выберите Team, проверьте Bundle Identifier)
5. Запустите проект или выполните:

```bash
npx expo run:ios --device
```

#### Решение проблем iOS

**Ошибки CocoaPods:**
```bash
cd ios
pod install
cd ..
```

**Проблемы с сертификатами:**
- Xcode → Preferences → Accounts → добавьте Apple ID
- В настройках проекта включите автоматическое управление сертификатами

**Первый запуск на устройстве:**
- На iPhone: Настройки → Основные → Управление устройством → доверять разработчику

### Android

#### Запуск на эмуляторе

1. Запустите AVD через Android Studio AVD Manager
2. Выполните команду:

```bash
npm run android
```

или

```bash
npx expo run:android
```

#### Запуск на физическом устройстве

1. Включите режим разработчика: Настройки → О телефоне → 7 нажатий на "Номер сборки"
2. Включите отладку по USB: Настройки → Для разработчиков → Отладка по USB
3. Подключите устройство через USB
4. Проверьте подключение: `adb devices`
5. Запустите приложение:

```bash
npx expo run:android --device
```

#### Решение проблем Android

**Устройство не определяется:**
```bash
adb kill-server
adb start-server
adb devices
```

**Ошибка переменных окружения:**

Добавьте в `~/.bashrc` или `~/.zshrc`:

```bash
export ANDROID_HOME=$HOME/Library/Android/sdk  # macOS
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

**Ошибки Gradle:**
```bash
cd android
./gradlew clean
cd ..
```

## Использование

### Первый запуск

При первом запуске приложение запросит разрешения на использование камеры, микрофона и распознавания речи. Предоставьте все необходимые разрешения для корректной работы.

### Процесс работы

1. Нажмите на экран для создания фотографии
2. Произнесите вопрос после голосового запроса
3. Нажмите для остановки записи
4. Получите голосовой ответ от AI
5. Выберите продолжение диалога или создание нового фото

### Примеры запросов

- "Что изображено на фотографии?"
- "Какого цвета предмет?"
- "Что написано на упаковке?"
- "Сколько объектов на изображении?"
- "Опишите обстановку"

## Разработка

### Режим разработки

```bash
npm start
```

Команды Metro:
- `i` — запуск iOS симулятора
- `a` — запуск Android эмулятора

### Линтинг

```bash
npm run lint
```

### Структура проекта

```
yosight/
├── app/                    # Экраны приложения (Expo Router)
│   ├── (tabs)/
│   │   ├── index.tsx      # Главный экран
│   │   └── _layout.tsx    # Layout вкладок
│   └── _layout.tsx        # Корневой layout
├── assets/                 # Ресурсы (изображения, иконки)
├── components/             # Переиспользуемые компоненты
├── config/
│   └── api.config.ts      # Конфигурация API
├── constants/
│   ├── prompts.ts         # Промпты для AI
│   └── theme.ts           # Тема приложения
├── hooks/                  # Кастомные хуки
├── services/
│   └── vision-api.ts      # API для работы с OpenRouter
├── types/
│   └── vision.ts          # TypeScript типы
├── app.json                # Конфигурация Expo
├── package.json            # Зависимости проекта
└── tsconfig.json           # Конфигурация TypeScript
```

## Стоимость использования

Приложение использует OpenRouter API с моделью GPT-4o-mini:

- Входные токены: $0.15 за 1M токенов
- Выходные токены: $0.60 за 1M токенов

Средняя стоимость одного запроса: $0.001-0.003

Приложение отображает стоимость последнего запроса и общую стоимость сессии.

## Оптимизация

Для снижения стоимости API запросов применяются следующие меры:

1. Изображения автоматически уменьшаются до 1280px (HD)
2. JPEG сжатие с качеством 60%
3. Системный промпт настроен на краткие ответы (1-2 предложения)
4. Ограничение выходных токенов до 300

Настройки можно изменить в файлах:
- `services/vision-api.ts` — параметры изображения
- `config/api.config.ts` — максимальное количество токенов
- `constants/prompts.ts` — системный промпт

## Сборка для продакшена

### iOS (App Store)

#### Через Xcode

1. Откройте `ios/yosight.xcworkspace` в Xcode
2. Выберите Generic iOS Device
3. Product → Archive
4. Следуйте инструкциям для загрузки в App Store Connect

#### Через EAS Build

```bash
npm install -g eas-cli
eas build --platform ios
```

### Android (Google Play)

#### Создание keystore

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore my-release-key.keystore \
  -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

#### Конфигурация Gradle

Создайте `android/gradle.properties`:

```properties
MYAPP_RELEASE_STORE_FILE=my-release-key.keystore
MYAPP_RELEASE_KEY_ALIAS=my-key-alias
MYAPP_RELEASE_STORE_PASSWORD=****
MYAPP_RELEASE_KEY_PASSWORD=****
```

#### Сборка

```bash
cd android
./gradlew bundleRelease  # AAB для Google Play
# или
./gradlew assembleRelease  # APK для прямой установки
```

#### Через EAS Build

```bash
eas build --platform android
```

## Безопасность

**ВАЖНО:**

1. Не коммитьте API ключи в репозиторий
2. Используйте переменные окружения для production
3. Добавьте `config/api.config.ts` в `.gitignore` при использовании реальных ключей

### Рекомендации для production

Для production-версии рекомендуется:
- Разработать backend API
- Хранить OpenRouter ключ на сервере
- Настроить rate limiting
- Реализовать систему мониторинга

## Лицензия

MIT License — свободное использование, модификация и распространение.

## Участие в разработке

Вклад в проект приветствуется. Процесс:

1. Fork репозитория
2. Создайте ветку (`git checkout -b feature/NewFeature`)
3. Commit изменений (`git commit -m 'Add NewFeature'`)
4. Push в ветку (`git push origin feature/NewFeature`)
5. Откройте Pull Request

## Сообщения об ошибках

При обнаружении ошибки:

1. Проверьте существующие Issues
2. Создайте новый Issue с описанием:
   - Шаги воспроизведения
   - Ожидаемое поведение
   - Фактическое поведение
   - Версия ОС и модель устройства
   - Логи консоли

## Контакты

Вопросы и предложения: создайте Issue в репозитории GitHub.
