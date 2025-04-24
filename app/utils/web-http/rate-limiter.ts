export class RateLimiter {
	private queue: Array<() => Promise<any>> = []
	private processing = false
	private requestTimes: number[] = []
	private timeframeMs: number
	private maxRequests: number

	constructor({
		maxRequests,
		timeframeMs,
	}: {
		maxRequests: number
		timeframeMs: number
	}) {
		this.maxRequests = maxRequests
		this.timeframeMs = timeframeMs
	}

	async enqueue<T>(fn: () => Promise<T>): Promise<T> {
		return new Promise<T>((resolve, reject) => {
			this.queue.push(async () => {
				try {
					const result = await fn()
					resolve(result)
				} catch (error) {
					reject(error)
				}
			})

			if (!this.processing) {
				this.processQueue()
			}
		})
	}

	async enqueueFetch(url: string, options?: RequestInit) {
		return this.enqueue(() => fetch(url, options))
	}

	private async processQueue() {
		if (this.processing) return
		this.processing = true

		while (this.queue.length > 0) {
			const now = Date.now()
			this.requestTimes = this.requestTimes.filter(
				time => now - time < this.timeframeMs,
			)

			if (this.requestTimes.length >= this.maxRequests) {
				const oldestRequest = this.requestTimes[0] ?? 0
				const waitTime = this.timeframeMs - (now - oldestRequest)
				await new Promise(resolve => setTimeout(resolve, waitTime + 100))
				continue
			}

			const nextRequest = this.queue.shift()
			if (nextRequest) {
				this.requestTimes.push(Date.now())
				await nextRequest()
			}
		}

		this.processing = false
	}
}
