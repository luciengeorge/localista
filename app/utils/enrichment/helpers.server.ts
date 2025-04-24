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
	if (firstName && lastName) {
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

export function isPersonalEmail(email: string) {
	const personalEmailDomains = [
		'hotmail',
		'gmail',
		'yahoo',
		'outlook',
		'icloud',
		'msn',
		'live',
		'aol',
		'mail',
		'inbox',
		'zoho',
		'yandex',
		'mailinator',
		'trashmail',
	]
	const emailDomain = email.split('@')[1]
	return personalEmailDomains.some(domain =>
		emailDomain?.toLowerCase().includes(domain),
	)
}
