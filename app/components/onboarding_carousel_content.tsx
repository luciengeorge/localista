import {useInputControl, type FormMetadata} from '@conform-to/react'
import {type Client} from '@prisma/client'
import {useEffect, useState} from 'react'
import {useSpinDelay} from 'spin-delay'
import {type z} from 'zod'
import {useIsPending} from '~/hooks/use-is-pending'
import {type OnboardingFormSchema} from '~/utils/auth/auth-schemas'
import {Logo} from './icons/logo'
import {OnboardingStep1} from './onboarding_step_1'
import {OnboardingStep2} from './onboarding_step_2'
import {Spinner} from './spinner'
import {Button} from './ui/button'
import {CarouselContent, useCarousel} from './ui/carousel'

export function OnboardingCarouselContent({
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
	const {scrollNext, canScrollNext, scrollPrev, canScrollPrev} = useCarousel()
	const isPending = useIsPending()
	const isLoading = useSpinDelay(isPending)
	const [submitStep, setSubmitStep] = useState(false)
	const firstName = useInputControl(fields.firstName)

	useEffect(() => {
		if (!canScrollNext) {
			setTimeout(() => {
				setSubmitStep(true)
			}, 0)
		} else {
			setSubmitStep(false)
		}
	}, [canScrollNext])

	return (
		<>
			<div className="flex w-full flex-col items-center gap-6">
				<Logo className="size-20 [&>path.fill-secondary-300]:fill-primary" />
				<div className="flex flex-col items-center justify-center gap-3">
					<h2 className="text-center leading-9 tracking-tight text-gray-900 capitalize">
						{firstName.value && submitStep
							? `Nice to meet you ${firstName.value}!`
							: "Let's set you up!"}
					</h2>
					<p className="capitalize">
						{firstName.value && submitStep
							? "We're almost done!"
							: "first let's get to know you"}
					</p>
				</div>
			</div>
			<CarouselContent>
				<OnboardingStep1 fields={fields} firstName={firstName} />
				<OnboardingStep2 form={form} fields={fields} client={client} />
			</CarouselContent>
			<div className="flex items-center justify-between gap-3">
				<Button
					type="button"
					onClick={scrollPrev}
					disabled={!canScrollPrev}
					variant="outline"
					className="flex-1"
				>
					Previous
				</Button>
				<Button
					type={submitStep ? 'submit' : 'button'}
					{...(submitStep ? {} : {onClick: scrollNext})}
					className="flex-1 flex items-center gap-3"
					disabled={isPending}
					variant={
						Boolean(fields.email.errors?.length) ||
						Boolean(fields.firstName.errors?.length) ||
						Boolean(fields.lastName.errors?.length) ||
						Boolean(fields.role.errors?.length) ||
						Boolean(fields.numberOfEvents.errors?.length) ||
						Boolean(fields.companyName.errors?.length) ||
						Boolean(fields.teamSize.errors?.length) ||
						Boolean(fields.usage.errors?.length) ||
						Boolean(form.errors?.length) ||
						Boolean(fields.password.errors?.length) ||
						Boolean(fields.confirmPassword.errors?.length) ||
						Boolean(fields.remember.errors?.length) ||
						Boolean(fields.agreeToTermsOfServiceAndPrivacyPolicy.errors?.length)
							? 'destructive'
							: 'primary'
					}
				>
					{submitStep ? 'Register now' : 'Next'}
					<Spinner active={isLoading} />
				</Button>
			</div>
		</>
	)
}
