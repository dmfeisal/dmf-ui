import type {ComponentDoc, Guide} from './documentation';

export const dashboardComponents: ComponentDoc[] = [
 {slug:'calendar',name:'Calendar',category:'Forms',description:'A month grid for choosing a day, with keyboard navigation and optional limits.',usage:`import { Calendar } from 'dmf-ui/calendar';\n\n<Calendar\n  label="Delivery date"\n  selected="2026-12-09"\n  min="2026-12-01"\n  max="2026-12-31"\n  today="2026-12-09"\n  name="delivery"\n/>\n\n<script>\n  document.addEventListener('calendarchange', event => console.log(event.detail.value));\n</script>`,options:[['label','string','None (required)'],['month','string (YYYY-MM or YYYY-MM-DD)','Month of selected'],['selected','string (YYYY-MM-DD)','None'],['min','string (YYYY-MM-DD)','None'],['max','string (YYYY-MM-DD)','None'],['today','string (YYYY-MM-DD)','None'],['name','string','None'],['form','string (id of a form)','None'],['locale','string','en-US']],notes:['Renders as a table with role grid. Only one day takes Tab focus; the arrow keys move between days, Home and End move to the start and end of the week, and PageUp and PageDown move by month (with Shift, by year).','Clicking a day or pressing Enter on it selects it. The root dispatches a calendarchange event with detail.value, and the hidden input named by name holds the value for a form.','Days before min and after max are shown but unavailable (aria-disabled), so the grid keeps its shape.','Dates are ISO strings and all arithmetic runs in UTC, so the grid does not shift with the viewer\'s time zone.','Weeks start on Sunday. Days outside the month are left blank rather than shown as neighbouring-month days.','Inside a Popover the Calendar renders outside its form, so the hidden input would not submit. Pass form with the id of the form that should receive the value; the Date Picker example does this.','Pass today when you want it marked. The component does not read the clock, so the server render matches the client render.','Date Picker is a composition, not a separate family, as in the shadcn/ui documentation: a Popover trigger that holds this Calendar. The popover content is portalled to the end of the page, so listen for calendarchange on the document, not on the picker root. Write the chosen day into the trigger text, as the preview on this page does.']},
 {slug:'chart',name:'Chart',category:'Data Display',description:'Bar and line charts drawn as SVG from data you pass in, with a table of the same numbers.',usage:`import { Chart } from 'dmf-ui/chart';\n\n<Chart\n  label="Orders by week"\n  type="bar"\n  labels={['Week 1', 'Week 2', 'Week 3']}\n  series={[\n    { name: 'Completed', values: [120, 98, 143] },\n    { name: 'Returned', values: [4, 6, 3] },\n  ]}\n/>`,options:[['label','string (required)','None'],['labels','string[] (required)','None'],['series','{ name, values }[] (required)','None'],['type','\'bar\' | \'line\'','bar'],['height','number','240'],['locale','string','en-US']],notes:['The chart draws on the server as SVG. It needs no chart library and no JavaScript, so it prints and reads the same as it looks.','Colours come from the chart tokens (--chart-1 to --chart-5). A sixth series reuses the first colour, so keep to five series or fewer.','The SVG is role img with the label as its name. A View data disclosure gives the same numbers as a table for screen readers and for checking exact values.','There are no hover tooltips. Values are read from the data table, which keeps the chart usable with a keyboard and a screen reader.','The axis always includes zero, so bars start from a baseline. Ticks are rounded to 1, 2 or 5 steps.','Series must each have one value per label; a mismatch throws at build time instead of drawing a misleading chart.','The chart scales with its container. Keep the category labels short, because long labels overlap on narrow screens.']},
];

export const dashboardGuide: Guide = {
 slug: 'dashboard-patterns',
 title: 'Dashboard patterns',
 description: 'Layout, filters, tables and charts for admin views, built from Stat Row, Card, Table, Chart, Calendar and Popover.',
 sections: [
  {id: 'layout', title: 'Layout', body: [
   'The Stat Row block gives each figure its label, value, and an optional change with a direction. It sits in a grid of one column on small screens, two on tablets and up to four on wide screens. Keep the label visible: a number alone does not say what it counts.',
   'Put the most important chart first. Place the table beside the chart from large screens and below it on narrow ones. Stack everything on small screens, so no view needs horizontal scrolling of the whole page.',
  ]},
  {id: 'filters', title: 'Filters', body: [
   'Filters sit above the data they change and say what they apply to. Use a Date Picker (a Popover holding a Calendar) for one day, and a Select for a fixed set of ranges. The Date Picker is documented on the Calendar page.',
  ]},
  {id: 'tables', title: 'Tables', body: [
   'Right-align numbers in tables and charts, and use tabular numerals so columns line up. Keep row padding natural for dense data: do not impose a 44px minimum on rows or controls.',
  ]},
  {id: 'charts', title: 'Charts', body: [
   'Use the Chart family for bar and line charts. Each chart has a View data disclosure that gives the same numbers as a table, so the values are available as text to everyone.',
   'Keep category labels short. Long labels overlap on narrow screens.',
  ]},
  {id: 'states', title: 'Loading and empty states', body: [
   'Each card has its own loading state. Use Skeleton inside the card while data loads, and an Empty State when the result is empty, so the layout does not jump when data arrives.',
  ]},
  {id: 'code', title: 'Example', body: [
   'A Stat Row block above a split chart and table. The chart and the table are both inside cards, and each card wraps its own content.',
  ], code: `<StatRowBlock id="orders-stats" title="Key metrics" items={[
  {label: 'Orders this week', value: '1,284', change: {value: '+12%', direction: 'up', label: 'from last week'}},
  {label: 'Returns', value: '26', change: {value: '-3', direction: 'down', label: 'from last week'}},
]} />

<div class="grid gap-4 lg:grid-cols-[2fr_1fr]">
  <Card>
    <CardHeader><CardTitle>Orders by week</CardTitle></CardHeader>
    <CardContent><Chart label="Orders by week" labels={labels} series={series} /></CardContent>
  </Card>
  <Card>
    <CardHeader><CardTitle>Recent orders</CardTitle></CardHeader>
    <CardContent><Table>...</Table></CardContent>
  </Card>
</div>`},
 ],
};
