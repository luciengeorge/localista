import {type FormMetadata, getInputProps} from '@conform-to/react'
import {Link} from '@remix-run/react'
import {type z} from 'zod'
import {type OnboardingFormSchema} from '~/utils/auth_schemas'
import {CheckboxField, ErrorList, Field} from './forms'
import {CarouselItem} from './ui/carousel'

export function OnboardingStep2({
	form,
	fields,
}: {
	form: FormMetadata<z.infer<typeof OnboardingFormSchema>>
	fields: ReturnType<
		FormMetadata<z.infer<typeof OnboardingFormSchema>, string[]>['getFieldset']
	>
}) {
	return (
		<CarouselItem>
			<div className="px-1">
				<Field
					inputProps={{
						...getInputProps(fields.companyName, {type: 'text'}),
						placeholder: 'Enter your company name',
					}}
					labelProps={{
						htmlFor: fields.companyName.id,
						children: 'Company',
					}}
					errors={fields.companyName.errors}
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
									to="/terms"
									target="_blank"
									rel="noreferrer"
									className="underline"
								>
									Terms of Service
								</Link>{' '}
							</>
						),
					}}
					errors={fields.agreeToTermsOfServiceAndPrivacyPolicy.errors}
				/>
				<input {...getInputProps(fields.redirectTo, {type: 'hidden'})} />
				<ErrorList errors={form.errors} id={form.errorId} />
			</div>
		</CarouselItem>
	)
}
