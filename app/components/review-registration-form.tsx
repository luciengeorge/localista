import {getFormProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {useFetcher} from '@remix-run/react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {type action as reviewGuestAction} from '~/routes/api+/guests+/$id+/review'
import {type LoaderReturnType} from '~/routes/events+/$id+/guests+/$guestId+/index'
import {ReviewGuestSchema} from '~/utils/guests/schemas'
import {Spinner} from './spinner'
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
	contact,
	guest,
}: {
	registrationForm: LoaderReturnType['registrationForm']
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
	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	return (
		<>
			<ScrollArea className="w-full flex-grow">
				{registrationForm.steps.map((step, index) => (
					<>
						<div key={step.id} className="px-1">
							{step.title ? <h3>{step.title}</h3> : null}
							{step.subTitle ? <p>{step.subTitle}</p> : null}
							<div className="flex flex-col gap-3">
								{step.fields.map(field => (
									<div key={field.id}>
										<Label>{field.label}</Label>
										<Input
											value={
												field.name === 'rsvp'
													? guest.rsvp
													: isKeyOfContact(field.name, contact)
														? (contact[field.name]?.toString() ?? '')
														: ''
											}
											readOnly
											type="text"
											className="!text-foreground mt-2"
										/>
									</div>
								))}
							</div>
						</div>
						{index < registrationForm.steps.length - 1 ? (
							<Separator className="my-4" />
						) : null}
					</>
				))}
			</ScrollArea>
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
		</>
	)
}
