export function unique<T>(arr: T[]): T[] {
	const seen = new Set<string>()
	return arr.filter(item => {
		const serialized = JSON.stringify(item)
		if (seen.has(serialized)) {
			return false
		}
		seen.add(serialized)
		return true
	})
}

export function present<T>(arr: T[]): NonNullable<T>[] {
	return arr.filter((i): i is NonNullable<T> => i !== null && i !== undefined)
}

export function getDuplicates<T>(array: T[]): T[] {
	const counts = array.reduce(
		(map, value) => map.set(value, (map.get(value) || 0) + 1),
		new Map<T, number>(),
	)

	return [...counts.entries()]
		.filter(([_, count]) => count > 1)
		.map(([value]) => value)
}

export function toSentence(array: string[]): string {
	return array.join(', ').replace(/, ([^,]*)$/, ' and $1')
}

export function chunk<T>(arr: Array<T>, size: number = 50) {
	return Array.from({length: Math.ceil(arr.length / size)}, (_v, i) =>
		arr.slice(i * size, i * size + size),
	)
}
