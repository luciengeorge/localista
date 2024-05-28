import {z} from 'zod'

export const AddressSchema = z.object({
	city: z.string().optional().nullable(),
	country: z.string().optional().nullable(),
	geocodeAccuracy: z.unknown().optional().nullable(),
	latitude: z.number().optional().nullable(),
	longitude: z.number().optional().nullable(),
	postalCode: z.string().optional().nullable(),
	state: z.string().optional().nullable(),
	street: z.string().optional().nullable(),
})

const AttributesSchema = z.object({
	type: z.string().optional().nullable(),
	url: z.string().optional().nullable(),
})

export const AccountSchema = z
	.object({
		AccountSource: z.unknown().optional().nullable(),
		ActivityMetricId: z.string().optional().nullable(),
		ActivityMetricRollupId: z.string().optional().nullable(),
		AnnualRevenue: z.unknown().optional().nullable(),
		BillingAddress: AddressSchema.optional().nullable(),
		BillingCity: z.string().optional().nullable().optional().nullable(),
		BillingCountry: z.string().optional().nullable().optional().nullable(),
		BillingGeocodeAccuracy: z.unknown().optional().nullable(),
		BillingLatitude: z.number().optional().nullable(),
		BillingLongitude: z.number().optional().nullable(),
		BillingPostalCode: z.string().optional().nullable(),
		BillingState: z.string().optional().nullable(),
		BillingStreet: z.string().optional().nullable(),
		CreatedById: z.string().optional().nullable(),
		CreatedDate: z.string().optional().nullable(),
		Description: z.string().optional().nullable(),
		Fax: z.unknown().optional().nullable(),
		Id: z.string(),
		Industry: z.unknown().optional().nullable(),
		IsDeleted: z.boolean(),
		Jigsaw: z.unknown().optional().nullable(),
		JigsawCompanyId: z.unknown().optional().nullable(),
		LastActivityDate: z.unknown().optional().nullable(),
		LastModifiedById: z.string().optional().nullable(),
		LastModifiedDate: z.string().optional().nullable(),
		LastReferencedDate: z.string().optional().nullable(),
		LastViewedDate: z.string().optional().nullable(),
		MasterRecordId: z.unknown().optional().nullable(),
		Name: z.string(),
		NumberOfEmployees: z.unknown().optional().nullable(),
		OwnerId: z.string().optional().nullable(),
		ParentId: z.unknown().optional().nullable(),
		PersonActionCadenceAssigneeId: z.unknown().optional().nullable(),
		PersonActionCadenceId: z.unknown().optional().nullable(),
		PersonActionCadenceState: z.unknown().optional().nullable(),
		PersonActiveTrackerCount: z.number().optional().nullable(),
		PersonScheduledResumeDateTime: z.unknown().optional().nullable(),
		Phone: z.string().optional().nullable(),
		PhotoUrl: z.unknown().optional().nullable(),
		ShippingAddress: AddressSchema.optional().nullable(),
		ShippingCity: z.string().optional().nullable(),
		ShippingCountry: z.string().optional().nullable(),
		ShippingGeocodeAccuracy: z.unknown().optional().nullable(),
		ShippingLatitude: z.number().optional().nullable(),
		ShippingLongitude: z.number().optional().nullable(),
		ShippingPostalCode: z.string().optional().nullable(),
		ShippingState: z.string().optional().nullable(),
		ShippingStreet: z.string().optional().nullable(),
		SicDesc: z.unknown().optional().nullable(),
		SystemModstamp: z.string().optional().nullable(),
		Type: z.string().nullable().optional(),
		Website: z.string().optional().nullable(),
		attributes: AttributesSchema.optional().nullable(),
	})
	.passthrough()

export const AccountsPayloadSchema = z.object({
	done: z.boolean(),
	records: z.array(AccountSchema),
	totalSize: z.number(),
})

export const ErrorSchema = z.array(
	z.object({message: z.string(), errorCode: z.string()}),
)
