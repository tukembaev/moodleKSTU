# ТЗ: экраны LMS в мобильном приложении

Макеты лежат в этой же папке `design/`. Верстка и состояния — из HTML. Данные — из API ниже.

Авторизацию не делать. Вход, Google, refresh, выход и хранение токена уже есть. Все запросы LMS слать тем же клиентом, что и остальное приложение: `Authorization: Bearer <access>`.

Роль брать из текущей сессии, экран выбора профиля не добавлять.

- студент — блоки с классом `only-student`
- преподаватель (`employee`) — блоки с классом `only-teacher`

`index.html` не реализовывать.

База клиента уже `https://uadmin.kstu.kg`. Префиксы:

| Сервис | Префикс |
|---|---|
| Курсы, темы, сдачи, лента | `/educations/api/v1/edu/` |
| Замечания, чат темы, поиск | `/educations/api/` |
| Список курсов, приглашение, LMS-профиль | `/educations/api/v1/users/` |
| Уведомления LMS | `/edu-service/` |

Это не уведомления UNET (`/notifications/`). Для этих экранов их не использовать.

Цвет точки курса на клиенте, с бэка его нет. Палитра по порядку курса: `#0ea5e9`, `#10b981`, `#f59e0b`, `#8b5cf6`, `#f43f5e`, `#14b8a6`, `#6366f1`, `#eab308`.

Короткие типы тем `type_less`:

| Код | Подпись |
|---|---|
| `lc` | Лк |
| `pr` | Пр |
| `lb` | Лб |
| `srs` | СРС |
| `rgz` | РГЗ |
| `test` | Тест |
| `md` | Мд |
| `sb` | Сил |
| `wp` | РП |
| `gl` | Гл |
| `lit` | Лит |
| `other` | Другое |

Оценка темы `grading_mode`: `points` (баллы), `pass_fail` (зачёт / незачёт), `none` (без сдачи, только чтение).

Тест на телефоне не проходить. В списках показывать бейдж «ПК» и не открывать прохождение.

Нижние вкладки: `today.html`, `courses.html`, `notifications.html`, `menu.html`.

---

## today.html — Сегодня

Один запрос на весь экран.

`GET /educations/api/v1/edu/today/`

Вход: нет.

Выход:

```json
{
  "role": "student",
  "courses": [{ "id": "uuid", "title": "Python" }],
  "items": [{
    "id": "uuid темы",
    "courseId": "uuid",
    "title": "Нормализация таблиц",
    "kind": "theme",
    "typeLess": "lb",
    "opening": "2026-11-11T00:00:00Z",
    "deadline": "2026-11-18T00:00:00Z",
    "studentState": "todo",
    "submittedAt": null
  }],
  "reviews": [{
    "id": "uuid сдачи",
    "courseId": "uuid",
    "themeId": "uuid",
    "kind": "theme",
    "typeLess": "lb",
    "themeTitle": "Циклы",
    "courseTitle": "Python",
    "deadline": "2026-11-06T00:00:00Z",
    "studentName": "Бектур Тельманов",
    "submittedAt": "2026-11-02T09:14:00Z"
  }],
  "announcements": [{
    "id": "uuid",
    "courseId": "uuid",
    "author": "Нурбеков Б.",
    "text": "Завтра пары не будет",
    "createdAt": "2026-11-10T14:43:00Z",
    "pinned": true
  }]
}
```

`kind`: `theme` или `test`. `studentState`: `todo` или `waiting`, у преподавателя `null`. Лекции (`typeLess = lc`) в очереди студента не показывать.

Чипы «Все курсы / Python / …» — это `courses`. Фильтр локальный, отдельного API нет.

Календарь строится из `items`: точка в день `opening`, подсветка от `opening` до `deadline`. Тап по дню показывает темы, у которых этот день внутри диапазона. Подпись дня: «Открывается {дата}».

Очередь студента считается на клиенте из `items` со `studentState`:

| Секция | Условие |
|---|---|
| Просрочено | `todo`, дедлайн раньше сегодня |
| Сделать сейчас | `todo`, уже открыто, дедлайн сегодня или позже, либо дедлайна нет |
| Откроется в ближайшие 7 дней | `todo`, `opening` в ближайшие 7 дней |
| На проверке | `studentState = waiting` |

