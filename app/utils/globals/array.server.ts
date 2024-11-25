interface Array<T> {
	remove(o: T): Array<T>
}

Array.prototype.remove = function (o) {
	const index = this.indexOf(o)
	if (index > -1) {
		this.splice(index, 1)
	}
	return this
}

export function unique(arr: any[]) {
	const uniq: {item: any; serialised: string}[] = []

	arr.forEach(i => {
		if (!uniq.some(ui => ui.serialised === JSON.stringify(i))) {
			uniq.push({item: i, serialised: JSON.stringify(i)})
		}
	})

	return arr.map(ui => ui.item)
}

export function present(arr: any[]) {
	return arr.filter(i => Boolean(i))
}
