# Foundation 07.2 · Семантические токены и темы

Fractal Weave подключён к четырём индексам Lore в ветке `design/fractal-weave`. Пилот «Нить архива» в основной рабочей копии просмотрен отдельно и учитывался как параллельная работа. Исходная ревизия — `3dc92339331faec609c139196d737b4a2ecfdac5`. Shamas получил тёплую светлую палитру, Manu — холодную светлую, Void и Madness остались тёмными. Первый SSR-ответ содержит тему, цвет Canvas и схему нативных элементов формы. Цвета CSS, SVG и Canvas берутся из общей палитры.

## Результаты

| Проверка | Результат |
| --- | --- |
| Production-сборка Nuxt | Пройдена, preset node-server |
| Production preview | 25/25 SSR, 8/8 браузерных сценариев |
| Контрольные снимки реального сайта | 64/64 |
| Браузерная матрица с проверкой фона, схемы, токенов, JS и переполнения | 64/64 |
| SSR с темами, без cookie, с `sepia` и с неизвестным значением | 33/33 |
| Сценарии взаимодействия в Chrome/158.0.8127.37 | 8/8 |
| Дымовые проверки маршрутов D&D, Pathfinder и соседних страниц Lore | 7/7 |
| Node-тесты токенов, Lore и поиска справочников | 10/10 |
| Сопоставленные по имени и размеру снимки Foundation 07.1 | 64/64 |

## Интерактивность

| Сценарий | Результат |
| --- | --- |
| Первичная отрисовка светлых тем с отключённым JavaScript | Пройдено |
| Выбор темы с клавиатуры, фокус, cookie и перезагрузка | Пройдено |
| Nuxt UI Search, фокус, результат и пустая выдача | Пройдено |
| Поиск и фильтрация глоссария, нативный range | Пройдено |
| Клавиатурный вход в историю и переход на страницу вне пилота | Пройдено |
| Canvas, статичный кадр и анимация | Пройдено |
| Кириллические глифы трёх локальных гарнитур | Пройдено |
| Переключение эпохи Осколков на 390 px | Пройдено |

Проверены реальные кнопки, меню темы, UModal, UInput, UButton закрытия, поисковые результаты, фильтры, переключатели и нативный range. Состояние загрузки связано с существующим NuxtLoadingIndicator. Для таблиц, отдельных выпадающих списков Nuxt UI, UTabs и ошибок загрузки в четырёх индексах нет самостоятельных сценариев. Их базовые цвета заданы маппингом `--ui-*`.

## WCAG 2.2 AA

Рассчитано 360 контрастных пар. Столбцы показывают минимальный коэффициент среди проверенных сочетаний. Мелкий текст проверяется от 4,5:1, крупный текст, видимый фокус и необходимые границы — от 3:1.

| Тема | Текст | Border Strong | Focus |
| --- | --- | --- | --- |
| void | 5.74 | 3.17 | 7.47 |
| shamas | 4.60 | 3.52 | 5.88 |
| manu | 4.64 | 3.22 | 5.79 |
| madness | 5.61 | 3.33 | 6.96 |

Исходный Muted для Manu затемнён до `#50657E`. В Shamas Accent Strong используется для текстовых акцентов. Проверка контраста охватывает основные непрозрачные роли. Сложные композиции поверх изображений и полный аудит с ассистивными технологиями требуют отдельного прогона.

## Сравнение с Foundation 07.1

В сравнении использованы 64 одноимённых кадра Foundation 07.1. Исходный аудит помечен как частичный. Принадлежность тогдашнего процесса на порту 3100 к этой ветке осталась неподтверждённой, а на части кадров присутствует панель Nuxt DevTools. Пары пригодны для просмотра компоновки и изменения палитр. Новые кадры получены с dev-сервера текущей ветки на порту 3100. Панель DevTools скрыта в браузере, который снимал кадры.

На Shamas и Manu видна смена холста, навигации, списка глоссария и рабочих поверхностей. На 768 px индекс глоссария теперь размещает обе колонки в ширине viewport. Void и Madness сохраняют тёмную тональность, с более читаемыми служебными подписями. Для визуальной проверки используются те же рисунки и геометрия плетений.

## Контрольные снимки

