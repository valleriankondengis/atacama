// Event Emitter implementation for cross-plugin and system communication.
export const eventsApi = {
	// Internal registry for event subscribers
	_listeners: {} as Record<string, Function[]>,

	// Subscribes a callback to a specific system or custom event
	on: (eventName: string, callback: Function) => {
		if (!window.AtacamaAPI.events._listeners[eventName]) {
			window.AtacamaAPI.events._listeners[eventName] = [];
		}
		window.AtacamaAPI.events._listeners[eventName].push(callback);
	},

	// Unsubscribes a previously registered callback from an event
	off: (eventName: string, callback: Function) => {
		if (!window.AtacamaAPI.events._listeners[eventName]) return;
		window.AtacamaAPI.events._listeners[eventName] = window.AtacamaAPI.events._listeners[
			eventName
		].filter((cb: Function) => cb !== callback);
	},

	// Dispatches a custom event with optional payload to all listening plugins
	emit: (eventName: string, data?: any) => {
		if (window.AtacamaAPI.events._listeners[eventName]) {
			window.AtacamaAPI.events._listeners[eventName].forEach((cb: Function) => {
				try {
					cb(data);
				} catch (e) {
					console.error(`Error in event listener for ${eventName}`, e);
				}
			});
		}
	}
};