Дальше 7 дней в списке не показывать. Пусто: «Сейчас нечего сдавать».

`kind = test` в очереди не ссылка, бейдж «ПК». Остальные ведут на `theme.html` с `themeId`.

Преподаватель: секция «Сдали работу» = `reviews`. Если `submittedAt` позже конца дня `deadline` — бейдж «После срока». Тест — бейдж «ПК», без перехода. Остальные открывают `theme.html` на вкладке «Студенты». Пусто: «Непроверенных работ нет».

Объявления — `announcements`, закреплённые сверху. Тап ведёт в `course.html` на вкладку «Лента».

Иконка поиска — `search.html`. Аватар — `menu.html`.

---

## courses.html — Мои курсы

Две вкладки, два запроса.

`GET /educations/api/v1/users/my-courses/` — активные.

`GET /educations/api/v1/users/my-courses/archive/` — архив.

Вход: нет.

Выход: массив курсов.

```json
{
  "id": "uuid",
  "discipline_name": "Программирование на Python",
  "organization_name": "Кафедра ПОКС",
  "archive": false,
  "course_points": 46,
  "max_points": 100,
  "count_stud": 48,
  "course_owner": [{
    "owner_name": "Нурбеков Б.",
    "avatar": "https://…",
    "position": "Преподаватель",
    "main": true
  }],
  "academic_performance": {
    "works_submitted": 7,
    "works_total": 12,
    "tests_submitted": 1,
    "tests_remaining": 1,
    "student_points": 46,
    "points_total": 100,
    "students_count": 48,
    "works_checked": 112,
    "average_score": 71
  }
}
```

Карточка студента:

- название `discipline_name`, кафедра `organization_name`
- кольцо: `student_points / points_total`, если пусто — `course_points / max_points`
- работы: `works_submitted / works_total`
- тесты: `tests_submitted / (tests_submitted + tests_remaining)`
- баллы: `student_points / points_total`
- преподаватель: `course_owner`, у кого `main: true`, иначе первый
- если есть просрочка по курсу, бейдж «N просрочено» (считать по темам курса, отдельного поля нет; если посчитать нечем — бейдж не показывать)

Карточка преподавателя:

- студенты: `students_count`, иначе `count_stud`
- проверено: `works_checked` (второе число в макете «112 / 140» с бэка целиком не приходит, показывать то, что есть: `works_checked`)
- средний балл: `average_score`, если нет — «—»
- если студентов 0: текст «Студентов пока нет — покажите QR на странице курса»

Архив: карточка без перехода в редактирование. Студенту: «Курс скрыт и больше недоступен». Преподавателю: «Архив только для просмотра. Вернуть курс можно на компьютере». Курс из архива не возвращать и не удалять.

Тап по активной карточке — `course.html` с `courseId`.

Пустой архив: «Нет курсов в архиве».

### Вступить по QR — только студент

Шторка `s-join`. Камера читает QR. Ссылка имеет вид:

`/course/{courseId}/{linkId}/invite`

Оба id — UUID. После разбора открыть `invite.html` с этими двумя id. Ручной ввод той же ссылки работает так же.

---

## invite.html — Приглашение

Показывать только студенту и только если в ссылке есть оба UUID.

Экран собирается из трёх запросов.

`GET /educations/api/v1/users/my-courses/`

Зачем: проверить, что студент уже в курсе (`id` совпал).

`GET /educations/api/v1/edu/modules/{courseId}/`

Зачем: название, архив, преподаватель.

Вход: `courseId` в пути.

Выход, нужные поля:

```json
{
  "id": "uuid",
  "discipline_name": "Программирование на Python",
  "organization_name": "Кафедра ПОКС",
  "archive": false,
  "count_stud": 48,
  "course_owner": [{ "owner_name": "Нурбеков Б.", "avatar": "https://…", "main": true }]
}
```

404 или нет `courseId`/`linkId` — состояние «Битая ссылка».

`archive === true` — состояние «Курс в архиве», кнопку вступления не показывать.

Курс есть в `my-courses` — состояние «Уже в курсе», кнопка ведёт в `course.html`.

Иначе состояние «Вступить».

`POST /educations/api/v1/users/registration-course/`

Вход:

```json
{ "course_id": "uuid", "link_id": "uuid" }
```

