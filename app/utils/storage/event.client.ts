export const NEW_EVENT_DATA_KEY = 'newEventData'

export class EventDataStorage {
	private storage: Record<string, any> = {}
	private readonly storageKey = 'lo_events'

	constructor() {
		this.initialize()
	}

	private initialize(): void {
		if (typeof window === 'undefined') return

		try {
			const storedData = window.localStorage.getItem(this.storageKey)
			if (storedData) {
				this.storage = JSON.parse(storedData)
			}
		} catch (error) {
			console.error(
				`Failed to load key: [${this.storageKey}] from localStorage:`,
				error,
			)
		}
	}

	private updateStorage(): void {
		if (typeof window === 'undefined') return

		try {
			window.localStorage.setItem(this.storageKey, JSON.stringify(this.storage))
		} catch (error) {
			console.error(
				`Failed to save to localStorage key: [${this.storageKey}]`,
				error,
			)
		}
	}

	get(key: string): any {
		return this.storage[key]
	}

	set(key: string, value: any): void {
		this.storage[key] = value
		this.updateStorage()
	}

	unset(key: string): void {
		delete this.storage[key]
		this.updateStorage()
	}

	clear(): void {
		this.storage = {}
		this.updateStorage()
	}
}
