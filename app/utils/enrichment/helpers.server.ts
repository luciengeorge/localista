export function isEnoughData(
	data: {
		firstName?: string
		lastName?: string
		companyName?: string
		email?: string
	} | null,
) {
	if (!data) return false

	const {firstName, lastName, companyName, email} = data
	if (firstName && lastName && companyName) {
		return true
	}
	if (firstName && lastName && email) {
		return true
	}
	if (firstName && companyName && email) {
		return true
	}
	if (lastName && companyName && email) {
		return true
	}
	if (email) {
		return true
	}
	return false
}
