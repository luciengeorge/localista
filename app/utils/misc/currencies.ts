import {currencies} from 'currencies.json'

function escapeRegExp(string: string) {
	// eslint-disable-next-line no-useless-escape
	return string.replace(/[\-\[\]\/\{\}\(\)\*\+\?\.\\\^\$\|]/g, '\\$&')
}

function resolve(string: string, type: 'code' | 'symbol' | 'symbolNative') {
	if (!string) return

	string = string.trim()
	const currency = currencies.find(curr =>
		string.match(new RegExp('^' + escapeRegExp(curr.code) + '$', 'i')),
	)
	if (!currency) return

	return currency[type]
}

export function getCode(string: string) {
	return resolve(string, 'code')
}

export function getSymbol(string: string) {
	return resolve(string, 'symbol')
}

export function getSymbolNative(string: string) {
	return resolve(string, 'symbolNative')
}
