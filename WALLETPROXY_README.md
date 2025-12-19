# walletProxy File

## Русская версия / Russian Version

### Формат
```
приватныйключ|ip:port:login:pass
```

### Примеры
```
0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef|192.168.1.1:8080:user1:pass1
0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890|192.168.1.2:8080:user2:pass2

# Комментарии начинаются с #
# Пустые строки игнорируются
```

### Параметры
- **приватныйключ** - hex формат (64 символа), с `0x` или без
- **ip** - IP адрес прокси
- **port** - порт прокси
- **login** - логин для прокси
- **pass** - пароль для прокси

### Важно
- Каждая строка = один кошелек с прокси
- Строки с `#` и пустые строки игнорируются
- Неверный формат строки = пропуск с предупреждением
- Файл содержит чувствительные данные - защитите от доступа

---

## English Version

### Format
```
privatekey|ip:port:login:pass
```

### Examples
```
0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef|192.168.1.1:8080:user1:pass1
0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890|192.168.1.2:8080:user2:pass2

# Comments start with #
# Empty lines are ignored
```

### Parameters
- **privatekey** - hex format (64 characters), with or without `0x` prefix
- **ip** - proxy IP address
- **port** - proxy port
- **login** - proxy login
- **pass** - proxy password

### Important
- Each line = one wallet with proxy
- Lines starting with `#` and empty lines are ignored
- Invalid format line = skipped with warning
- File contains sensitive data - protect from unauthorized access
