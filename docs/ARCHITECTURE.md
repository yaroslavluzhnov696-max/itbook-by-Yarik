# Глава 2. Архитектура и БД

```mermaid
flowchart TD
  HTTP[Express и middleware] --> Routes[Routes: auth, rooms, bookings]
  Routes --> Service[Service: валидация и бизнес-правила]
  Service --> Repo[Repo: параметризованные SQL-запросы]
  Repo --> Shared[shared/db.js: пул соединений]
  Shared --> DB[PostgreSQL]
```

```mermaid
erDiagram
  users ||--o{ bookings : creates
  rooms ||--o{ bookings : contains
  users {
    int id PK
    text email UK
    text role
  }
  rooms {
    int id PK
    text name
    int capacity
    int floor
    boolean is_active
  }
  bookings {
    int id PK
    int user_id FK
    int room_id FK
    date booking_date
    smallint slot
    text status
  }
```

`uq_active_slot` — частичный уникальный индекс по `(room_id, booking_date, slot)` для `status = 'active'`. Отменённые записи остаются в БД, но не занимают слот.

Все маршруты ниже требуют Bearer JWT (иначе `401`).

| Метод и путь | Результат | Ошибки |
|---|---|---|
| `GET /api/rooms/:id/slots?date=YYYY-MM-DD` | `200`, 12 элементов `{slot,label,status,isMine}` | `400` неверная дата или ID, `404` нет активной комнаты |
| `POST /api/bookings` | `201`, запись по `{roomId,date,slot,purpose}` | `400` валидация, `404` нет активной комнаты, `409` слот занят |
| `GET /api/bookings/my?status=` | `200`, собственные брони с `roomName`; статус можно не передавать | `400` недопустимый статус |
| `POST /api/bookings/:id/cancel` | `200`, бронь со статусом `cancelled` | `400` неверный ID или повторная отмена, `403` нет права на отмену, `404` нет брони |
| `GET /api/bookings?date=&roomId=` | `200`, список с `roomName` и `userName`, оба фильтра необязательны | `400` неверный фильтр, `403` не администратор |

Алгоритм создания: проверить ID, календарную дату и окно, час и назначение → отклонить начавшийся слот → найти активную комнату → проверить занятость → выполнить `INSERT` → преобразовать `23505` в `409 SLOT_TAKEN`.

Репозиторий: `findActiveByRoomDate` возвращает пары слота и пользователя; `existsActive` — флаг занятости; `insert` — новую бронь; `findByUser` — список пользователя с именами комнат; `findById` — запись или `null`; `setStatus` — обновлённую запись; `findAllWithNames` — список для администратора с именами пользователей и комнат.
