import { useState, useMemo } from 'react'
import { Settings02Icon, PlusSignIcon } from '@hugeicons/react'
import { Trash2 } from 'lucide-react'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from '~/components/ui/dialog'
import { Card, CardHeader, CardTitle, CardContent } from '~/components/ui/card'
import { Button } from '~/components/ui/button'
import { ScrollArea } from '~/components/ui/scroll-area'
import {Label} from '~/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { type LoaderReturnType } from '~/routes/settings+/integrations'

export function DialogMappingCrmFields({
	connection,
}: {
	connection: LoaderReturnType['connections'][number]
}) {
	const [map, setMap] = useState<Array<{ from: string, type: 'link' | 'add' | 'substract', to: string }>>([]);
	const unifiedContactFields = ['name'];
	const userCrmCustomFields = ['test'];
	const localistaFormEditContactFields = ['firstName', 'lastName'];

	const isBtnDisabled = useMemo(() => {
		return true;
	}, [map])

	const onAddMapping = () => {
		const newMap = [...map];

		newMap.push({from: '', type: 'link', to: ''});
		setMap(newMap);
	}

	return (
		<Dialog>
			<DialogTrigger as-child>
				<Button variant="default" size="icon">
					<Settings02Icon size="14" />
				</Button>
			</DialogTrigger>
			<DialogContent className="w-11/12 sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle className="text-center">Configure mapping fields for {connection.providerName}</DialogTitle>
					<DialogDescription className="text-center">In order to update datas to your CRM you must linked some Localista form fields</DialogDescription>
				</DialogHeader>
				<ScrollArea className="max-h-[800px]">
					{
						map.length === 0 ?
							<div className="text-lg text-muted-foreground flex justify-center items-center h-full">No mapping, start to add mapping.</div>
							: (
								map.map((item, index) => <Card key={index} className="mb-4">
									<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
										<CardTitle className="text-sm font-medium">Mapping {index + 1}</CardTitle>
										<Button variant="ghost" size="icon">
											<Trash2 className="w-4 h-4" />
										</Button>
									</CardHeader>
									<CardContent>
										<div className="flex items-center space-x-2">
											<div className="space-y-2 flex-grow">
												<Label htmlFor={`source-field-crm-${index}`}>Crm fields</Label>
												<Select>
													<SelectTrigger id={`source-field-crm-${index}`}>
														<SelectValue placeholder="Select CRM field"/>
													</SelectTrigger>
													<SelectContent>
														{
															unifiedContactFields.concat(userCrmCustomFields).map(field => <SelectItem key={field} value={field}>{field}</SelectItem>)
														}
													</SelectContent>
												</Select>
											</div>
											<span>→</span>
											<div className="space-y-2 flex-grow">
												<Label htmlFor={`source-field-localista-${index}`}>Localista fields</Label>
												<Select>
													<SelectTrigger id={`source-field-localista-${index}`}>
														<SelectValue placeholder="Select Localista field"/>
													</SelectTrigger>
													<SelectContent>
														{
															localistaFormEditContactFields.map(field => <SelectItem key={field} value={field}>{field}</SelectItem>)
														}
													</SelectContent>
												</Select>
											</div>
										</div>
									</CardContent>
								</Card>)
							)
					}
				</ScrollArea>
				<div className="flex items-center justify-between">
					<Button variant="outline" onClick={onAddMapping}><PlusSignIcon size="14" /> Add mapping</Button>
					<Button disabled={isBtnDisabled}>Save changes</Button>
				</div>
			</DialogContent>
		</Dialog>
	);
}

