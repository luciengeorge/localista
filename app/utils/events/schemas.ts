import {EventType} from '@prisma/client'
import {currencies} from 'currencies.json'
import {isAfter} from 'date-fns'
import {z} from 'zod'
import {MAX_FILE_SIZE} from './events'

export const ImageFieldsetSchema = z.object({
	id: z.string().optional(),
	file: z
		.instanceof(File)
		.optional()
		.refine(file => {
			return !file || file.size <= MAX_FILE_SIZE
		}, 'File size must be less than 5MB'),
})

export const AddressSchema = z.object({
	placeId: z.string().optional(),
	street: z.string({message: 'Please enter a street address'}).optional(),
	street2: z.string().optional(),
	city: z.string({message: 'Please enter a city'}).optional(),
	state: z.string({message: 'Please enter a state'}).optional(),
	postalCode: z.string({message: 'Please enter a postal code'}).optional(),
	country: z.string({message: 'Please select a country'}).optional(),
	latitude: z.number().optional(),
	longitude: z.number().optional(),
})

export const SubmitSchema = z.enum(['submit', 'draft'])

export const EventFormSchema = z
	.object({
		title: z.string({message: 'Please enter a title'}),
		type: z.nativeEnum(EventType),
		description: z.string().optional(),
		placeholderImageNumber: z.number().optional(),
		startDate: z
			.string({message: 'Start date must be a valid date'})
			.datetime({offset: true}),
		endDate: z
			.string({message: 'End date must be a valid date'})
			.datetime({offset: true}),
		timezone: z.string({message: 'Please select a timezone'}),
		address: AddressSchema,
		capacity: z
			.number()
			.gt(0, {message: 'Capacity must be greater than 0'})
			.int({message: 'Capacity must be a whole number'})
			.optional(),
		image: ImageFieldsetSchema,
		externalLandingPageUrl: z.string().url().optional(),
		waitlistEnabled: z
			.string()
			.pipe(z.enum(['true', 'false']))
			.default('false')
			.transform(value => value === 'true'),
		removeImage: z
			.string()
			.pipe(z.enum(['true', 'false']))
			.default('false')
			.transform(value => value === 'true')
			.optional(),
		ticketPrice: z
			.number()
			.gt(0, {message: 'Ticket price must be greater than 0'})
			.optional(),
		ticketCurrency: z
			.enum(
				currencies.map(currency => currency.code) as [string, ...string[]],
				{
					message: 'Please select a valid currency',
				},
			)
			.optional(),
		submit: SubmitSchema,
	})
	.superRefine((data, ctx) => {
		if (isAfter(data.startDate, data.endDate)) {
			ctx.addIssue({
				path: ['endDate'],
				code: z.ZodIssueCode.custom,
				message: 'End date must be after start date',
			})
			return z.NEVER
		}
	})
