import {createCookie, deleteCookie} from '../cookies/cookies.client'

export const NEW_EVENT_DATA_STORAGE_PRESENCE_COOKIE_KEY = 'newEventDataPresent'
export const NEW_EVENT_DATA_STORAGE_KEY = 'newEventData'

export class NewEventDataStorage {
	private storage: string | null = null
	private readonly storageKey = NEW_EVENT_DATA_STORAGE_KEY

	constructor() {
		if (!this.isClient()) return

		try {
			this.storage = window.localStorage.getItem(this.storageKey)
		} catch (error) {
			console.error(
				`Failed to load key: [${this.storageKey}] from localStorage:`,
				error,
			)
		}
	}

	private isClient(): boolean {
		return typeof window !== 'undefined'
	}

	private updateStorage(): void {
		if (!this.isClient()) return

		try {
			window.localStorage.setItem(this.storageKey, this.storage!)
			createCookie(NEW_EVENT_DATA_STORAGE_PRESENCE_COOKIE_KEY, 'true')
		} catch (error) {
			console.error(
				`Failed to save to localStorage key: [${this.storageKey}]`,
				error,
			)
		}
	}

	private deleteStorage(): void {
		if (!this.isClient()) return

		try {
			window.localStorage.removeItem(this.storageKey)
			deleteCookie(NEW_EVENT_DATA_STORAGE_PRESENCE_COOKIE_KEY)
		} catch (error) {
			console.error(
				`Failed to delete localStorage key: [${this.storageKey}]`,
				error,
			)
		}
	}

	read(): any {
		return this.storage
	}

	write(value: string): void {
		this.storage = value
		this.updateStorage()
	}

	clear(): void {
		this.deleteStorage()
	}
}
