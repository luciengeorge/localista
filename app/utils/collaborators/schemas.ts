import {EventManagerRole} from '@prisma/client'
import {z} from 'zod'

export const CollaboratorFormSchema = z.object({
	userId: z.string(),
	eventId: z.string(),
	role: z.nativeEnum(EventManagerRole),
})
