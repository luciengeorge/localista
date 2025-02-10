import {getFormProps, getInputProps, useForm} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {type ActionFunctionArgs, type LoaderFunctionArgs} from '@remix-run/node'
import {data, useActionData} from '@remix-run/react'
import {z} from 'zod'
import {Field, Form} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '~/components/ui/select'
import {requireUser} from '~/utils/auth.server'
import {validatePostRequest} from '~/utils/forms.server'
import {useIsPending} from '~/utils/misc'

const FormSchema = z.object({
	email: z.string(),
	provider: z
		.enum([
			'apollo',
			'clearbit',
			'contactout',
			'contactout_linkedin',
			'enrichment_api',
			'coresignal',
			'coresignal_linkedin',
		])
		.default('apollo'),
})

export async function loader({request}: LoaderFunctionArgs) {
	await requireUser(request)
	return {}
}

export async function action({request}: ActionFunctionArgs) {
	await requireUser(request)

	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: FormSchema})

	if (submission.status !== 'success') {
		return data({status: 'error', result: submission.reply()} as const, {
			status: 400,
		})
	}

	const {email, provider} = submission.value

	switch (provider) {
		case 'apollo': {
			const url = `https://api.apollo.io/api/v1/people/match?email=${email}`
			const options = {
				method: 'POST',
				headers: {
					accept: 'application/json',
					'Cache-Control': 'no-cache',
					'Content-Type': 'application/json',
					'x-api-key': process.env.APOLLO_API_KEY,
				},
			}

			const response = await fetch(url, options)

			if (!response.ok) {
				return data({status: 'error', result: await response.json()} as const, {
					status: response.status,
				})
			}

			const result = await response.json()

			return data({status: 'success', result} as const, {
				status: response.status,
			})
		}
		case 'clearbit': {
			const url = `https://api.contactout.com/v1/email/enrich?email=${email}`
			const options = {
				method: 'GET',
				headers: {
					Authorization: `Bearer ${process.env.CLEARBIT_API_KEY}`,
				},
			}

			const response = await fetch(url, options)

			if (!response.ok) {
				return data({status: 'error', result: await response.json()} as const, {
					status: response.status,
				})
			}

			const result = await response.json()

			return data({status: 'success', result} as const, {
				status: response.status,
			})
		}
		case 'contactout': {
			const url = `https://api.contactout.com/v1/email/enrich?email=${email}`
			const options = {
				headers: {
					'Content-Type': 'application/json',
					Authorization: 'basic',
					token: process.env.CONTACTOUT_API_KEY,
				},
			}

			const response = await fetch(url, options)

			if (!response.ok) {
				return data({status: 'error', result: await response.json()} as const, {
					status: response.status,
				})
			}

			const result = await response.json()

			return data({status: 'success', result} as const, {
				status: response.status,
			})
		}
		case 'contactout_linkedin': {
			const url = `https://api.contactout.com/v1/linkedin/enrich?profile=${email}`
			const options = {
				headers: {
					'Content-Type': 'application/json',
					Authorization: 'basic',
					token: process.env.CONTACTOUT_API_KEY,
				},
			}

			const response = await fetch(url, options)

			if (!response.ok) {
				return data({status: 'error', result: await response.json()} as const, {
					status: response.status,
				})
			}

			const result = await response.json()

			return data({status: 'success', result} as const, {
				status: response.status,
			})
		}
		case 'enrichment_api': {
			const url = `https://api.enrichmentapi.io/person?linkedin_id=${email}&api_key=${process.env.ENRICHMENT_API_KEY}`

			const response = await fetch(url)

			if (!response.ok) {
				return data({status: 'error', result: await response.json()} as const, {
					status: response.status,
				})
			}

			const result = await response.json()

			return data({status: 'success', result} as const, {
				status: response.status,
			})
		}
		case 'coresignal': {
			const url = `https://api.coresignal.com/cdapi/v1/professional_network/employee/search/filter`
			const options = {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${process.env.CORESIGNAL_API_KEY}`,
				},
				body: JSON.stringify({
					name: email,
				}),
			}

			const response = await fetch(url, options)

			if (!response.ok) {
				return data({status: 'error', result: await response.json()} as const, {
					status: response.status,
				})
			}

			const result = (await response.json()) as Number[]

			const employees = await Promise.all(
				result.map(async id => {
					const collectUrl = `https://api.coresignal.com/cdapi/v1/professional_network/employee/collect/${id}`
					const collectOptions = {
						method: 'GET',
						headers: {
							'Content-Type': 'application/json',
							Authorization: `Bearer ${process.env.CORESIGNAL_API_KEY}`,
						},
					}

					const collectResponse = await fetch(collectUrl, collectOptions)
					if (!collectResponse.ok) {
						return data(
							{status: 'error', result: await collectResponse.json()} as const,
							{
								status: collectResponse.status,
							},
						)
					}

					return collectResponse.json()
				}),
			)

			return data({status: 'success', result: employees} as const, {
				status: response.status,
			})
		}
		case 'coresignal_linkedin': {
			const shortname = email.split('/').pop()
			const collectUrl = `https://api.coresignal.com/cdapi/v1/professional_network/employee/collect/${shortname}`
			const collectOptions = {
				method: 'GET',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${process.env.CORESIGNAL_API_KEY}`,
				},
			}

			const collectResponse = await fetch(collectUrl, collectOptions)
			if (!collectResponse.ok) {
				return data(
					{status: 'error', result: await collectResponse.json()} as const,
					{
						status: collectResponse.status,
					},
				)
			}

			return data(
				{status: 'success', result: await collectResponse.json()} as const,
				{
					status: collectResponse.status,
				},
			)
		}
	}
}

export default function Enrich() {
	const actionData = useActionData<typeof action>()

	const [form, fields] = useForm({
		id: 'enrich-form',
		lastResult: actionData?.status === 'error' ? actionData.result : undefined,
		constraint: getZodConstraint(FormSchema),
		onValidate({formData}) {
			return parseWithZod(formData, {schema: FormSchema})
		},
		defaultValue: {
			provider: 'apollo',
		},
	})
	const isPending = useIsPending()

	return (
		<div>
			<h1>Enrich Route</h1>
			<Form method="POST" {...getFormProps(form)}>
				<Field
					inputProps={{...getInputProps(fields.email, {type: 'email'})}}
					labelProps={{children: 'Email', htmlFor: fields.email.id}}
					errors={fields.email.errors}
				/>
				<Select
					defaultValue={fields.provider.initialValue}
					name={fields.provider.name}
				>
					<SelectTrigger className="mb-3">
						<SelectValue placeholder="Select a provider" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="apollo">Apollo</SelectItem>
						<SelectItem value="clearbit">Clearbit</SelectItem>
						<SelectItem value="contactout">Contactout</SelectItem>
						<SelectItem value="contactout_linkedin">
							Contactout (LinkedIn)
						</SelectItem>
						<SelectItem value="enrichment_api">
							Enrichment API (LinkedIn)
						</SelectItem>
						<SelectItem value="coresignal">Coresignal</SelectItem>
						<SelectItem value="coresignal_linkedin">
							Coresignal (LinkedIn)
						</SelectItem>
					</SelectContent>
				</Select>
				<Button type="submit" disabled={isPending}>
					{isPending ? 'Submitting...' : 'Submit'}
				</Button>
			</Form>
			{actionData?.status === 'error' ? (
				<pre className="bg-destructive/10 text-destructive rounded-md p-4 border border-destructive mt-5 text-sm !break-all overflow-hidden">
					{JSON.stringify(actionData.result, null, 2)}
				</pre>
			) : actionData?.status === 'success' ? (
				<pre className="bg-accent border rounded-md p-4 mt-5 text-sm !break-all overflow-hidden">
					{JSON.stringify(actionData.result, null, 2)}
				</pre>
			) : null}
		</div>
	)
}
