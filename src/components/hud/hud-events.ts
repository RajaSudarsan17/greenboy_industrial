export const DATASHEETS_EVENT = 'mx:datasheets';

export function openDatasheets(productId?: string) {
  window.dispatchEvent(new CustomEvent(DATASHEETS_EVENT, { detail: { productId } }));
}
