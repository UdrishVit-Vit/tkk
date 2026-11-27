# Foundation 07.2 · Изменённые файлы

| Файл | Назначение |
| --- | --- |
| `app/data/fractalWeave.js` | Список маршрутов и одна палитра для CSS, метаданных, CSS-превью, SVG и Canvas. |
| `app/app.vue` | SSR-атрибуты темы и пилота, scheme, theme-color и прежние Google Fonts для остальных маршрутов. |
| `app/assets/css/main.css` | Импорты пилотных стилей и локальных шрифтов. |
| `app/assets/css/fractal-weave.css` | Семантические роли, масштаб, существующие компоненты Lore и мост к Nuxt UI. |
| `app/assets/css/fractal-fonts.css` | Объявления 16 кириллических и латинских WOFF2. |
| `app/components/HubPage.vue` | Цвета карты, область пилота, активация узлов с клавиатуры, возврат фокуса после оверлеев и SVG-атрибуты при гидратации. |
| `app/components/HubOverlays.vue` | Nuxt UI UModal, UInput и кнопка закрытия для поиска в Lore. Палитра и выбор темы в прежнем меню. |
| `app/components/LoreGlossaryPage.vue` | Переход фокуса при открытии и закрытии фильтров в пилотном индексе. |
| `app/components/LoreHistoryPage.vue` | Прокрутка к эпохе с учётом reduced-motion. |
| `app/composables/useKnotCanvas.js` | Цвета из палитры, статичный кадр при reduced-motion и реакция на изменение темы. |
| `nuxt.config.ts` | Локальные шрифты пилота обрабатываются явным CSS. Убран автоматический внешний download на этапе сборки Nuxt UI. |
| `public/fonts/fractal-weave/` | 16 файлов WOFF2 и 3 текста OFL 1.1. |
| `scripts/test-fractal-weave.mjs` | Проверки ограничения маршрутов, контраста и согласованности CSS и JS. |
| `DESIGN.md` | Дополнен разделом о реализованной архитектуре Foundation 07.2. |
| `reports/foundation-07/07.2-design-tokens/` | Сводка, справочник, результаты контраста и QA, контрольные снимки. |
