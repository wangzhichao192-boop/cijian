const svg=paths=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
export const translateIcon=svg('<path d="M3 5h12M9 3v2M5 5c1 5 4 8 8 10M13 5c-1 5-4 8-8 10M13 21l4-10 4 10M14.5 17h5"/>');
export const audioIcon=svg('<path d="m11 5-5 4H3v6h3l5 4zM15 8c2 2 2 6 0 8M18 5c4 4 4 10 0 14"/>');
const cloudIcon=svg('<path d="M7 18h10a4 4 0 0 0 0-8h-.4A6 6 0 0 0 5 8.7 4.7 4.7 0 0 0 2 13a5 5 0 0 0 5 5Z"/><path d="m9 13 2 2 4-4"/>');
export function showSyncStatus(el,message,bad=false){if(!el)return;el.innerHTML=cloudIcon+'<span class="sync-alert" aria-hidden="true">!</span>';el.title=message+' · 点击重试同步';el.setAttribute('aria-label',el.title);el.dataset.error=String(bad);}
