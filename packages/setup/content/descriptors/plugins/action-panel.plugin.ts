/**
 * Definition of `TActionPanelPlugin` (namespace `actionPanel`) — keeps a
 * control's `TActionPlugin` focused across its own teleported panel.
 *
 * Installed only on controls that combine `TActionPlugin` and `TDismissPlugin`
 * (after `DismissPluginDescriptor` and any overlay focus plugin that restores
 * focus to the host on close).
 */

import { definePlugin } from '../../../protected/define'
import { TActionPanelPlugin } from '@soxa-ui/plugins'

export const ActionPanelPluginDescriptor = definePlugin({
	ctor: TActionPanelPlugin,
	namespace: 'actionPanel',
	contribution: {},
})
