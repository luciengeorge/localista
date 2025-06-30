import {useHydrated} from '@/hooks/use-hydrated'
import {useNonce} from '@/providers/nonce_provider'
import {cn} from '@/utils/misc/misc'
import {
	ArrowTurnBackwardIcon,
	ArrowTurnForwardIcon,
	CodeIcon,
	LeftToRightListBulletIcon,
	LeftToRightListNumberIcon,
	Link04Icon,
	QuoteDownIcon,
	SourceCodeIcon,
	TextBoldIcon,
	TextClearIcon,
	TextItalicIcon,
	TextStrikethroughIcon,
	TextUnderlineIcon,
} from '@hugeicons/react'
import LinkExtension from '@tiptap/extension-link'
import PlaceholderExtension from '@tiptap/extension-placeholder'
import TextStyleExtension from '@tiptap/extension-text-style'
import UnderlineExtension from '@tiptap/extension-underline'
import {TextSelection} from '@tiptap/pm/state'
import {type Editor, EditorContent, useEditor} from '@tiptap/react'
import StarterKitExtension from '@tiptap/starter-kit'
import * as linkify from 'linkifyjs'
import React, {useCallback, useEffect, useState} from 'react'
import {toast} from 'sonner'
import {Button, buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from './ui/dialog'
import {Input} from './ui/input'
import {Label} from './ui/label'
import {Skeleton} from './ui/skeleton'
import {ToggleGroup, ToggleGroupItem} from './ui/toggle-group'

export interface EditorProps extends React.ComponentProps<'div'> {
	textareaProps: React.TextareaHTMLAttributes<HTMLTextAreaElement>
	field: {
		value: string | undefined
		change: React.Dispatch<React.SetStateAction<string | undefined>>
		focus: () => void
		blur: () => void
	}
}

const extensions = [
	TextStyleExtension,
	UnderlineExtension,
	StarterKitExtension,
	PlaceholderExtension.configure({
		placeholder: 'Write something...',
		emptyEditorClass: 'text-slate-400',
	}),
	LinkExtension.configure({
		protocols: ['mailto', 'http', 'https', 'tel'],
		autolink: true,
		openOnClick: true,
		linkOnPaste: true,
		defaultProtocol: 'http',
		HTMLAttributes: {
			class: cn(buttonVariants({variant: 'link'}), 'p-0 !h-auto'),
			target: '_blank',
		},
		validate(url) {
			return linkify.test(url)
		},
	}),
]

function TipTapMenuBar({editor}: {editor: Editor}) {
	const [open, setOpen] = useState(false)
	const [href, setHref] = useState('')

	const handleRemoveLink = useCallback(() => {
		if (!editor) return

		editor.chain().focus().unsetLink().run()
		setOpen(false)
	}, [editor])

	const onOpenChange = useCallback(
		(open: boolean) => {
			setOpen(open)
			setHref(editor?.getAttributes('link')?.href)
		},
		[editor],
	)
	const onChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
		setHref(event.target.value)
	}, [])

	const handleLink = useCallback(() => {
		const content = editor.state.selection.content().content
		const selection = editor.state.selection
		if (!editor.isActive('link') && !selection.empty) {
			const selectedText = content.textBetween(
				0,
				Math.min(content.size, selection.to),
			)
			if (linkify.test(selectedText)) {
				const href = selectedText.includes('http')
					? selectedText
					: `http://${selectedText}`
				editor.chain().focus().setLink({href}).run()
			} else {
				toast.error('Please select a valid URL to create a link')
			}
		} else {
			setHref(editor?.getAttributes('link')?.href)
			setOpen(true)
		}
	}, [editor, setHref, setOpen])

	const onSubmit = useCallback(
		(event: React.FormEvent<HTMLFormElement>) => {
			event.preventDefault()
			const selection = editor.state.selection
			if (editor.isActive('link') && !selection.empty) {
				if (linkify.test(href)) {
					editor.chain().focus().setLink({href}).run()
					setOpen(false)
				} else {
					toast.error('Please enter a valid URL')
				}
			}
		},
		[editor, href],
	)

	if (!editor) {
		return <Skeleton className="h-20 w-full" />
	}

	return (
		<>
			<Dialog open={open} onOpenChange={onOpenChange}>
				<DialogContent className="sm:max-w-[425px]">
					<DialogHeader>
						<DialogTitle>Edit link</DialogTitle>
					</DialogHeader>
					<form onSubmit={onSubmit}>
						<div className="flex flex-col gap-4 py-4">
							<div className="flex flex-col gap-3">
								<Label htmlFor="link">Link</Label>
								<Input
									id="link"
									value={href}
									className="col-span-3"
									onChange={onChange}
								/>
							</div>
						</div>
						<DialogFooter>
							<Button
								type="button"
								variant="link"
								className="px-0 text-accent-foreground hover:text-primary"
								onClick={handleRemoveLink}
							>
								Remove link
							</Button>
							<Button
								type="button"
								variant="default"
								onClick={() => setOpen(false)}
							>
								Cancel
							</Button>
							<Button type="submit">Save</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
			<div className="mx-auto w-full">
				<ToggleGroup type="multiple">
					<ToggleGroupItem
						type="button"
						onClick={() => editor.chain().focus().toggleBold().run()}
						disabled={!editor.can().chain().focus().toggleBold().run()}
						value="bold"
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('bold'),
						})}
					>
						<TextBoldIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="italic"
						onClick={e => {
							e.preventDefault()
							editor.chain().focus().toggleItalic().run()
						}}
						disabled={!editor.can().chain().focus().toggleItalic().run()}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('italic'),
						})}
					>
						<TextItalicIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="underline"
						onClick={() => editor.chain().focus().toggleUnderline().run()}
						disabled={!editor.can().chain().focus().toggleUnderline().run()}
						className={cn({
							'bg-accent text-accent-foreground': editor.isActive('underline'),
						})}
					>
						<TextUnderlineIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="strike"
						onClick={() => editor.chain().focus().toggleStrike().run()}
						disabled={!editor.can().chain().focus().toggleStrike().run()}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('strike'),
						})}
					>
						<TextStrikethroughIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="code"
						onClick={() => editor.chain().focus().toggleCode().run()}
						disabled={!editor.can().chain().focus().toggleCode().run()}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('code'),
						})}
					>
						<SourceCodeIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="clear"
						onClick={() => editor.chain().focus().unsetAllMarks().run()}
						className="shadow-none"
					>
						<TextClearIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="paragraph"
						onClick={() => editor.chain().focus().setParagraph().run()}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('paragraph'),
						})}
					>
						P
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="heading1"
						onClick={() =>
							editor.chain().focus().toggleHeading({level: 1}).run()
						}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('heading', {
								level: 1,
							}),
						})}
					>
						H1
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="heading2"
						onClick={() =>
							editor.chain().focus().toggleHeading({level: 2}).run()
						}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('heading', {
								level: 2,
							}),
						})}
					>
						H2
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="heading3"
						onClick={() =>
							editor.chain().focus().toggleHeading({level: 3}).run()
						}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('heading', {
								level: 3,
							}),
						})}
					>
						H3
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="heading4"
						onClick={() =>
							editor.chain().focus().toggleHeading({level: 4}).run()
						}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('heading', {
								level: 4,
							}),
						})}
					>
						H4
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="heading5"
						onClick={() =>
							editor.chain().focus().toggleHeading({level: 5}).run()
						}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('heading', {
								level: 5,
							}),
						})}
					>
						H5
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="heading6"
						onClick={() =>
							editor.chain().focus().toggleHeading({level: 6}).run()
						}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('heading', {
								level: 6,
							}),
						})}
					>
						H6
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="link"
						onClick={handleLink}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('link'),
						})}
					>
						<Link04Icon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="bulletList"
						onClick={() => editor.chain().focus().toggleBulletList().run()}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('bulletList'),
						})}
					>
						<LeftToRightListBulletIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="orderedList"
						onClick={() => editor.chain().focus().toggleOrderedList().run()}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground':
								editor.isActive('orderedList'),
						})}
					>
						<LeftToRightListNumberIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="blockquote"
						onClick={() => editor.chain().focus().toggleCodeBlock().run()}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('codeBlock'),
						})}
					>
						<CodeIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="blockquote"
						onClick={() => editor.chain().focus().toggleBlockquote().run()}
						className={cn('shadow-none', {
							'bg-accent text-accent-foreground': editor.isActive('blockquote'),
						})}
					>
						<QuoteDownIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="undo"
						onClick={() => editor.chain().focus().undo().run()}
						disabled={!editor.can().chain().focus().undo().run()}
					>
						<ArrowTurnBackwardIcon className="size-4" />
					</ToggleGroupItem>
					<ToggleGroupItem
						type="button"
						value="redo"
						onClick={() => editor.chain().focus().redo().run()}
						disabled={!editor.can().chain().focus().redo().run()}
					>
						<ArrowTurnForwardIcon className="size-4" />
					</ToggleGroupItem>
				</ToggleGroup>
			</div>
		</>
	)
}

