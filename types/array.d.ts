/* eslint-disable no-extend-native */
declare module 'global' {
	export interface ArrayConstructor {
		prototype: {
			unique<T>(this: T[]): T[]
			present<T>(this: T[]): NonNullable<T>[]
		}
	}
}

if (!Array.prototype.unique) {
	Array.prototype.unique = function <T>(this: T[]): T[] {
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
}

if (!Array.prototype.present) {
	Array.prototype.present = function <T>(this: T[]): NonNullable<T>[] {
		return this.filter(
			(i): i is NonNullable<T> => i !== null && i !== undefined,
		)
	}
}
