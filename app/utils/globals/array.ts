/* eslint-disable no-extend-native */
declare global {
	interface Array<T> {
		unique(): Array<T>
		present(): Array<T>
	}
}

Array.prototype.unique = function <T>(this: Array<T>): Array<T> {
	const uniq: {item: T; serialized: string}[] = []

	this.forEach(i => {
		if (!uniq.some(ui => ui.serialized === JSON.stringify(i))) {
			uniq.push({item: i, serialized: JSON.stringify(i)})
		}
	})

	return uniq.map(ui => ui.item)
}

Array.prototype.present = function <T>(this: Array<T>): Array<T> {
	return this.filter(i => Boolean(i))
}

export {}
