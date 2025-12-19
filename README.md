# Movement Parthenon Daily

Automated daily task execution tool for Movement Network. Performs transactions across different platforms with multi-wallet support and proxy integration.

## Features

### Transaction Types
- **Mosaic DEX Swaps**: Automated token swaps on Mosaic DEX with configurable swap percentage
- **Interest Protocol Claims**: Automated pool reward claims from Interest Protocol pools

### Multi-Wallet Support
- Unlimited wallet support with individual proxy servers per wallet
- Secure wallet management via `walletProxy` file
- Automatic wallet processing with configurable delays between wallets

### Configuration & Customization
- **Flexible Delays**: Fixed or random delay ranges (e.g., `[10, 30]` seconds)
- **Task Randomization**: Optional random execution order for tasks
- **Retry Mechanism**: Configurable retry attempts for failed transactions
- **Task Control**: Enable/disable individual tasks independently
- **Operation Counts**: Set multiple swaps/claims per wallet

### User Interface
- Interactive command-line menu with ASCII art logo
- Balance checking for all wallets (human-readable format)
- Task execution with real-time status updates
- Clean console output (SDK messages filtered)

### Network & Security
- Movement Network mainnet integration
- Proxy support for enhanced privacy and security
- Automatic private key formatting (AIP-80 standard)

### Upcoming Features
- **Daily Check-in**: Automated daily check-in functionality
- **Task Verification**: Automatic verification of completed tasks on Parthenon website

## Quick Start

1. **Install Node.js** (if not already installed):
   - Download and install Node.js from [https://nodejs.org/en/download](https://nodejs.org/en/download)
   - Recommended: LTS version (v24.12.0 or later)
   - Verify installation: `node --version`

2. Install dependencies:
   ```bash
   npm install @aptos-labs/ts-sdk undici
   ```

3. Configure `config.json` with your settings

4. Add wallets and proxies to `walletProxy` file:
   ```
   privatekey|ip:port:login:pass
   ```

5. Run the software:
   ```bash
   node index.mjs
   ```

## Configuration

See `CONFIG_README.md` for detailed configuration options.

## Requirements

- Node.js
- Movement Network wallets with MOVE tokens
- Proxy servers (optional but recommended)

---

# Movement Parthenon Daily

Инструмент для автоматизации ежедневных задач в сети Movement Network. Выполняет транзакции на разных платформах с поддержкой нескольких кошельков и интеграцией прокси.

## Возможности

### Типы транзакций
- **Свапы на Mosaic DEX**: Автоматические обмены токенов на Mosaic DEX с настраиваемым процентом
- **Клейм ревардов Interest Protocol**: Автоматический клейм наград из пулов Interest Protocol

### Поддержка нескольких кошельков
- Неограниченное количество кошельков с индивидуальными прокси-серверами
- Безопасное управление кошельками через файл `walletProxy`
- Автоматическая обработка кошельков с настраиваемыми задержками

### Настройка и кастомизация
- **Гибкие задержки**: Фиксированные или случайные диапазоны (например, `[10, 30]` секунд)
- **Рандомизация заданий**: Опциональный случайный порядок выполнения задач
- **Механизм повторов**: Настраиваемое количество попыток при ошибках
- **Управление задачами**: Включение/выключение отдельных задач независимо
- **Количество операций**: Настройка нескольких свапов/клеймов на кошелек

### Пользовательский интерфейс
- Интерактивное меню командной строки с ASCII-логотипом
- Проверка балансов всех кошельков (читаемый формат)
- Выполнение задач с обновлением статуса в реальном времени
- Чистый вывод в консоль (фильтрация сообщений SDK)

### Сеть и безопасность
- Интеграция с mainnet Movement Network
- Поддержка прокси для повышения приватности и безопасности
- Автоматическое форматирование приватных ключей (стандарт AIP-80)

### Планируемые функции
- **Ежедневный чек-ин**: Автоматическая функция ежедневного чек-ина
- **Верификация заданий**: Автоматическая верификация выполненных заданий на сайте Parthenon

## Быстрый старт

1. **Установите Node.js** (если еще не установлен):
   - Скачайте и установите Node.js с [https://nodejs.org/en/download](https://nodejs.org/en/download)
   - Рекомендуется: LTS версия (v24.12.0 или новее)
   - Проверьте установку: `node --version`

2. Установите зависимости:
   ```bash
   npm install @aptos-labs/ts-sdk undici
   ```

3. Настройте `config.json` с вашими параметрами

4. Добавьте кошельки и прокси в файл `walletProxy`:
   ```
   privatekey|ip:port:login:pass
   ```

5. Запустите софт:
   ```bash
   node index.mjs
   ```

## Конфигурация

Подробные опции конфигурации см. в `CONFIG_README.md`.

## Требования

- Node.js
- Кошельки Movement Network с токенами MOVE
- Прокси-серверы (опционально, но рекомендуется)
