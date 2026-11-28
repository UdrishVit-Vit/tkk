# Диагностика Vue и SVG

В QA Глоссария и приёмке 07.8 на прежней реализации зарегистрировано 48 предупреждений. В их числе «Failed setting prop "transform" on <g> … Cannot set property transform of #<SVGGraphicsElement> which has only a getter» и «Failed setting prop "href" on <a> … Cannot set property href of #<SVGAElement> which has only a getter». Компоненты карты и плетения передавали динамические значения через путь DOM-свойств. В [результатах 07.8](../07.8-quality-assurance/QA-RESULTS.json) сохранён исходный контекст исправления.

В 07.7 используются существующие явные SVG-привязки через `.attr`. Они записывают атрибуты без изменения значений. Повторный прогон проверяет исходный SSR, гидратацию, консоль, ID и ссылки на SVG-ресурсы. Фактический результат по каждой эпохе и теме находится в `QA-RESULTS.json`.
