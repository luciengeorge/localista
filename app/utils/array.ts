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
