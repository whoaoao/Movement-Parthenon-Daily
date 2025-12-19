# config.json Configuration

## Русская версия / Russian Version

### Структура
```json
{
  "randomize_order": false,
  "global_delay_seconds": [10, 30],
  "wallet_delay_seconds": [10, 30],
  "mosaic": {
    "enabled": true,
    "swap_percent": 1,
    "swap_count": 1,
    "delay_seconds": [5, 15],
    "retry_count": 3
  },
  "interest_protocol": {
    "enabled": true,
    "claim_count": 1,
    "delay_seconds": [5, 15],
    "retry_count": 3
  }
}
```

### Параметры

**Глобальные:**
- `randomize_order` (boolean) - случайный порядок заданий: `true`/`false`
- `global_delay_seconds` (number/array) - задержка между заданиями: `10` или `[10, 30]`
- `wallet_delay_seconds` (number/array) - задержка между кошельками: `15` или `[10, 30]`

**Mosaic:**
- `enabled` (boolean) - включить/выключить
- `swap_percent` (number) - процент от баланса для свапа: `1` = 1%
- `swap_count` (number) - количество операций: `1`, `5`, etc.
- `delay_seconds` (number/array) - задержка между операциями: `5` или `[5, 15]`
- `retry_count` (number) - количество попыток при ошибке: `3` = 3 попытки

**Interest Protocol:**
- `enabled` (boolean) - включить/выключить
- `claim_count` (number) - количество операций: `1`, `3`, etc.
- `delay_seconds` (number/array) - задержка между операциями: `5` или `[5, 15]`
- `retry_count` (number) - количество попыток при ошибке: `3` = 3 попытки

### Примеры
```json
// Только Mosaic
{
  "randomize_order": false,
  "global_delay_seconds": 10,
  "wallet_delay_seconds": [10, 30],
  "mosaic": { "enabled": true, "swap_percent": 1, "swap_count": 1, "delay_seconds": 5, "retry_count": 3 },
  "interest_protocol": { "enabled": false, "claim_count": 1, "delay_seconds": 5, "retry_count": 3 }
}

// Оба задания со случайными задержками
{
  "randomize_order": true,
  "global_delay_seconds": [10, 30],
  "wallet_delay_seconds": [10, 30],
  "mosaic": { "enabled": true, "swap_percent": 2, "swap_count": 2, "delay_seconds": [5, 15], "retry_count": 3 },
  "interest_protocol": { "enabled": true, "claim_count": 2, "delay_seconds": [5, 15], "retry_count": 3 }
}
```

---

## English Version

### Structure
```json
{
  "randomize_order": false,
  "global_delay_seconds": [10, 30],
  "wallet_delay_seconds": [10, 30],
  "mosaic": {
    "enabled": true,
    "swap_percent": 1,
    "swap_count": 1,
    "delay_seconds": [5, 15],
    "retry_count": 3
  },
  "interest_protocol": {
    "enabled": true,
    "claim_count": 1,
    "delay_seconds": [5, 15],
    "retry_count": 3
  }
}
```

### Parameters

**Global:**
- `randomize_order` (boolean) - random task order: `true`/`false`
- `global_delay_seconds` (number/array) - delay between tasks: `10` or `[10, 30]`
- `wallet_delay_seconds` (number/array) - delay between wallets: `15` or `[10, 30]`

**Mosaic:**
- `enabled` (boolean) - enable/disable
- `swap_percent` (number) - percentage of balance for swap: `1` = 1%
- `swap_count` (number) - number of operations: `1`, `5`, etc.
- `delay_seconds` (number/array) - delay between operations: `5` or `[5, 15]`
- `retry_count` (number) - number of retry attempts on error: `3` = 3 attempts

**Interest Protocol:**
- `enabled` (boolean) - enable/disable
- `claim_count` (number) - number of operations: `1`, `3`, etc.
- `delay_seconds` (number/array) - delay between operations: `5` or `[5, 15]`
- `retry_count` (number) - number of retry attempts on error: `3` = 3 attempts

### Examples
```json
// Mosaic only
{
  "randomize_order": false,
  "global_delay_seconds": 10,
  "wallet_delay_seconds": [10, 30],
  "mosaic": { "enabled": true, "swap_percent": 1, "swap_count": 1, "delay_seconds": 5, "retry_count": 3 },
  "interest_protocol": { "enabled": false, "claim_count": 1, "delay_seconds": 5, "retry_count": 3 }
}

// Both tasks with random delays
{
  "randomize_order": true,
  "global_delay_seconds": [10, 30],
  "wallet_delay_seconds": [10, 30],
  "mosaic": { "enabled": true, "swap_percent": 2, "swap_count": 2, "delay_seconds": [5, 15], "retry_count": 3 },
  "interest_protocol": { "enabled": true, "claim_count": 2, "delay_seconds": [5, 15], "retry_count": 3 }
}
```
