import {
	Channel,
	Reference,
	Relativeness,
	Segmentation,
	TemplateType,
	TimeRelation,
} from '@prisma/client'
import {z} from 'zod'

export const TemplateFormSchema = z.object({
	type: z.nativeEnum(TemplateType),
	body: z.string(),
	rawBody: z.string(),
	subject: z.string().transform(value => value.trim()),
	previewText: z.string().transform(value => value.trim()),
	emailAccountId: z.string(),
	channel: z.nativeEnum(Channel),
	eventId: z.string(),
	relativeness: z.nativeEnum(Relativeness).optional(),
	segmentation: z.nativeEnum(Segmentation).optional(),
	days: z.number().optional(),
	timeRelation: z.nativeEnum(TimeRelation).optional(),
	reference: z.nativeEnum(Reference).optional(),
	sendAt: z.date().optional(),
})

export const sampleData = {
	firstName: 'Austin',
	lastName: 'Evans',
	eventName: 'Localista Launch Party',
	eventDescription: 'Localista is excited to announce...',
	eventImage: 'https://placehold.co/300x200',
	eventLocation: '123 Main St, Anytown, USA',
	eventLink: `https://app.localista.ai/events/p/<eventId>`,
	eventStartDate: 'Wednesday, June 12, 2024',
	eventEndDate: 'Wednesday, June 12, 2024',
	eventStartTime: '7:00 PM',
	eventEndTime: '10:00 PM',
}

export const SlugSchema = z.enum([
	'instagram',
	'email',
	'whatsapp',
	'linkedin',
	'telegram',
	'twitter',
	'sms',
])

export const TemplateTypeSchema = z.nativeEnum(TemplateType)
