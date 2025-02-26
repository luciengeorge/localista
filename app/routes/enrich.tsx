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
	firstName: z.string(),
	lastName: z.string(),
	company: z.string().optional(),
	provider: z
		.enum(['apollo', 'contactout', 'coresignal', 'people_data_labs'])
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

	const {firstName, lastName, company, provider} = submission.value

	switch (provider) {
		case 'apollo': {
			const url = `https://api.apollo.io/api/v1/people/match?first_name=${firstName}&last_name=${lastName}&organization_name=${company}`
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
		case 'contactout': {
			const url = 'https://api.contactout.com/v1/people/search'
			const options = {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Authorization: 'basic',
					token: process.env.CONTACTOUT_API_KEY,
				},
				body: JSON.stringify({
					name: `${firstName} ${lastName}`,
					company: [company],
				}),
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
		case 'coresignal': {
			const url = `https://api.coresignal.com/cdapi/v1/professional_network/employee/search/filter`
			const options = {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${process.env.CORESIGNAL_API_KEY}`,
				},
				body: JSON.stringify({
					name: `${firstName} ${lastName}`,
					experience_company_name: company,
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
		case 'people_data_labs': {
			const url = `https://api.peopledatalabs.com/v5/person/enrich?name=${firstName} ${lastName}&company=${company}`
			const options = {
				headers: {
					'x-api-key': process.env.PEOPLE_DATA_LABS_API_KEY,
					'Content-Type': 'application/json',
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
				<div className="grid grid-cols-3 gap-4">
					<Field
						inputProps={{...getInputProps(fields.firstName, {type: 'text'})}}
						labelProps={{children: 'First Name', htmlFor: fields.firstName.id}}
						errors={fields.firstName.errors}
					/>
					<Field
						inputProps={{...getInputProps(fields.lastName, {type: 'text'})}}
						labelProps={{children: 'Last Name', htmlFor: fields.lastName.id}}
						errors={fields.lastName.errors}
					/>
					<Field
						inputProps={{...getInputProps(fields.company, {type: 'text'})}}
						labelProps={{children: 'Company', htmlFor: fields.company.id}}
						errors={fields.company.errors}
					/>
				</div>
				<Select
					defaultValue={fields.provider.initialValue}
					name={fields.provider.name}
				>
					<SelectTrigger className="mb-3">
						<SelectValue placeholder="Select a provider" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="apollo">Apollo</SelectItem>
						<SelectItem value="contactout">Contactout</SelectItem>
						<SelectItem value="coresignal">Coresignal</SelectItem>
						<SelectItem value="people_data_labs">People Data Labs</SelectItem>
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