Выход: тело не используется. Успех — тост «Заявка на вступление отправлена» и переход в «Мои курсы».

Если бэк отвечает, что пользователь уже в курсе — показать состояние «Уже в курсе», не тост ошибки как единственный результат.

---

## course.html — Курс

Шапка: `discipline_name`, преподаватель и кафедра.

`GET /educations/api/v1/edu/course-theme/{courseId}/`

Это список тем и шапка курса. Вход: `courseId`.

Выход:

```json
{
  "id": "uuid",
  "discipline_name": "Программирование на Python",
  "organization_name": "Кафедра ПОКС",
  "description": "…",
  "audience": "…",
  "requirements": "…",
  "archive": false,
  "course_points": 46,
  "max_points": 100,
  "count_stud": 48,
  "course_owner": [{ "owner_name": "Нурбеков Б.", "position": "Преподаватель", "avatar": "https://…", "main": true }],
  "detail": [{
    "id": "uuid темы",
    "title": "Лабораторная №2",
    "type_less": "lb",
    "week": "2",
    "max_points": 10,
    "deadline": "2026-11-10",
    "open_date": "2026-10-15",
    "opening_date": "2026-10-15",
    "locked": false,
    "status": false,
    "result": "8",
    "grading_mode": "points",
    "passed": null,
    "description": "…",
    "active_remarks_count": 2,
    "comment": null
  }]
}
```

Вкладки: Процесс, Лента, Материалы, Студенты (только преподаватель), Мои сдачи (только студент), О курсе.

### Процесс

Темы из `detail` группировать по `type_less` в порядке: силлабус `sb`, лекции `lc`, лабораторные `lb`, практика `pr`, СРС `srs`, РГЗ `rgz`, тесты `test`, остальное. Счётчик секции — число тем.

Студент, сводка сверху: баллы `course_points / max_points`, работы и тесты как на карточке курса. Если в темах `active_remarks_count > 0` — жёлтый баннер «N замечаний ждут ответа», тап на `remarks.html`.

Строка темы ведёт в `theme.html`. Тест — без перехода, бейдж «ПК». Закрытая тема (`locked` или `open_date` в будущем) — иконка замка.

Преподаватель: кнопка «Задание» открывает шторку новой темы.

`POST /educations/api/v1/edu/course-detail/`

Вход:

```json
{
  "course": "uuid курса",
  "title": "Лабораторная №4",
  "type_less": "lb",
  "description": "Лабораторная работа по теме",
  "grading_mode": "points",
  "max_points": 10,
  "locked": false,
  "opening_date": "2026-11-13T00:00:00",
  "deadline": "2026-11-20T00:00:00"
}
```

`grading_mode`: для `lc/pr/lb/srs/rgz` — `points` или `pass_fail`; для `md/sb/wp/gl/lit/other` — `none`, без баллов и дедлайна. `test` с телефона не создавать. `locked: true`, если открытие ещё не наступило или дедлайн уже прошёл.

Выход: созданная тема. После успеха обновить `course-theme`.

### Лента

`GET /educations/api/v1/edu/course-feed/{courseId}/?sort=desc&kind=all`

`sort`: `desc` или `asc` (шторка сортировки). `kind`: `all`, `announcement`, `materials`.

Выход:

```json
[{
  "id": "uuid",
  "kind": "announcement",
  "created_at": "2026-11-10T14:43:00Z",
  "author": { "full_name": "Нурбеков Б.", "avatar": "https://…" },
  "is_pinned": true,
  "can_manage": true,
  "text": "Завтра пары не будет",
  "material": null
}]
```

`kind` материала: `material_created`, `material_updated`, `material_replaced`, `material_deleted`. У материала поле `material.file_name` и `material.theme.id` / `title`. Тап по материалу открывает тему.

Объявление, только преподаватель и только если `can_manage`.

Создать: `POST /educations/api/v1/edu/course-announcements/{courseId}/`

```json
{ "text": "…", "is_pinned": false }
```

Изменить: `PATCH /educations/api/v1/edu/course-announcements/{courseId}/{announcementId}/`

```json
{ "text": "…", "is_pinned": true }
```

Удалить: `DELETE /educations/api/v1/edu/course-announcements/{courseId}/{announcementId}/`

Выход create/patch — объект объявления: `id`, `text`, `is_pinned`, `can_manage`, `created_at`, `author`.

