import {ReviewStatus, Rsvp} from '@prisma/client'

export function getSemanticRSVPLabel(rsvp: Rsvp): string {
	if (rsvp === Rsvp.YES) {
		return 'Going'
	} else if (rsvp === Rsvp.MAYBE) {
		return 'Maybe'
	} else if (rsvp === Rsvp.PENDING) {
		return 'Pending'
	} else {
		return 'Not Going'
	}
}

export function getSemanticReviewStatusLabel(status: ReviewStatus): string {
	if (status === ReviewStatus.APPROVED) {
		return 'Approved'
	} else if (status === ReviewStatus.REJECTED) {
		return 'Rejected'
	} else {
		return 'Pending Review'
	}
}
