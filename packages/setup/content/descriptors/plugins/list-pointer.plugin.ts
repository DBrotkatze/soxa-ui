/**
 * Declares the hover event for external collections that opt into TListPointerPlugin.
 */

import { TListPointerPlugin } from '@soxa-ui/plugins'
import { definePlugin } from '../../../protected/define'

export const ListPointerPluginDescriptor = definePlugin({
	ctor: TListPointerPlugin,
	namespace: 'listPointer',
	contribution: {
		events: ['change:hover'],
	},
})
