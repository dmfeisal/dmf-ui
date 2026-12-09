// M28 calendar: the grid takes one tab stop on the selected day, the arrow, Home, End and Page keys move focus,
// month buttons page the view, and a click selects an available day, dispatches calendarchange and fills the hidden
// input. Days after the max are shown but unavailable and do not select. The Date Picker example on the same page
// uses a second Calendar, so the scenario always targets the first grid.
export async function run({page,baseURL,navigate,settle,resetBrowser}){
 const assert=(value,message)=>{if(!value)throw new Error(message);};
 const root='[data-docs-preview=calendar] [data-slot=calendar]';
 const caption=()=>page.evaluate(root=>document.querySelector(root+' [data-calendar-caption]')?.textContent,root);
 const tabStop=()=>page.evaluate(root=>document.querySelector(root+' [data-calendar-body] button[tabindex="0"]')?.dataset.calendarDay,root);
 const active=()=>page.evaluate(()=>document.activeElement?.dataset?.calendarDay??null);
 const value=()=>page.evaluate(root=>document.querySelector(root+' [data-calendar-value]')?.value,root);

 await resetBrowser();
 await navigate(`${baseURL}/components/calendar/`);
 await page.waitForFunction(root=>!!document.querySelector(root),root);
 assert(await caption()==='December 2026','Calendar does not show the selected month');
 assert(await tabStop()==='2026-12-09','The selected day is not the single tab stop');

 await page.evaluate(root=>document.querySelector(root+' [data-calendar-day="2026-12-09"]').focus(),root);
 await page.keyboard.press('ArrowRight');await settle();
 assert(await active()==='2026-12-10','ArrowRight did not move to the next day');
 await page.keyboard.press('ArrowDown');await settle();
 assert(await active()==='2026-12-17','ArrowDown did not move a week');
 await page.keyboard.press('Home');await settle();
 assert(await active()==='2026-12-13','Home did not move to the start of the week');
 await page.keyboard.press('End');await settle();
 assert(await active()==='2026-12-19','End did not move to the end of the week');

 await page.keyboard.press('PageDown');await settle();
 assert(await caption()==='January 2027','PageDown did not show the next month');
 assert(await active()==='2027-01-19','PageDown did not keep the day of the month');
 await page.keyboard.press('PageUp');await settle();
 assert(await caption()==='December 2026'&&await active()==='2026-12-19','PageUp did not return to December');

 await page.evaluate(root=>{window.__calendarChange=null;document.querySelector(root).addEventListener('calendarchange',event=>{window.__calendarChange=event.detail.value;});},root);
 await page.click(`${root} [data-calendar-day="2026-12-15"]`);await settle();
 assert(await value()==='2026-12-15','Clicking a day did not fill the hidden input');
 assert(await page.evaluate(()=>window.__calendarChange)==='2026-12-15','Selecting a day did not dispatch calendarchange');
 assert(await page.evaluate(root=>document.querySelector(root+' [data-calendar-day="2026-12-15"]').dataset.selected==='true',root),'The chosen day is not marked selected');

 await page.click(`${root} [data-calendar-next]`);await settle();
 assert(await caption()==='January 2027','The next button did not show January');
 // The day is pointer-inert (pointer-events-none), so the click is dispatched directly to prove the handler ignores it.
 await page.evaluate(root=>document.querySelector(root+' [data-calendar-day="2027-01-05"]').click(),root);await settle();
 assert(await value()==='2026-12-15','An unavailable day after max was selected');
 assert(await page.evaluate(root=>document.querySelector(root+' [data-calendar-day="2027-01-05"]').getAttribute('aria-disabled')==='true',root),'Days after max are not marked unavailable');
 await page.click(`${root} [data-calendar-prev]`);await settle();
 assert(await caption()==='December 2026','The previous button did not return to December');

 // A Calendar inside a Popover is portalled outside its form, so its hidden input must name the form by id.
 const pickerForm=await page.evaluate(()=>document.querySelector('[data-slot=popover-content] [data-calendar-value]')?.form?.id??null);
 assert(pickerForm==='docs-date-picker-form','The Date Picker calendar input does not belong to its form');

 // A form reset returns a Calendar to its authored selection and month. The documented grid is not inside a form, so
 // the check adds a copy inside a form and binds it through the page-load hook, as a page would after a swap.
 const copy='#calendar-reset-check [data-slot=calendar]';
 await page.evaluate(root=>{
  const original=document.querySelector(root);
  const form=document.createElement('form');
  form.id='calendar-reset-check';
  form.append(original.cloneNode(true));
  original.parentNode.insertBefore(form,original.nextSibling);
  document.dispatchEvent(new Event('astro:page-load'));
 },root);
 await page.evaluate(copy=>document.querySelector(copy+' [data-calendar-day="2026-12-15"]').click(),copy);await settle();
 const copyValue=()=>page.evaluate(copy=>document.querySelector(copy+' [data-calendar-value]').value,copy);
 assert(await copyValue()==='2026-12-15','The copy did not select 2026-12-15 before the reset');
 await page.evaluate(()=>document.getElementById('calendar-reset-check').reset());await settle();
 assert(await copyValue()==='2026-12-09','A form reset did not restore the authored value');
 assert(await page.evaluate(copy=>document.querySelector(copy+' [data-calendar-body] button[tabindex="0"]')?.dataset.calendarDay,copy)==='2026-12-09','A form reset did not restore the tab stop');
}
