import {type FormMetadata, getInputProps} from '@conform-to/react'
import {type Client} from '@prisma/client'
import {Link} from '@remix-run/react'
import {type z} from 'zod'
import {type OnboardingFormSchema} from '~/utils/auth/auth-schemas'
import {CheckboxField, ErrorList, Field} from './forms'
import {CarouselItem} from './ui/carousel'

export function OnboardingStep2({
	form,
	fields,
	client,
}: {
	form: FormMetadata<z.infer<typeof OnboardingFormSchema>>
	fields: ReturnType<
		FormMetadata<z.infer<typeof OnboardingFormSchema>, string[]>['getFieldset']
	>
	client: Pick<Client, 'id' | 'slug' | 'name'> | null
}) {
	return (
		<CarouselItem>
			<div className="px-1">
				<Field
					inputProps={{
						...getInputProps(fields.companyName, {type: 'text'}),
						placeholder: 'Enter your company name',
						disabled: Boolean(client?.id),
					}}
					labelProps={{
						htmlFor: fields.companyName.id,
						children: 'Company',
					}}
					errors={fields.companyName.errors}
				/>
				<Field
					inputProps={{
						...getInputProps(fields.role, {type: 'text'}),
						placeholder: 'Enter your role',
					}}
					labelProps={{
						htmlFor: fields.role.id,
						children: 'What is your role?',
					}}
					errors={fields.role.errors}
				/>
				<Field
					inputProps={{
						...getInputProps(fields.password, {type: 'password'}),
						placeholder: 'Enter your password',
					}}
					labelProps={{
						htmlFor: fields.password.id,
						children: 'Password',
					}}
					errors={fields.password.errors}
				/>
				<Field
					inputProps={{
						...getInputProps(fields.confirmPassword, {
							type: 'password',
						}),
						placeholder: 'Confirm your password',
					}}
					labelProps={{
						htmlFor: fields.confirmPassword.id,
						children: 'Confirm Password',
					}}
					errors={fields.confirmPassword.errors}
				/>
				<CheckboxField
					buttonProps={getInputProps(fields.remember, {
						type: 'checkbox',
					})}
					labelProps={{
						htmlFor: fields.remember.id,
						children: 'Remember me',
					}}
					errors={fields.remember.errors}
				/>
				<CheckboxField
					buttonProps={getInputProps(
						fields.agreeToTermsOfServiceAndPrivacyPolicy,
						{type: 'checkbox'},
					)}
					labelProps={{
						htmlFor: fields.agreeToTermsOfServiceAndPrivacyPolicy.id,
						children: (
							<>
								I agree to the{' '}
								<Link
									to="https://localista.ai/politique-confidentialite"
									target="_blank"
									rel="noreferrer"
									className="underline"
								>
									Terms of Service
								</Link>
							</>
						),
					}}
					errors={fields.agreeToTermsOfServiceAndPrivacyPolicy.errors}
				/>
				<ErrorList errors={form.errors} id={form.errorId} />
			</div>
		</CarouselItem>
	)
}
