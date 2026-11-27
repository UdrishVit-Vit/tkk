# Foundation 07.3 · Graphic Identity

В четырёх индексах Lore подключён декоративный слой на семантических токенах 07.2. Главный узел и печати «Истории», «Глоссария» и «Осколков» используются как маски водяных знаков. Исходные файлы знаков и компоненты с геометрией сверены с `527b9ed`.

| Тема | Фактура | Выражение |
| --- | --- | --- |
| Void | Графитовая ткань | Тонкая сетка и мягкий акцентный свет. |
| Shamas | Волокнистая бумага | Тёплое зерно и светлое поле. |
| Manu | Светлый камень | Мягкие диагональные прожилки. |
| Madness | Аметистовая штриховка | Диагональный растр и фиолетовые световые пятна. |

Фактуры находятся на канве. Карточки, поля и управляющие элементы наследуют поверхности 07.2. Водяные знаки не перехватывают ввод. Декоративные слои выключаются при печати и в системном режиме принудительных цветов.

## Проверка

| Набор | Результат |
| --- | --- |
| Снимки в Chromium при 390 и 1440 px | 32/32 |
| SSR-проверки темы, фона и области пилота | 33/33 |
| Браузерные сценарии | 8/8 |
| Дымовые проверки соседних маршрутов Lore, D&D и Pathfinder | 7/7 |
| Node-тесты | 10/10 |

Для приглушённого текста оценено наложение максимальных плотностей художественных слоёв на канве. Это расчёт сочетаний, а не замер контраста всех пикселей страницы.

| Void | Shamas | Manu | Madness |
| --- | --- | --- | --- |
| 7.46:1 | 4.62:1 | 4.63:1 | 5.67:1 |

Проверка проведена на Nuxt dev-сервере. Production-сборка 07.2 остаётся базой предыдущего прогона.

## Снимки

| Страница | Void | Shamas | Manu | Madness |
| --- | --- | --- | --- | --- |
| Lore | [390](screenshots/lore-void-390.png) · [1440](screenshots/lore-void-1440.png) | [390](screenshots/lore-shamas-390.png) · [1440](screenshots/lore-shamas-1440.png) | [390](screenshots/lore-manu-390.png) · [1440](screenshots/lore-manu-1440.png) | [390](screenshots/lore-madness-390.png) · [1440](screenshots/lore-madness-1440.png) |
| История | [390](screenshots/lore-history-void-390.png) · [1440](screenshots/lore-history-void-1440.png) | [390](screenshots/lore-history-shamas-390.png) · [1440](screenshots/lore-history-shamas-1440.png) | [390](screenshots/lore-history-manu-390.png) · [1440](screenshots/lore-history-manu-1440.png) | [390](screenshots/lore-history-madness-390.png) · [1440](screenshots/lore-history-madness-1440.png) |
| Глоссарий | [390](screenshots/lore-glossary-void-390.png) · [1440](screenshots/lore-glossary-void-1440.png) | [390](screenshots/lore-glossary-shamas-390.png) · [1440](screenshots/lore-glossary-shamas-1440.png) | [390](screenshots/lore-glossary-manu-390.png) · [1440](screenshots/lore-glossary-manu-1440.png) | [390](screenshots/lore-glossary-madness-390.png) · [1440](screenshots/lore-glossary-madness-1440.png) |
| Осколки | [390](screenshots/lore-shards-void-390.png) · [1440](screenshots/lore-shards-void-1440.png) | [390](screenshots/lore-shards-shamas-390.png) · [1440](screenshots/lore-shards-shamas-1440.png) | [390](screenshots/lore-shards-manu-390.png) · [1440](screenshots/lore-shards-manu-1440.png) | [390](screenshots/lore-shards-madness-390.png) · [1440](screenshots/lore-shards-madness-1440.png) |

Для сравнения доступны кадры 07.2 той же ширины.

- Шамас, «Нить Башни Мафраш» · [07.2](../07.2-design-tokens/screenshots/lore-history-shamas-1440.png) · [07.3](screenshots/lore-history-shamas-1440.png)
- Ману, карта Lore · [07.2](../07.2-design-tokens/screenshots/lore-manu-1440.png) · [07.3](screenshots/lore-manu-1440.png)
