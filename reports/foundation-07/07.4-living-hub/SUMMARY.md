# Foundation 07.4 · Living Hub & Living Threads

Страница `/lore` получила многослойную радиальную композицию со всеми десятью исходными разделами и центральным плетением. На телефонах маршруты доступны в вертикальном списке с теми же эмблемами. Наведение и фокус выделяют нить выбранного раздела. При возвращении на карту виден предыдущий посещённый раздел.

Материалы Foundation 07.3 сохранены. Void использует графитовую ткань и движение к центру, Shamas — тёплую бумагу и восемь направлений от центра, Manu — холодное зеркальное движение на светлом камне, Madness — переменные изгибы в аметистовой штриховке. В светлых темах контраст усиливается у самих эмблем. Адреса берутся из действующей таблицы маршрутов, а Canvas обслуживается одним циклом с тематическими параметрами.

[Композиция и маршруты](SPATIAL-COMPOSITION.md) · [Движение и жизненный цикл](MOTION-SPECIFICATION.md) · [Изменённые файлы](CHANGED-FILES.md)

## Проверки

| Блок | Результат |
| --- | --- |
| Экраны `/lore` в Chromium | 16/16 при 390, 768, 1440 и 1920 px |
| Состояния при 1440 px | 16 кадров, четыре сценария прошли во всех темах |
| SSR, маршруты, ресурсы, Canvas, темы и настройки | 7/7 браузерных сценариев, включая сценарии состояний |
| Smoke-тесты существующих страниц | 13/13, в том числе История, Глоссарий, Осколки, D&D и Pathfinder |
| Node-тесты | 10/10 |
| Production-сборка и проверка запуска | Сборка прошла. На локальном запуске проверены SSR четырёх тем, hydration в Manu и шесть маршрутов. |

В матрице проверены адреса навигации, области нажатия от 44 px, подписи и горизонтальное переполнение, загрузка графики и уникальность SVG ID. В браузере проверены hydration, клавиатурный переход в Историю и возврат, смена темы и сохранение настроек, статичный режим, переключение видимости и перерисовка при DPR 1,5. Скрытие вкладки проверялось через событие visibilitychange и симуляцию `document.hidden`. При повторной проверке статичного режима Canvas останавливался во всех четырёх темах. Исходные файлы эмблем и таблица маршрутов совпадают с Git HEAD. Подробности в [QA-RESULTS.json](QA-RESULTS.json).

При ширине 390 px и высоте 530 px в Shamas и Manu доступны все десять ссылок, включая последнюю после прокрутки. Контраст основной подписи Истории на 1440 px составил 10,59:1 и 11,03:1 соответственно. На Осколках остались предупреждения Vue о свойствах SVG. Они зафиксированы и в отчётах 07.2 и 07.3.

## Canvas до и после

Chromium headless, Intel Family 6 Model 60, 1440×900, DPR 1, GPU отключён, одно окно наблюдения 2,4 с на тему. Ниже интервалы между отрисовками Canvas в миллисекундах. [CANVAS-PERFORMANCE.json](CANVAS-PERFORMANCE.json)

| Тема | Медиана до → после | p95 до → после | Максимум до → после |
| --- | --- | --- | --- |
| Void | 16,7 → 16,7 | 30,5 → 18,2 | 318,1 → 599,5 |
| Shamas | 27,2 → 16,8 | 43,1 → 18,2 | 78,0 → 498,9 |
| Manu | 25,0 → 16,8 | 33,5 → 18,3 | 369,5 → 438,0 |
| Madness | 25,7 → 16,8 | 40,9 → 18,1 | 317,3 → 500,4 |

Короткие выборки включают редкие длинные паузы. Измерение описывает частоту отрисовки Canvas в данной среде. Для следующей оптимизации полезен повтор на телефоне и в браузере с GPU с более длинными выборками и замером времени CPU. На физических мобильных устройствах и в других браузерах проверка в этом этапе не проводилась.

## Кадры и записи

| Тема | До, 1440 | 390 | 768 | 1440 | 1920 | Видео |
| --- | --- | --- | --- | --- | --- | --- |
| Void | [До](screenshots/before-void-1440.png) | [390](screenshots/lore-void-390.png) | [768](screenshots/lore-void-768.png) | [1440](screenshots/lore-void-1440.png) | [1920](screenshots/lore-void-1920.png) | [WebM](recordings/lore-void.webm) |
| Shamas | [До](screenshots/before-shamas-1440.png) | [390](screenshots/lore-shamas-390.png) | [768](screenshots/lore-shamas-768.png) | [1440](screenshots/lore-shamas-1440.png) | [1920](screenshots/lore-shamas-1920.png) | [WebM](recordings/lore-shamas.webm) |
| Manu | [До](screenshots/before-manu-1440.png) | [390](screenshots/lore-manu-390.png) | [768](screenshots/lore-manu-768.png) | [1440](screenshots/lore-manu-1440.png) | [1920](screenshots/lore-manu-1920.png) | [WebM](recordings/lore-manu.webm) |
| Madness | [До](screenshots/before-madness-1440.png) | [390](screenshots/lore-madness-390.png) | [768](screenshots/lore-madness-768.png) | [1440](screenshots/lore-madness-1440.png) | [1920](screenshots/lore-madness-1920.png) | [WebM](recordings/lore-madness.webm) |

| Тема, 1440 px | Idle | Наведение | Фокус | Reduced motion |
| --- | --- | --- | --- | --- |
| Void | [Idle](screenshots/void-1440-idle.png) | [Hover](screenshots/void-1440-hover.png) | [Focus](screenshots/void-1440-focus-visible.png) | [Static](screenshots/void-1440-reduced-motion.png) |
| Shamas | [Idle](screenshots/shamas-1440-idle.png) | [Hover](screenshots/shamas-1440-hover.png) | [Focus](screenshots/shamas-1440-focus-visible.png) | [Static](screenshots/shamas-1440-reduced-motion.png) |
| Manu | [Idle](screenshots/manu-1440-idle.png) | [Hover](screenshots/manu-1440-hover.png) | [Focus](screenshots/manu-1440-focus-visible.png) | [Static](screenshots/manu-1440-reduced-motion.png) |
| Madness | [Idle](screenshots/madness-1440-idle.png) | [Hover](screenshots/madness-1440-hover.png) | [Focus](screenshots/madness-1440-focus-visible.png) | [Static](screenshots/madness-1440-reduced-motion.png) |

Записи показывают живую страницу при 1440×900, уменьшенную до 960×600. Каждая длится около четырёх секунд. Частота кадров записей отличается от интервалов отрисовки Canvas.

## Git

Активная ветка `design/fractal-weave` была на `3dc92339331faec609c139196d737b4a2ecfdac5`. Изменения предыдущих Foundation присутствовали в рабочей копии. Windows отклонила создание `C:\Projects\ENOA\tkk\.git\worktrees\tkk-fractal-weave\index.lock` с ошибкой `EPERM`. Отдельный коммит 07.4 создан в локальном репозитории и доступен в [Foundation-07.4.bundle](Foundation-07.4.bundle) вместе с 07.2 и 07.3. Для чтения bundle требуется указанная базовая ревизия. HEAD рабочей ветки остался на исходной ревизии.
