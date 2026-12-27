/**
 * Сторож ошибок окна: событие `error` на `window` во время теста роняет этот
 * тест.
 *
 * Браузер шлёт `error` на `window` не только на брошенное исключение. Так же
 * приходит `ResizeObserver loop completed with undelivered notifications`: у
 * такого события нет поля `error`, и Vitest
 * (`@vitest/browser/dist/client/error-catcher.js`) его только печатает. Прогон
 * при этом оставался зелёным, а у потребителя то же событие получает трекер
 * ошибок.
 *
 * Фильтра по тексту нет намеренно. Пока на `window` висит чужой слушатель
 * `error`, Vitest ошибки окна не считает вовсе, и всё, что пропустил бы
 * сторож, не заметил бы никто. Шумит сторож — чинится причина, а не он.
 *
 * Хук общий для всех браузерных спеков (`setupFiles` в
 * `vitest.browser.config.ts`), иначе каждому новому спеку пришлось бы помнить
 * о слушателе.
 */

import { afterEach, beforeEach, expect } from 'vitest'
import { useTheme } from '@soxa-ui/setup'
import oren from '@soxa-ui/theme-oren/setup'
import { resetMedia } from './media'
import { cleanup } from './render'

/**
 * Страница прогона — как приложение без сброса: типографика страницы, и
 * только она (`page.css`). Тема страницу не стилизует, поэтому шрифт и высоту
 * строки, которые части наследуют, задаёт страница, а не тема.
 */
import './page.css'

/**
 * Поведение темы oren — как в точке входа стенда (`src/main.ts`): стили
 * спеки подключают сами, а плагины раскладки общего слоя тем (полоса под
 * активным табом, высота закреплённой шапки и переднего тоста) ставит её
 * регистрация — и спекам «база без темы» тоже: CSS она не несёт.
 */
useTheme(oren)

/** Тексты событий `error`, пришедших на `window` за текущий тест. */
let messages: string[] = []

/**
 * Событие не гасится (`preventDefault`): в консоли браузера оно остаётся
 * таким, каким его увидел бы потребитель.
 */
const collect = (event: ErrorEvent): void => {
	messages.push(event.message)
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

beforeEach(() => {
	messages = []
	window.addEventListener('error', collect)
})

afterEach(async () => {
	try {
		// Unmount any Vue apps left by `render()` from setupFiles so the hook
		// registers for every spec file even when `isolate: false` reuses the module.
		cleanup()

		// Уведомления `ResizeObserver` и ошибка о недоставленных приходят в шаге
		// отрисовки кадра, после колбэков `requestAnimationFrame`. Первый кадр
		// застаёт этот шаг ещё впереди, второй начинается, когда он уже прошёл.
		await nextFrame()
		await nextFrame()
	} finally {
		// Только `removeEventListener`, не `signal` и не `once`: Vitest считает
		// чужих слушателей по вызовам `addEventListener`/`removeEventListener`, и
		// слушатель, снятый мимо них, навсегда выключил бы его учёт ошибок окна.
		window.removeEventListener('error', collect)

		// Shared Oren specs reuse one iframe (`isolate: false`), so restore
		// document-level state after every test even when a spec fails early.
		delete document.documentElement.dataset.soTheme
		delete document.documentElement.dataset.soMotion
		document.documentElement.removeAttribute('dir')
		document.documentElement.removeAttribute('style')
		document.body.removeAttribute('dir')
		document.body.removeAttribute('style')
		window.scrollTo(0, 0)
		await resetMedia()
	}

	expect(messages, 'на window пришли события error').toEqual([])
})
