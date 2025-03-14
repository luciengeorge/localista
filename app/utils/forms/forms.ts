export function booleanToString(bool: boolean | undefined) {
	return bool ? 'on' : 'off'
}

export function stringToBoolean(boolString: string) {
	switch (boolString.toLowerCase()) {
		case 'on':
		case 'true':
		case 'yes':
			return true
		default:
			return false
	}
}
