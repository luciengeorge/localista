/* eslint-disable react/jsx-no-leaked-render */
import { useCallback, useEffect, useState } from "react"
// zod / conform
import {z} from 'zod';
import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
// utils
import { getContrastingTextColor } from "~/utils/colors";
// libraries
import { HexColorPicker } from "react-colorful"
// components
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Select, SelectTrigger, SelectItem, SelectValue, SelectContent, SelectLabel, SelectGroup } from "~/components/ui/select"
import { Input } from "~/components/ui/input"
import { Button } from "~/components/ui/button"

const availableFonts = ['Arial', 'Helvetica', 'Times New Roman'] // temp font list

const hexColorRegexp = /^#[a-zA-Z0-9]{4,6}$/
const EventConfigSchema = z.object({
  primaryColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
  secondaryColor: z.string().regex(hexColorRegexp, 'Invalid color format'),
  font: z.enum(availableFonts as [string, ...string[]])
})

interface Props {
  close?: () => void,
  className?: string
}

const CustomisePageForm: React.FC<Props> = ({className, close}) => {

  const closeOnOutsideClick = useCallback((e: MouseEvent) => {
    if (!close) return
    if (e.target) {
      const target = (e.target as HTMLElement);
      if (target.id !== 'customise-event-page-modal' && !target.closest('#customise-event-page-modal')) {
        close();
      }
    }
  }, [close])

  const closePalletesOnOutsideClick = useCallback((e: MouseEvent) => {
    if (e.target) {
      const target = (e.target as HTMLElement);
      if (target.id !== 'primary-color-pallete'
          && target.id !== 'primary-color-pallete-toggle'
          && !target.closest('#primary-color-pallete')) {
        console.log('would have closed primary pallete with target,', target);
        setPrimaryColorPalleteOpen(false)
      }
      if (target.id !== 'secondary-color-pallete'
          && target.id !== 'secondary-color-pallete-toggle'
          && !target.closest('#secondary-color-pallete')) {
        console.log('would have closed secondary pallete with target,', target);
        setSecondaryColorPalleteOpen(false)
      }
    }
  }, [])

  useEffect(() => {
    if (!close) return
    document.body.classList.add('!pointer-events-auto');

    const clickHandlers = [closeOnOutsideClick, closePalletesOnOutsideClick]
    for (const handler of clickHandlers) {
      document.addEventListener('click', handler)
    }

    return () => {
      for (const handler of clickHandlers) {
        document.removeEventListener('click', handler)
      }
      document.body.classList.remove('!pointer-events-auto');
    }
  }, [close, closeOnOutsideClick, closePalletesOnOutsideClick])

  const [form, fields] = useForm({
    id: "customise-page-form",
    constraint: getZodConstraint(EventConfigSchema), // Apply Zod validation
    defaultValue: {
      primaryColor: "#ffffff", // You can set default values here
      secondaryColor: "#000000",
      font: "Arial",
    },
    onValidate({ formData }) {
      return parseWithZod(formData, { schema: EventConfigSchema });
    },
  });

  const primaryColorControl = useInputControl(fields.primaryColor);
  const [primaryColorPalleteOpen, setPrimaryColorPalleteOpen] = useState<boolean>(false)

  const secondaryColorControl = useInputControl(fields.secondaryColor);
  const [secondaryColorPalleteOpen, setSecondaryColorPalleteOpen] = useState<boolean>(false)

  // const fontControl = useInputControl(fields.font);

  return (
    <Card id="customise-event-page-modal" className={`${className} w-fit`}>
      <CardHeader>
        <CardTitle className="whitespace-nowrap">Customise Event Page</CardTitle>
      </CardHeader>
      <CardContent>
      <form {...getFormProps(form)} method="POST">
          <div className="mb-4">
            <label htmlFor={fields.primaryColor.id}>Primary Color</label>
            <div className="relative w-fit h-fit">
              <Input
                {...getInputProps(fields.primaryColor, { type: 'text'})}
                id={fields.primaryColor.id}
                defaultValue={'#ea560c'}
                onChange={(e) => primaryColorControl.change(e.target.value)}
                className={getContrastingTextColor(primaryColorControl.value || '#ea560c')}
                style={{backgroundColor: primaryColorControl.value || '#ea560c'}}
              />
              <button type='button' id={`primary-color-pallete-toggle`}
                onClick={() => setPrimaryColorPalleteOpen(!primaryColorPalleteOpen)}
                className="absolute right-2 top-1/2 -translate-y-1/2"
              >
                🎨
              </button>
              <HexColorPicker
                id={`primary-color-pallete`}
                color={primaryColorControl.value}
                onChange={primaryColorControl.change}
                className={`${primaryColorPalleteOpen ? '' : 'opacity-0 pointer-events-none touch-none'}
                            !absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]`}/>
            </div>
            {fields.primaryColor.errors && (
              <p className="text-red-500">{fields.primaryColor.errors[0]}</p>
            )}
          </div>

          {/* Secondary Color Input */}
          <div className="mb-4">
            <label htmlFor={fields.secondaryColor.id}>Secondary Color</label>
            <div className="relative w-fit h-fit">
              <Input
                {...getInputProps(fields.secondaryColor, { type: 'text'})}
                id={fields.secondaryColor.id}
                defaultValue={'#FFFF'}
                onChange={(e) => secondaryColorControl.change(e.target.value)}
                className={getContrastingTextColor(secondaryColorControl.value || '#000000')}
                style={{backgroundColor: secondaryColorControl.value || '#000000'}}
              />
              <button type='button' id={`secondary-color-pallete-toggle`}
                onClick={() => setSecondaryColorPalleteOpen(!secondaryColorPalleteOpen)}
                className="absolute right-2 top-1/2 -translate-y-1/2"
              >
                🎨
              </button>
              <HexColorPicker
                id={`secondary-color-pallete`}
                color={secondaryColorControl.value}
                onChange={secondaryColorControl.change}
                className={`${secondaryColorPalleteOpen ? '' : 'opacity-0 pointer-events-none touch-none'}
                            !absolute bottom-0 right-0 translate-y-[calc(100%+8px)] z-[2]`}/>
            </div>
            {fields.secondaryColor.errors && (
              <p className="text-red-500">{fields.secondaryColor.errors[0]}</p>
            )}
          </div>

          {/* Font Input */}
          <div className="flex flex-col mb-4">
            <label htmlFor={fields.font.id}>Font 🔠</label>
            <Select {...getInputProps(fields.font, { type: 'text'})}>
              <SelectTrigger onClick={(e) => false}>
                <SelectValue placeholder="Select a font" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Fonts</SelectLabel>
                  {availableFonts.map((font) => (
                    <SelectItem key={`font-option-${font}`} value={font}>{font}</SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
            {fields.font.errors && (
              <p className="text-red-500">{fields.font.errors[0]}</p>
            )}
          </div>
          <div className="flex items-center gap-x-2">
            <Button type="submit">Save Changes</Button>
            <Button type="button" variant='default'
              onClick={() => close ? close() : null}
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

export default CustomisePageForm