### Материалы

`GET /educations/api/v1/edu/course-materials/{courseId}/`

Вход: необязательный query `search`.

Выход:

```json
[{
  "id": "uuid",
  "file_name": "Лекция 1.pdf",
  "file": "https://…",
  "theme": { "id": "uuid", "title": "Введение в Python" },
  "uploaded_at": "2026-11-02T18:20:00Z"
}]
```

Группировать по `theme.title`. «К теме» открывает `theme.html`. Файл открывать или скачивать по `file`.

### Студенты — только преподаватель

`GET /educations/api/v1/edu/table-performance/{courseId}/`

Выход:

```json
[{
  "id": 12015,
  "first_name": "Бектур",
  "last_name": "Тельманов",
  "middle_name": null,
  "avatar": "https://…",
  "group": "ПИ-1-25",
  "is_end": false,
  "max_points_course": 100,
  "themes": [{
    "id": "uuid",
    "title": "Лабораторная №2",
    "max_points": 10,
    "stud_points": 8,
    "grading_mode": "points",
    "passed": null,
    "comment": null,
    "due_date": "2026-11-10"
  }],
  "tests": [{
    "id": "uuid",
    "title": "Функции",
    "max_points": 10,
    "result": 7,
    "passed": true
  }]
}]
```

Поиск по ФИО локальный. Пустой курс: «Студентов пока нет».

Шторка успеваемости — этот же объект: сумма `stud_points` и `result` против `max_points_course`, список тем.

Удалить студента:

`DELETE /educations/api/v1/users/remove/{courseId}/{studentId}/`

`studentId` — числовой `id` из таблицы. Тело пустое. После успеха убрать строку.

### Мои сдачи — только студент

`GET /educations/api/v1/edu/my-submissions/{courseId}/`

Выход:

```json
{
  "course_id": "uuid",
  "discipline_name": "Python",
  "extra_points": [{ "id": "uuid", "points": 2, "reason": "Активность" }],
  "results": [{
    "theme_id": "uuid",
    "title": "Лабораторная №2",
    "type_less": "lb",
    "grading_mode": "points",
    "passed": null,
    "deadline": "2026-11-10",
    "status": "submitted",
    "points": 8,
    "max_points": 10,
    "comment": "Хорошо",
    "current_version": 2,
    "submitted_at": "2026-11-04T12:00:00Z"
  }]
}
```

`status`: `submitted`, `not_submitted`, `overdue`. Фильтр по `type_less` локальный. Строка открывает тему.

### О курсе

Отдельного запроса нет. Текст из `course-theme`: `description`, `audience`, `requirements`. На телефоне не редактировать.

### QR — только преподаватель

`GET /educations/api/v1/edu/course-link/{courseId}/`

Выход может быть строкой или объектом. Нужны `link` и `link_id`. 404 — ссылки нет.

Если нет:

`POST /educations/api/v1/edu/course-link/`

```json
{ "course_id": "uuid", "duration": null }
```

`duration`: `null` — без срока, либо ISO-8601: `P1D`, `P7D`, `P30D`.

Выход: `{ "link": "https://…/course/{courseId}/{linkId}/invite", "course_id": "…", "link_id": "…" }`.

QR кодирует `link`. Рядом кнопка «Скопировать».

Отозвать: `DELETE /educations/api/v1/edu/course-link/{courseId}/`.

---

## theme.html — Тема

Шапка и описание уже есть в `detail` курса. Если открыли тему не из курса, взять ту же `GET course-theme/{courseId}/` и найти тему по id. Поля шапки: `title`, `discipline_name`, `week`, `max_points`, `grading_mode`, `open_date`/`opening_date`, `deadline`, `description`, `locked`.

Если тема ещё не открыта — жёлтый баннер «Ещё недоступно», материалы и сдача недоступны.

Вкладки: Материалы, Мои файлы (студент) / Студенты (преподаватель), Чат, FAQ, Замечания (студент).

Режимы шапки: `points` — «до N баллов», `pass_fail` — «зачёт / незачёт», `none` — «без сдачи» и баннер «Файл отправлять не нужно». Вкладку сдачи при `none` скрыть.

### Материалы

`GET /educations/api/v1/edu/course-detail/{themeId}/`

Выход: массив материалов.

