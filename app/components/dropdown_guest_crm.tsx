import { useCallback, useEffect, useMemo, useState } from 'react'
import { UserAdd01Icon } from '@hugeicons/react'
import { Loader2 } from 'lucide-react'
import { useFetcher, useLoaderData } from '@remix-run/react'
import { type MarketingMember } from '@unified-api/typescript-sdk/sdk/models/shared'
import { type ColumnDef } from "@tanstack/react-table"
import { loader as loaderGuestRoute } from '~/routes/events+/$id+/guests'
import { loader } from '~/routes/api+/oauth+/campaigns'
import {
	MenubarContent,
	MenubarItem,
	MenubarMenu,
	MenubarTrigger,
	MenubarSub,
	MenubarSubTrigger,
	MenubarSubContent,
} from './ui/menubar'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog'
import { Button } from './ui/button'
import { DataTable } from './data_table'
import { Checkbox } from './checkbox'
import { SALESFORCE_PROVIDER_NAME } from './provider_connection_form'

export function DropdownGuestCrm({ }) {
	const { connections } = useLoaderData<typeof loaderGuestRoute>();
	const fetcherCampaigns = useFetcher<typeof loader>();
	const fetcherEvents = useFetcher<typeof loader>()
	const fetcherDataTable = useFetcher<typeof loader>();
	console.log(fetcherDataTable.data);

	const [isDialogOpen, setIsDialogOpen] = useState(false);

	const isLoading = useMemo(() => fetcherCampaigns.state !== 'idle' && fetcherEvents.state !== 'idle', [fetcherCampaigns]);
	const dropdownContent = useMemo(() => ([
		{
			value: 'Campaigns',
			childs: Array.isArray(fetcherCampaigns.data) ? fetcherCampaigns.data : [],
			unifiedModule: 'member',
		},
		{
			value: 'Events',
			childs: Array.isArray(fetcherEvents.data) ? fetcherEvents.data : [],
		},
		{
			value: 'Deals',
			unifiedModule: 'deal',
		},
		{
			value: 'Contacts',
			unifiedModule: 'contact'
		},
		{
			value: 'Candidate',
			unifiedModule: 'candidate',
			disabled: connections?.providerName === SALESFORCE_PROVIDER_NAME,
		},
		{
			value: 'Leads',
			unifiedModule: 'lead',
		},
	]), [fetcherCampaigns, fetcherEvents, connections]);

	const onSelect = useCallback((index: number, childIndex?: number, queryParams?: Record<string, string>) => {
		setIsDialogOpen(true);
		const queryParamsStringify = queryParams ? new URLSearchParams(queryParams).toString() : '';

		if (childIndex != undefined) {
			fetcherDataTable.load(`/api/oauth/list/${dropdownContent[index].unifiedModule}?${queryParamsStringify}`);
			return;
		}

		fetcherDataTable.load(`/api/oauth/list/${dropdownContent[index].unifiedModule}?${queryParamsStringify}`);
	}, [dropdownContent]);

	const columns: ColumnDef<MarketingMember>[] = [
		{
			id: 'select',
			header: ({ table }) => (
				<Checkbox
					checked={
						table.getIsAllPageRowsSelected() ||
						(table.getIsSomePageRowsSelected() && "indeterminate")
					}
					onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
					aria-label="Select all"
				/>
			),
			cell: ({ row }) => (
				<Checkbox
					checked={row.getIsSelected()}
					onCheckedChange={(value) => row.toggleSelected(!!value)}
					aria-label="Select row"
				/>
			),
			enableHiding: false,
			enableSorting: false,
		},
		{
			accessorKey: 'name',
			enableSorting: true,
			sortingFn: 'basic',
			header: ({ column }) => <div className='text-left capitalize'>{ column.id }</div>,
			cell: ({ row, column }) => <div>{ row.getValue(column.id) }</div>
		},
	]

	useEffect(() => {
		fetcherCampaigns.load('/api/oauth/list')
		fetcherEvents.load('/api/oauth/list/event');
	}, [])

	return (
		<>
			<Dialog open={isDialogOpen} onOpenChange={value => setIsDialogOpen(value)}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Import Contact</DialogTitle>
					</DialogHeader>
					<DataTable isFetching={fetcherDataTable.state !== 'idle'} columns={columns} data={fetcherDataTable.data} />
					<DialogFooter className="flex justify-end items-center">
						<Button>Import</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
			<MenubarMenu>
				<MenubarTrigger className={{ "cursor-pointer": !isLoading }} disabled={isLoading}>
					<UserAdd01Icon className="size-4 mr-2" /> <span>Add from CRM campaigns</span> {isLoading && <Loader2 className="animate-spin size-4 ml-4" />}
				</MenubarTrigger>
				<MenubarContent>
					{
						dropdownContent.map((item, i) => {
							if (item.disabled) {
								return null;
							} else if (item.childs) {
								return (
									<MenubarSub key={i}>
										<MenubarSubTrigger>{item.value}</MenubarSubTrigger>
										<MenubarSubContent>
											{
												item.childs.map((data, _) => {
													if (item.unifiedModule === 'member') return <MenubarItem key={_} onSelect={() => onSelect(i, _, { listId: data.id })}>{data.name}</MenubarItem>;
													
													const eventDescriptionType = ['task', 'call', 'meeting', 'note'].find((i) => data[i]);
													return <MenubarItem key={_} onSelect={() => onSelect(i, _)}>type: {data.type}, description: {eventDescriptionType ? data[eventDescriptionType].description : ''}</MenubarItem>
												})
											}
										</MenubarSubContent>
									</MenubarSub>
								);
							} else {
								return <MenubarItem key={i} onSelect={() => onSelect(i)}>{item.value}</MenubarItem>
							}
						})
					}
				</MenubarContent>
			</MenubarMenu>
		</>
	);
};