export const TipTapEditor = React.forwardRef<HTMLDivElement, EditorProps>(
	({className, textareaProps, field, ...props}, ref) => {
		const {value} = textareaProps
		console.log('value', value)
		const hydrated = useHydrated()
		const nonce = useNonce()
		const editor = useEditor({
			extensions,
			immediatelyRender: false,
			content: field?.value ?? '',
			injectCSS: false,
			injectNonce: nonce,
			parseOptions: {
				preserveWhitespace: 'full',
			},
			onUpdate({editor}) {
				field?.change(editor.getHTML())
			},
			onBlur() {
				field?.blur()
			},
			onFocus() {
				field?.focus()
			},
		})

		useEffect(() => {
			if (editor && value !== editor.getHTML()) {
				const {from, to} = editor.state.selection

				editor.commands.setContent((value as string) ?? '', false, {
					preserveWhitespace: 'full',
				})

				const newFrom = Math.min(from, editor.state.doc.content.size)
				const newTo = Math.min(to, editor.state.doc.content.size)
				const textSelection = new TextSelection(
					editor.state.doc.resolve(newFrom),
					editor.state.doc.resolve(newTo),
				)
				editor.view.dispatch(editor.state.tr.setSelection(textSelection))
			}
		}, [editor, value])

		if (!hydrated || !editor) {
			return <Skeleton className="h-60 w-full" />
		}

		return (
			<>
				<style>
					{`
          .ProseMirror * {
  white-space: pre-wrap;
  word-wrap: break-word;
}
          `}
				</style>
				<div
					role="button"
					tabIndex={0}
					aria-label="Focus editor"
					className={cn(
						'relative flex min-h-[240px] flex-col gap-4 rounded-md border border-border bg-accent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 has-[.ProseMirror-focused]:!border-input has-[.ProseMirror-focused]:!outline-none has-[.ProseMirror-focused]:!ring-1 has-[.ProseMirror-focused]:!ring-ring',
						className,
					)}
					onClick={() => editor?.chain().focus()}
					onKeyDown={e => {
						if ((e.key === 'Enter' || e.key === ' ') && !editor?.isFocused) {
							e.preventDefault()
							editor?.chain().focus()
						}
					}}
					{...props}
				>
					<TipTapMenuBar editor={editor} />
					<EditorContent
						label="description"
						editor={editor}
						required={textareaProps.required}
						value={field.value}
						defaultValue={field.value ?? textareaProps.defaultValue}
						placeholder={textareaProps.placeholder}
						form={textareaProps.form}
						id={textareaProps.id}
						name={textareaProps.name}
						ref={ref}
						className={cn('w-full pb-10')}
					/>
				</div>
			</>
		)
	},
)
TipTapEditor.displayName = 'TipTapEditor'
