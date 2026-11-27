# Foundation 07.2 · Справочник токенов

## Цвет и поверхности

| Роль | CSS | Void | Shamas | Manu | Madness |
| --- | --- | --- | --- | --- | --- |
| Canvas | `--theme-canvas` | #0B0C12 | #F3E4C6 | #F1F3F7 | #181329 |
| Surface | `--theme-surface` | #161923 | #FFF6E2 | #FFFFFF | #251E3B |
| Elevated | `--theme-elevated` | #292D39 | #E9D0A2 | #DCE3ED | #382C51 |
| Interactive | `--theme-interactive` | #1D202C | #FFFAEE | #F8FAFD | #2C2345 |
| Overlay | `--theme-overlay` | #222633 | #FFFAEF | #FCFDFF | #302645 |
| Text Primary | `--theme-text` | #E8E8EF | #422A1C | #283649 | #F1EAFB |
| Text Secondary | `--theme-secondary` | #D0D2DE | #5C3B27 | #3F526A | #DCCEEB |
| Text Muted | `--theme-muted` | #B8BBC9 | #795137 | #50657E | #C4B4DD |
| Accent | `--theme-accent` | #D6AA60 | #99501F | #465F7B | #B89AF4 |
| Accent Strong | `--theme-accent-strong` | #F4E0AA | #9D3823 | #34455D | #D5C1F8 |
| Accent Contrast | `--theme-accent-contrast` | #0B0C12 | #FFFFFF | #FFFFFF | #181329 |
| Thread | `--theme-thread` | #758097 | #A65B25 | #607D9A | #9B7CD6 |
| Border | `--theme-border` | #444A59 | #CBB58D | #C4CEDA | #54456E |
| Border Strong | `--theme-border-strong` | #828A9E | #88653F | #6B7E95 | #9B86B5 |
| Focus | `--theme-focus` | #F4D185 | #773918 | #385779 | #E2C4FD |
| Hover | `--theme-hover` | #2C3040 | #F4E3C4 | #E9EEF5 | #392D53 |
| Active | `--theme-active` | #373C4D | #EED9B3 | #DCE5F0 | #443661 |
| Selected | `--theme-selected` | #373143 | #ECD6AE | #DCE6F2 | #41315F |
| Disabled | `--theme-disabled` | #282B35 | #E7DCC7 | #E6EBF2 | #322A43 |
| Success | `--theme-success` | #A6D7AC | #34582F | #2E5744 | #A6D9B9 |
| Warning | `--theme-warning` | #F4CE75 | #67430F | #665013 | #F2D188 |
| Danger | `--theme-danger` | #FFB4AF | #8A3024 | #8C3541 | #FFB5CE |

Muted в Manu скорректирован с `#526780` на `#50657E` для контраста мелкого текста на Elevated и Selected. В Shamas для текста ссылок и Nuxt UI используется Accent Strong, поскольку исходный Accent даёт около 3,98:1 на Elevated. Border используется для декоративных разделителей. Border Strong применяется там, где граница нужна для распознавания элемента управления. Thread используется для линий плетения и Canvas.

При SSR из палитры получаются переменные `--theme-*`, RGB-алиасы, `color-scheme` и `theme-color`. CSS связывает прежние `--theme-bg`, `--theme-bg-deep` и `--theme-page-bg` с Canvas. Палитра также задаёт цвета SVG и частиц Canvas, поэтому изменение RGB не требует ручной синхронизации.

## Типографика

| Роль | Токен | Назначение |
| --- | --- | --- |
| Display | `--ds-type-display` | Обложка хаба и Нить Башни Мафраш |
| Heading 1–4 | `--ds-type-h1` … `--ds-type-h4` | Заголовки страниц, эпох, материалов и секций |
| Editorial | `--ds-type-editorial` | Летопись, описание осколков, определения |
| Interface | `--ds-type-interface` | Ввод, кнопки и фильтры |
| Archive | `--ds-type-archive` | Строки глоссария и архивных списков |
| Numerical | `--ds-type-numerical` | Номера эпох и глав, табличные цифры |
| Caption | `--ds-type-caption` | Подписи, пояснения и контекст результатов |
| Metadata | `--ds-type-metadata` | Метаданные и краткие подписи навигации |

Шкала `--ds-space-1` … `--ds-space-32` использует множители 4 px. В шкалу входят 4, 8, 12, 16, 24, 32, 48, 64, 96 и 128 px.

Локальные шрифты получены из опубликованных WOFF2 Fontsource. Используются поднаборы Cyrillic, Cyrillic Extended, Latin и Latin Extended. Для каждого семейства сохранён официальный текст OFL 1.1 рядом с файлами шрифтов.

- Cormorant Garamond 600 · [файлы](https://github.com/fontsource/font-files/tree/main/fonts/google/cormorant-garamond) · [лицензия](https://github.com/google/fonts/blob/main/ofl/cormorantgaramond/OFL.txt)
- Literata 400 · [файлы](https://github.com/fontsource/font-files/tree/main/fonts/google/literata) · [лицензия](https://github.com/google/fonts/blob/main/ofl/literata/OFL.txt)
- Golos Text 500/600 · [файлы](https://github.com/fontsource/font-files/tree/main/fonts/google/golos-text) · [лицензия](https://github.com/google/fonts/blob/main/ofl/golostext/OFL.txt)