```json
[{
  "id": "uuid",
  "kind": "file",
  "file": "https://…",
  "file_name": "Блок-схема.png",
  "url": null,
  "url_name": null,
  "content": null,
  "description": "Схема ветвлений",
  "course_detail": "uuid темы"
}]
```

`kind`: `file`, `url`, `text`. Текст открывать в шторке (`content`). Файл — просмотр или скачивание. Ссылку открывать наружу.

Прочитано, когда студент открыл файл:

`POST /educations/api/v1/edu/is_read-file/`

```json
{ "file": "uuid файла" }
```

Преподаватель добавляет материал.

Файл или ссылка: `POST /educations/api/v1/edu/material/` как `multipart/form-data`.

| Поле | Значение |
|---|---|
| `course_detail` | uuid темы |
| `description` | подпись |
| `file` | один файл, если загружают файл |
| `url` | ссылка, если без файла |

Текст: `POST /educations/api/v1/edu/material/` JSON.

```json
{
  "course_detail": "uuid темы",
  "description": "Заголовок",
  "content": "Текст задания",
  "kind": "text"
}
```

Правка текста: `PATCH /educations/api/v1/edu/material/{id}/` с `{ "description", "content" }`.

Удалить: `DELETE /educations/api/v1/edu/material/{id}/`.

### Мои файлы — студент

`GET /educations/api/v1/edu/student-task-files/{themeId}/`

Выход: массив файлов студента.

```json
[{
  "id": "uuid",
  "file": "https://…",
  "file_names": "Отчёт.pdf",
  "created_at": "2026-11-04T12:00:00Z",
  "version": 2,
  "is_current": true,
  "can_delete": true,
  "can_resubmit": true,
  "submission_id": "uuid"
}]
```

Сдать: `POST /educations/api/v1/edu/answer-task/` `multipart/form-data`.

| Поле | Значение |
|---|---|
| `task` | uuid темы |
| `list_files[0]` | файл |

Один файл за отправку, как в макете. Пока `can_resubmit` не true и сдача уже есть — кнопку скрыть. Удалить свой файл, если `can_delete`: `DELETE /educations/api/v1/edu/student-task-files/{fileId}/`.

Оценка приходит не из этого списка, а из темы: `result` / `passed` и `comment`.

### Студенты — преподаватель

`GET /educations/api/v1/edu/answer-task/{themeId}/`

Выход:

```json
[{
  "user_id": 12015,
  "fullname": "Бектур Тельманов",
  "first_name": "Бектур",
  "last_name": "Тельманов",
  "avatar": "https://…",
  "group": "ПИ-1-25",
  "locked": false,
  "max_points": 10,
  "points": 8,
  "passed": null,
  "grading_mode": "points",
  "comment": "Хорошо",
  "status": true,
  "remarks": 1,
  "pending_remarks": 1,
  "files": [{ "id": "uuid", "file": "https://…", "file_names": "Отчёт.pdf", "version": 1, "is_current": true }],
  "submissions": [{
    "id": "uuid",
    "version": 1,
    "is_current": true,
    "created_at": "2026-11-04T12:00:00Z",
    "files": []
  }]
}]
```

Поиск по имени локальный. Не сдавшие тоже в этом списке: пустой `files`.

Шторка оценки.

`POST /educations/api/v1/edu/scoring/`

Баллы:

```json
{ "answer": "uuid записи студента из answer-task (поле id)", "points": 8, "comment": "Хорошо" }
```

Зачёт:

```json
{ "answer": "uuid", "passed": true, "comment": null }
```

`passed: false` — незачёт. `points` не слать вместе с `passed`. Выход не обязателен, после успеха обновить список.

Замечание из карточки студента создаётся запросом из `remark-chat.html` (`theme_id` + `student_id`).

### Чат

`GET /educations/api/v1/chats/discussion/{themeId}/`

Выход:

```json
[{
  "id": "uuid",
  "text": "Когда дедлайн?",
  "created_at": "2026-11-10T09:00:00Z",
  "likes": 2,
  "user": { "user_id": 15, "name": "Айгерим", "avatar": "https://…" },
  "replies": [{ "id": "uuid", "text": "До пятницы", "user": { "user_id": 3, "name": "Нурбеков Б.", "avatar": "" }, "created_at": "…" }]
}]
```

