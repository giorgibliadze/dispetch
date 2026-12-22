// Notifications carry no business data. Every recipient reloads its authorized view.
export const DATA_CHANGED = "gatdispech:data-changed";
export const DATA_CHANNEL = "gatdispech-data";
export function notifyDataChanged() {
  window.dispatchEvent(new Event(DATA_CHANGED));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(DATA_CHANNEL);
    channel.postMessage(DATA_CHANGED);
    channel.close();
  }
}
