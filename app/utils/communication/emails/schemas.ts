import {TemplateType} from '~/prisma/client'

export const CAMPAIGN_TEMPLATES: TemplateType[] = [
	TemplateType.INVITATION,
	TemplateType.FOLLOW_UP,
	TemplateType.REMINDER,
	TemplateType.POST_EVENT,
]

export const EMAIL_REGEXP = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