Написать: `POST /educations/api/v1/chats/discussion/`

```json
{ "theme": "uuid темы", "text": "…" }
```

Ответить: `POST /educations/api/v1/chats/discussion/reply/`

```json
{ "comment_id": "uuid", "text": "…" }
```

Лайк: `POST /educations/api/v1/chats/discussion/like/`

```json
{ "comment_id": "uuid" }
```

### FAQ

`GET /educations/api/v1/edu/faq/{themeId}/`

```json
[{ "id": "uuid", "question": "Какой формат?", "answer": "PDF", "theme": "uuid" }]
```

Добавить может преподаватель: `POST /educations/api/v1/edu/faq/`

```json
{ "theme": "uuid", "question": "…", "answer": "…" }
```

### Замечания на теме — студент

`GET /educations/api/v1/remarks/theme/{themeId}/`

Выход — массив замечаний, схема в `remarks.html`. Бейдж вкладки — число неархивных. Тап открывает `remark-chat.html`.

---

## remarks.html — Замечания

`GET /educations/api/v1/remarks/?type=actual`

`GET /educations/api/v1/remarks/?type=archive`

`type`: `actual` или `archive`.

Выход:

```json
[{
  "id": "uuid",
  "title": "Оформите отчёт по шаблону",
  "status": "pending",
  "course_id": "uuid",
  "course_name": "Python",
  "theme_id": "uuid",
  "theme_title": "Лабораторная №2",
  "student_id": 12015,
  "student_name": "Бектур Тельманов",
  "student_avatar": "https://…",
  "student_group": "ПИ-1-25",
  "teacher_id": 3,
  "teacher_name": "Нурбеков Б.",
  "teacher_avatar": "https://…",
  "messages_count": 2,
  "last_message": "Нет титульного листа",
  "submission_id": "uuid",
  "submission_version": 1,
  "created_at": "2026-11-10T19:02:00Z",
  "updated_at": "2026-11-11T09:14:00Z",
  "messages": []
}]
```

`status`:

| Значение | Студент | Преподаватель |
|---|---|---|
| `pending` | Ожидает ответа | Ожидает ответа |
| `responded` | На проверке | На проверке |
| `rejected` | Требует исправления | На исправлении |
| `approved` | Одобрено, это архив | Одобрено |

Четыре цифры сверху считать на клиенте: `pending`, `responded`, `rejected`, и длина архива. Отдельного API счётчиков нет.

Преподаватель, текущие: группировать по `student_id`, вторичная строка `{course_name} · {theme_title}`, бейдж по самому острому статусу. Поиск по имени локальный.

Студент: карточка = одно замечание. Фильтры статусов локальные. «К файлу» — есть `submission_id`. «Текстовые» — `submission_id` пустой.

Архив: `type=archive` или статус `approved`. Пусто: «Архив пуст».

Тап — `remark-chat.html` с `id`.

Бейдж «2» в `menu.html` — число `actual`, где статус не `approved`.

---

## remark-chat.html — Одно замечание

`GET /educations/api/v1/remarks/{id}/`

Выход — тот же объект, но с `messages`:

```json
{
  "id": "uuid",
  "title": "Оформите отчёт по шаблону",
  "status": "pending",
  "theme_title": "Лабораторная №2",
  "submission_version": 1,
  "messages": [{
    "id": "uuid",
    "sender_id": 3,
    "sender_name": "Нурбеков Б.",
    "sender_avatar": "https://…",
    "sender_role": "teacher",
    "message": "Нет титульного листа и выводов",
    "created_at": "2026-11-10T19:02:00Z"
  }]
}
```

`sender_role`: `teacher` или `student`. Свои сообщения — пузырь справа.

Написать: `POST /educations/api/v1/remarks/{id}/messages/`

```json
{ "message": "Переделал титульный" }
```

Выход — одно сообщение той же формы. Вложений у API нет: кнопка скрепки в макете ничего не отправляет, файл сдаётся в теме.

Смена статуса, преподаватель: `PATCH /educations/api/v1/remarks/{id}/status/`

```json
{ "status": "approved" }
```

Одобрить — `approved`, тост «Замечание одобрено и ушло в архив». Отклонить — сначала `rejected`. Текст причины из шторки отправить отдельным сообщением `messages`, затем статус. Статус `responded` ставит бэк, когда ответил студент; с клиента его не слать.