| Страница | Void | Shamas | Manu | Madness |
| --- | --- | --- | --- | --- |
| Lore | [390](screenshots/lore-void-390.png) · [768](screenshots/lore-void-768.png) · [1440](screenshots/lore-void-1440.png) · [1920](screenshots/lore-void-1920.png) | [390](screenshots/lore-shamas-390.png) · [768](screenshots/lore-shamas-768.png) · [1440](screenshots/lore-shamas-1440.png) · [1920](screenshots/lore-shamas-1920.png) | [390](screenshots/lore-manu-390.png) · [768](screenshots/lore-manu-768.png) · [1440](screenshots/lore-manu-1440.png) · [1920](screenshots/lore-manu-1920.png) | [390](screenshots/lore-madness-390.png) · [768](screenshots/lore-madness-768.png) · [1440](screenshots/lore-madness-1440.png) · [1920](screenshots/lore-madness-1920.png) |
| История | [390](screenshots/lore-history-void-390.png) · [768](screenshots/lore-history-void-768.png) · [1440](screenshots/lore-history-void-1440.png) · [1920](screenshots/lore-history-void-1920.png) | [390](screenshots/lore-history-shamas-390.png) · [768](screenshots/lore-history-shamas-768.png) · [1440](screenshots/lore-history-shamas-1440.png) · [1920](screenshots/lore-history-shamas-1920.png) | [390](screenshots/lore-history-manu-390.png) · [768](screenshots/lore-history-manu-768.png) · [1440](screenshots/lore-history-manu-1440.png) · [1920](screenshots/lore-history-manu-1920.png) | [390](screenshots/lore-history-madness-390.png) · [768](screenshots/lore-history-madness-768.png) · [1440](screenshots/lore-history-madness-1440.png) · [1920](screenshots/lore-history-madness-1920.png) |
| Глоссарий | [390](screenshots/lore-glossary-void-390.png) · [768](screenshots/lore-glossary-void-768.png) · [1440](screenshots/lore-glossary-void-1440.png) · [1920](screenshots/lore-glossary-void-1920.png) | [390](screenshots/lore-glossary-shamas-390.png) · [768](screenshots/lore-glossary-shamas-768.png) · [1440](screenshots/lore-glossary-shamas-1440.png) · [1920](screenshots/lore-glossary-shamas-1920.png) | [390](screenshots/lore-glossary-manu-390.png) · [768](screenshots/lore-glossary-manu-768.png) · [1440](screenshots/lore-glossary-manu-1440.png) · [1920](screenshots/lore-glossary-manu-1920.png) | [390](screenshots/lore-glossary-madness-390.png) · [768](screenshots/lore-glossary-madness-768.png) · [1440](screenshots/lore-glossary-madness-1440.png) · [1920](screenshots/lore-glossary-madness-1920.png) |
| Осколки | [390](screenshots/lore-shards-void-390.png) · [768](screenshots/lore-shards-void-768.png) · [1440](screenshots/lore-shards-void-1440.png) · [1920](screenshots/lore-shards-void-1920.png) | [390](screenshots/lore-shards-shamas-390.png) · [768](screenshots/lore-shards-shamas-768.png) · [1440](screenshots/lore-shards-shamas-1440.png) · [1920](screenshots/lore-shards-shamas-1920.png) | [390](screenshots/lore-shards-manu-390.png) · [768](screenshots/lore-shards-manu-768.png) · [1440](screenshots/lore-shards-manu-1440.png) · [1920](screenshots/lore-shards-manu-1920.png) | [390](screenshots/lore-shards-madness-390.png) · [768](screenshots/lore-shards-madness-768.png) · [1440](screenshots/lore-shards-madness-1440.png) · [1920](screenshots/lore-shards-madness-1920.png) |

## Ограничения и замечания

- В отдельном аудите границ правил D&D скрипт сообщил о шести ссылках или полях внешних источников. Проверка Git подтвердила, что указанные скриптом входные файлы совпадают с исходной ревизией.
- Сборка содержит предупреждения зависимостей и о размере отдельных чанков. Прямая загрузка прежних гарнитур с Google Fonts может зависеть от сети на страницах вне пилота.
- Браузерная матрица выполнена в Chromium. Нативная визуальная приёмка в других браузерах и со скринридером остаётся за пределами этого прогона.

## Локальный коммит

Windows отклонила запись в служебный Git-каталог связанной рабочей копии на файле index.lock. Коммит с исходной базой 3dc9233 упакован в [Foundation-07.2.bundle](Foundation-07.2.bundle).
