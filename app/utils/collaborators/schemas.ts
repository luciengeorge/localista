import {z} from 'zod'
import {EventManagerRole} from '~/prisma/client'

export const CollaboratorFormSchema = z.object({
	userId: z.string(),
	eventId: z.string(),
	role: z.nativeEnum(EventManagerRole),
})