Создать замечание (из карточки студента в теме), преподаватель:

`POST /educations/api/v1/remarks/`

```json
{
  "theme_id": "uuid",
  "student_id": 12015,
  "title": "Оформите отчёт",
  "message": "Нет титульного листа",
  "submission_id": "uuid текущей сдачи или не передавать"
}
```

Выход — созданное замечание. Открыть его чат.

---

## notifications.html — Уведомления

Не путать с уведомлениями UNET.

`GET /edu-service/notifications/`

Выход:

```json
[{
  "id": "uuid",
  "type": "announcement",
  "text": "Нурбеков Б.: Завтра пары не будет",
  "link": "/courses/…",
  "status": false,
  "created_at": "2026-11-10T14:43:00Z",
  "sender_first_name": "Бакыт",
  "sender_last_name": "Нурбеков"
}]
```

`status: false` — непрочитано, точка справа. Заголовок «N новых» — число таких. Пусто: «У вас нет уведомлений».

Прочитать одно: `PATCH /edu-service/notifications/{id}/`

```json
{ "status": true }
```

«Прочитать все» — тот же PATCH по каждому непрочитанному. Общего метода нет.

Куда ведёт тап, по `type` и `link`, если в ссылке есть id:

| Смысл | Экран |
|---|---|
| объявление, материал курса | `course.html`, лента |
| сдача, оценка, материал темы | `theme.html` |
| замечание | `remark-chat.html` |

Если id вытащить нельзя — открыть список курсов, уведомление всё равно пометить прочитанным.

Бейдж на вкладке — число `status: false`.

---

## search.html — Поиск

Запрос от 2 символов.

`GET /educations/api/v1/global-search/?search={текст}`

Выход:

```json
{
  "courses": [{ "id": "uuid", "discipline_name": "Python", "organization_name": "ПОКС", "course_owner": [{ "owner_name": "Нурбеков Б." }] }],
  "study_tasks": [{
    "id": "uuid",
    "title": "Лабораторная №3",
    "type_less": "lb",
    "discipline_name": "Python",
    "max_points": 10,
    "deadline": "2026-11-06",
    "locked": false
  }],
  "employees": [{
    "user_id": 3,
    "first_name": "Бакыт",
    "last_name": "Нурбеков",
    "middle_name": "Асанович",
    "avatar": "https://…",
    "position": "Старший преподаватель",
    "is_employee": true
  }],
  "files": [{
    "id": "uuid",
    "file": "https://….pdf",
    "file_names": "Лекция 1. Введение.pdf",
    "resides": {
      "course": [{ "id": "uuid", "discipline_name": "Python" }],
      "theme": [{ "id": "uuid", "title": "Введение в Python" }]
    }
  }]
}
```

Секции: Курсы, Задания, Пользователи, Файлы. Пустую секцию скрыть.

- курс → `course.html`
- задание: если `type_less = test` — бейдж «ПК» без перехода, иначе `theme.html` (для темы нужен ещё `courseId`; если его нет в объекте, открыть курс по `discipline_name` нельзя — тогда строка без перехода)
- пользователь → `user.html` с `user_id`
- файл → скачать `file`, вторичная строка: курс и тема из `resides`

Пустой запрос — подсказка «Что можно найти»: курс, преподаватель, файл. Нет совпадений — «Ничего не найдено».

---

## user.html — Чужой профиль

Только просмотр. Редактирования нет.

`GET /users/api/v1/users/{userId}`

Это уже существующий users-сервис, не LMS. `userId` — id из поиска (`user_id` или uuid, что вернул поиск; если числовой id не открывается, не выдумывать второй запрос).

Выход, нужные поля:

```json
{
  "id": "uuid",
  "first_name": "Бакыт",
  "last_name": "Нурбеков",
  "middle_name": "Асанович",
  "email": "nurbekov@kstu.kg",
  "avatar_url": "https://…",
  "employee_profile": {
    "employments": [{ "position": "Старший преподаватель", "organization_name": "Кафедра ПОКС", "is_active": true }]
  }
}
```

Шапка: ФИО, должность и организация из активного `employments`. Почта — `email`.

Блок «О преподавателе»: telegram и bio в этом ответе нет. Если нужен текст «о себе», дополнительно `GET /educations/api/v1/users/user/{id}/`, где `{id}` — числовой LMS id. Если числового id нет, блок био не показывать, экран не ломать.

