import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ReviewStatus, Rsvp} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {type action as reviewGuestAction} from '~/routes/api+/guests+/$id+/review'
import {type LoaderReturnType} from '~/routes/events+/$id+/guests+/$guestId+/index'
import {parseCustomFieldData} from '~/utils/custom_field/custom_field'
import {
	getSemanticReviewStatusLabel,
	getSemanticRSVPLabel,
} from '~/utils/guests/guests'
import {ReviewGuestSchema} from '~/utils/guests/schemas'
import {cn, isObjectEmpty} from '~/utils/misc'
import {Spinner} from './spinner'
import {Badge} from './ui/badge'
import {Button} from './ui/button'
import {Input} from './ui/input'
import {Label} from './ui/label'
import {ResponsiveSheetFooter} from './ui/responsive-sheet'
import {ScrollArea} from './ui/scroll-area'
import {Separator} from './ui/separator'

export function isKeyOfContact(
	key: string,
	contact: LoaderReturnType['contact'],
): key is keyof LoaderReturnType['contact'] {
	return key in contact
}

export function ReviewRegistrationForm({
	registrationForm,
	contactRegFormCustomFields,
	contact,
	guest,
}: {
	registrationForm: LoaderReturnType['registrationForm']
	contactRegFormCustomFields: LoaderReturnType['contactRegFormCustomFields']
	contact: LoaderReturnType['contact']
	guest: LoaderReturnType['guest']
}) {
	const fetcher = useFetcher<typeof reviewGuestAction>()
	const [form, fields] = useForm({
		id: `guestsheet-${guest.id}-review`,
		constraint: getZodConstraint(ReviewGuestSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ReviewGuestSchema})
		},
	})

	const rsvpField = registrationForm.steps
		.flatMap(step => step.fields)
		.find(field => field.name === 'rsvp')

	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	const customFieldFormValues = contactRegFormCustomFields.reduce(
		(acc, contactCustomField) => {
			const data = isObjectEmpty(contactCustomField?.data)
				? contactCustomField.customField.defaultData
				: {
						...(contactCustomField.customField.defaultData as Record<
							string,
							any
						>),
						...(contactCustomField?.data as Record<string, any>),
					}

			const parsedContactData = parseCustomFieldData({
				datatype: contactCustomField.customField.datatype,
				defaultData: data,
				id: contactCustomField.customFieldId,
			})

			return {
				...acc,
				[contactCustomField.customFieldId]: parsedContactData?.value,
			}
		},
		{},
	) as Record<string, string>

	return (
		<>
			<div className="flex flex-col grow">
				<div className="flex items-center gap-x-2">
					<p className="text-sm text-gray-500">Status:</p>
					<p
						className={cn(
							'text-sm font-medium',
							guest.reviewStatus === ReviewStatus.APPROVED
								? 'text-green-600'
								: guest.reviewStatus === ReviewStatus.REJECTED
									? 'text-red-600'
									: 'text-orange-600',
						)}
					>
						{getSemanticReviewStatusLabel(guest.reviewStatus)}
					</p>
				</div>

				<div className="grow border border-muted rounded-md p-2 mt-2">
					<ScrollArea className="w-full flex-grow">
						{registrationForm.steps.map((step, index) => (
							<>
								<div key={step.id} className="px-1">
									{step.title ? <h3>{step.title}</h3> : null}
									{step.subTitle ? <p>{step.subTitle}</p> : null}
									<div className="flex flex-col gap-y-2">
										{rsvpField ? (
											<div>
												<Label>{rsvpField.label}</Label>
												<Badge
													size="large"
													className={cn(
														'block w-fit mt-1',
														guest.rsvp === Rsvp.YES
															? 'bg-green-100 text-green-600'
															: guest.rsvp === Rsvp.NO
																? 'bg-red-100 text-red-600'
																: 'bg-gray-100 text-gray-600',
													)}
												>
													{getSemanticRSVPLabel(guest.rsvp)}
												</Badge>
											</div>
										) : null}
										{step.fields.map(field => (
											<>
												{field.name !== 'rsvp' ? (
													<div key={field.id}>
														<Label>{field.label}</Label>
														<Input
															value={
																isKeyOfContact(field.name, contact)
																	? (contact[field.name]?.toString() ?? '')
																	: field.customFieldId
																		? customFieldFormValues[field.customFieldId]
																		: ''
															}
															readOnly
															type="text"
															className="!text-foreground mt-2"
														/>
													</div>
												) : null}
											</>
										))}
									</div>
								</div>
								{index < registrationForm.steps.length - 1 ? (
									<Separator className="my-4" />
								) : null}
							</>
						))}
					</ScrollArea>
				</div>
			</div>
			{guest.reviewStatus === ReviewStatus.PENDING ? (
				<ResponsiveSheetFooter className="pt-3">
					<fetcher.Form
						{...getFormProps(form)}
						method="post"
						action={`/api/guests/${guest.id}/review`}
						className="flex items-center gap-x-3 w-full"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<Button
							type="submit"
							variant="default"
							name={fields.reviewStatus.name}
							value="rejected"
							disabled={isPending}
							className="flex-1"
						>
							Reject <Spinner className="size-4" active={isLoading} />
						</Button>
						<Button
							type="submit"
							variant="success"
							name={fields.reviewStatus.name}
							value="approved"
							disabled={isPending}
							className="flex-1"
						>
							Approve <Spinner className="size-4" active={isLoading} />
						</Button>
					</fetcher.Form>
				</ResponsiveSheetFooter>
			) : null}
		</>
	)
}

// <div
// 	className="sm:flex sm:px-6 sm:py-5 items-center"
// 	key={field.id}
// >
// 	<dt className="text-sm font-medium text-gray-500 sm:w-40 sm:flex-shrink-0 lg:w-48">
// 		{field.label}
// 	</dt>
// 	<dd className="mt-1 text-sm text-gray-900 sm:col-span-2 sm:ml-6 sm:mt-0 w-full">
// 		<div className="flex items-center sm:justify-end gap-2">
// 			{field.name === 'rsvp'
// 				? guest.rsvp
// 				: isKeyOfContact(field.name, contact)
// 					? (contact[field.name]?.toString() ?? '')
// 					: field.customFieldId
// 						? customFieldFormValues[field.customFieldId]
// 						: ''}
// 		</div>
// 	</dd>
// </div>
