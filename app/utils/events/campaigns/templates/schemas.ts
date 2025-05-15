import {z} from 'zod'
import {
	Channel,
	Reference,
	Relativeness,
	Segmentation,
	TemplateType,
	TimeRelation,
} from '~/prisma/client'

export const GuestIdSchema = z.object({
	id: z.string(),
})

export const GuestIdsSchema = z.array(GuestIdSchema)

export const TemplateFormSchema = z.object({
	id: z.string().optional(),
	body: z.string(),
	channel: z.nativeEnum(Channel),
	days: z.number().optional(),
	emailAccountId: z.string(),
	eventId: z.string(),
	previewText: z.string().transform(value => value.trim()),
	rawBody: z.string(),
	reference: z.nativeEnum(Reference).optional(),
	relativeness: z.nativeEnum(Relativeness).optional(),
	segmentation: z.nativeEnum(Segmentation).optional(),
	guestIds: GuestIdsSchema.optional(),
	sendAt: z.date().optional(),
	subject: z.string().transform(value => value.trim()),
	timeRelation: z.nativeEnum(TimeRelation).optional(),
	type: z.nativeEnum(TemplateType),
	intent: z.enum(['save', 'send']).optional(),
})

export const SAMPLE_DATA = {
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