```json
{
  "id": 15,
  "bio": "Ведёт программирование",
  "telegram_username": "nurbekov",
  "position": "Старший преподаватель"
}
```

Telegram открывать как `https://t.me/{username}` без `@`.

Цифры «курсов / рейтинг / отзывов» в макете с отдельного API не приходят. Не подставлять нули. Блок скрыть.

Кнопка «Курсы преподавателя» ведёт в поиск по фамилии или в «Мои курсы», если этот человек уже в `course_owner` моих курсов. Отдельного списка чужих курсов нет.

---

## profile.html — Мой профиль

Экран своего профиля. Логин не трогать.

Основное уже есть в приложении.

`GET /users/api/v1/users/me`

Поля для макета:

```json
{
  "first_name": "Бакыт",
  "last_name": "Нурбеков",
  "middle_name": "Асанович",
  "username": "nurbekov",
  "email": "nurbekov@kstu.kg",
  "phone_number": "+996555123456",
  "avatar_url": "https://…",
  "gender": "M",
  "birth_date": "1988-03-12",
  "institute_name": "ИТ",
  "student_profile": {
    "group_name": "ПИм-1-25",
    "faculty": "Информационных технологий",
    "specialty": "Программная инженерия"
  },
  "employee_profile": {
    "employments": [{ "position": "Старший преподаватель", "organization_name": "ПОКС", "is_active": true }]
  }
}
```

`gender`: `M` — мужской, `F` — женский. Группа, факультет, специальность — только у студента, из `student_profile`. Институт — `institute_name`. Должность — активный `employments`. Эти поля только читать.

Telegram и «О себе» живут в LMS, не в `users/me`.

`GET /educations/api/v1/users/user/{lmsId}/`

`lmsId` — числовой id LMS-профиля. Если его в сессии нет, телефон и почту всё равно показать из `users/me`, а telegram/bio оставить пустыми до первого сохранения.

Сохранить шторку редактирования.

Телефон, если меняют его в users-сервисе (предпочтительно, метод уже есть):

`PATCH /users/api/v1/users/me`

```json
{ "phone_number": "+996555123456" }
```

Telegram и bio:

`PATCH /educations/api/v1/users/user/{lmsId}/` как `multipart/form-data`.

| Поле | Пример |
|---|---|
| `bio` | Веду курсы по программированию |
| `telegram_username` | nurbekov, без @ |
| `number_phone` | +996555123456 |

Успех — тост «Профиль сохранён».

Аватар уже реализован, новый способ не писать:

1. `POST /users/api/v1/users/me/avatar/upload-url?filename=avatar.jpg` → `{ "upload_url", "avatar_key" }`
2. `PUT` файла на `upload_url`
3. `POST /users/api/v1/users/me/avatar/confirm` с `{ "avatar_key" }` → `{ "avatar_url" }`

Тост «Аватар обновлён».

Пол, дату рождения, институт, группу, факультет и специальность в шторке не редактировать. Их нет в макете редактирования.

---

## menu.html — Профиль-меню

Отдельных API у пунктов меню нет.

Шапка — те же `GET /users/api/v1/users/me`: ФИО, почта, бейдж роли. Тап ведёт в `profile.html`.

Пункты:

- Мой профиль → `profile.html`
- Сегодня → `today.html`
- Мои курсы → `courses.html`
- Замечания → `remarks.html`, бейдж из `GET /educations/api/v1/remarks/?type=actual`
- Поиск → `search.html`

Язык (ru / ky / en) и тёмная тема — локальные настройки приложения, запроса нет.

«Сменить профиль» и «Выйти» не реализовывать заново. Если кнопки уже есть в текущем приложении — оставить их. Новых auth-запросов не добавлять.

---

## Что не переносить

- `index.html`: ПИН, пароль, Google, смена пароля, выбор профиля
- прохождение теста и создание теста
- возврат курса из архива, удаление курса, создание курса
- антиплагиат, нагрузка, банк вопросов, отчёты ВКР
- редактирование описания курса
- вложения в чат замечания

Пустые состояния из HTML показывать, когда массив пустой: нет курсов, нет сдач, нет замечаний, нет уведомлений, нет результатов поиска.
