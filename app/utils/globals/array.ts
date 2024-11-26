/* eslint-disable no-extend-native */
declare module 'global' {
	global {
		interface Array<T> {
			unique(): Array<T>
			present(): Array<NonNullable<T>>
		}
	}
}

Array.prototype.unique = function <T>(this: Array<T>): Array<T> {
	const seen = new Set<string>()
	return this.filter(item => {
		const serialized = JSON.stringify(item)
		if (seen.has(serialized)) {
			return false
		}
		seen.add(serialized)
		return true
	})
}

Array.prototype.present = function <T>(this: Array<T>): Array<NonNullable<T>> {
	return this.filter((i): i is NonNullable<T> => i !== null && i !== undefined)
}
