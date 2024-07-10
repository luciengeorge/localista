import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Channel} from '@prisma/client'
import {type SerializeFrom} from '@remix-run/node'
import {useFetcher} from '@remix-run/react'
import clsx from 'clsx'
import {useEffect, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {ChannelFormSchema} from '~/routes/contacts+/$id.channel'
import {type EditableContact} from '~/routes/contacts+/__contact_form'
import {getEnumValues} from '~/utils/misc'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export function ChannelForm({
	contact,
}: {
	contact: SerializeFrom<EditableContact>
}) {
	const fetcher = useFetcher()
	const ref = useRef<HTMLFormElement>(null)
	const [form, fields] = useForm({
		constraint: getZodConstraint(ChannelFormSchema),
		defaultValue: {
			preferredCommunicationChannel: contact.preferredCommunicationChannel,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ChannelFormSchema})
		},
	})
	const preferredCommunicationChannelField = useInputControl(
		fields.preferredCommunicationChannel,
	)
	const channelValues = getEnumValues(Channel)
	const currentChannel = contact.preferredCommunicationChannel

	useEffect(() => {
		if (
			ref.current &&
			preferredCommunicationChannelField.value !== currentChannel &&
			fetcher.state === 'idle'
		) {
			fetcher.submit(ref.current)
		}
	}, [currentChannel, fetcher, preferredCommunicationChannelField.value])

	return (
		<fetcher.Form
			{...getFormProps(form)}
			method="POST"
			action={`/contacts/${contact.id}/channel`}
			ref={ref}
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<input
				{...getInputProps(fields.preferredCommunicationChannel, {
					type: 'hidden',
				})}
			/>
			<Select
				onValueChange={preferredCommunicationChannelField.change}
				defaultValue={preferredCommunicationChannelField.value}
			>
				<SelectTrigger
					className={clsx({
						'!bg-[#b1d599] !border-[#62b02f] !outline-none !ring-0':
							preferredCommunicationChannelField.value === Channel.WHATSAPP,
						'!bg-[#f1ad93] !border-[#d25000] !outline-none !ring-0':
							preferredCommunicationChannelField.value === Channel.EMAIL,
						'!bg-[#eaaccd] !border-[#ca87b4] !outline-none !ring-0':
							preferredCommunicationChannelField.value === Channel.INSTAGRAM,
						'!bg-[#ccc6de] !border-[#9792c2] !outline-none !ring-0':
							preferredCommunicationChannelField.value === Channel.SMS,
					})}
				>
					<SelectValue placeholder="Select a verified email to display" />
				</SelectTrigger>
				<SelectContent>
					{channelValues.map(channel => (
						<SelectItem
							className="text-secondary-950 hover:!text-white group"
							value={channel}
							key={channel}
						>
							<div className="flex items-center gap-4">
								<div
									className={clsx('size-4 rounded-full', {
										'bg-[#62b02f]': channel === Channel.WHATSAPP,
										'bg-[#d25000]': channel === Channel.EMAIL,
										'bg-[#ca87b4]': channel === Channel.INSTAGRAM,
										'bg-[#9792c2]': channel === Channel.SMS,
									})}
								/>{' '}
								<span className="text-secondary-950 group-hover:!text-white">
									{channel}
								</span>
							</div>
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</fetcher.Form>
	)
}
