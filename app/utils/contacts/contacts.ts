export const PAGE_SIZE = 25

export function getCoreFieldDecoratorProps(fieldName: string) {
	switch (fieldName) {
		case 'firstName':
		case 'lastName':
			return {label: 'Text', className: 'bg-gray-200 text-gray-800'}
		case 'email':
			return {label: 'Email', className: 'bg-blue-200 text-blue-800'}
		case 'rsvp':
			return {label: 'RSVP', className: 'bg-green-200 text-green-800'}
		case 'phone':
			return {label: 'Phone', className: 'bg-indigo-200 text-indigo-800'}
		case 'birthdate':
			return {label: 'Date', className: 'bg-orange-200 text-orange-800'}
		case 'instagramHandle':
			return {label: 'Social', className: 'bg-purple-200 text-purple-800'}
		default:
			return {label: 'Unknown', className: 'bg-gray-300 text-gray-900'}
	}
}
