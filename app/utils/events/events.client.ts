import placeholder1 from '@/assets/images/event-images/e1.webp'
import placeholder10 from '@/assets/images/event-images/e10.webp'
import placeholder2 from '@/assets/images/event-images/e2.webp'
import placeholder3 from '@/assets/images/event-images/e3.webp'
import placeholder4 from '@/assets/images/event-images/e4.webp'
import placeholder5 from '@/assets/images/event-images/e5.webp'
import placeholder6 from '@/assets/images/event-images/e6.webp'
import placeholder7 from '@/assets/images/event-images/e7.webp'
import placeholder8 from '@/assets/images/event-images/e8.webp'
import placeholder9 from '@/assets/images/event-images/e9.webp'

export function getEventPlaceholderImageUrl(number: number | null) {
	switch (number) {
		case 1:
			return placeholder1
		case 2:
			return placeholder2
		case 3:
			return placeholder3
		case 4:
			return placeholder4
		case 5:
			return placeholder5
		case 6:
			return placeholder6
		case 7:
			return placeholder7
		case 8:
			return placeholder8
		case 9:
			return placeholder9
		case 10:
			return placeholder10
		default:
			return placeholder1
	}
}
