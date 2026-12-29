// Scroll-wheel date and time picker in the app's own style
const MONTHS = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec'.split('|');
const pad = (n: number) => String(n).padStart(2, '0');
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const make = (tag: string, css: string, text = '') => {
  const el = document.createElement(tag);
  el.style.cssText = css;
  el.textContent = text;
  return el;
};

export function pickDate(value: string, withTime = false): Promise<string | null> {
  return new Promise((done) => {
    const now = value ? new Date(value.length > 10 ? value : `${value}T12:00`) : new Date(Date.now() + (withTime ? 3600000 : 0));
    const back = make('div', 'position:fixed;inset:0;z-index:90;display:flex;align-items:flex-end;background:rgba(0,0,0,.6)');
    const sheet = make('div', 'width:100%;border-radius:28px 28px 0 0;padding:20px 16px calc(20px + env(safe-area-inset-bottom));background:#1b1422;color:#faf2ee;text-align:center');
    const wheels = make('div', 'display:flex;gap:4px;margin:14px 0;border-radius:16px;background:linear-gradient(transparent 50px,rgba(255,255,255,.1) 50px,rgba(255,255,255,.1) 100px,transparent 100px)');
    const readers: (() => number)[] = [];
    const starts: (() => void)[] = [];
    const wheel = (labels: string[], selected: number, grow = 1) => {
      const col = make('div', `flex:${grow};height:150px;overflow-y:scroll;scroll-snap-type:y mandatory;padding:0`);
      col.className = 'no-scrollbar';
      const item = 'height:50px;line-height:50px;scroll-snap-align:center;font-size:17px;white-space:nowrap';
      col.append(make('div', item));
      labels.forEach((l) => col.append(make('div', item, l)));
      col.append(make('div', item));
      wheels.append(col);
      readers.push(() => Math.max(0, Math.min(labels.length - 1, Math.round(col.scrollTop / 50))));
      starts.push(() => { col.scrollTop = selected * 50; });
    };

    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const days = range(0, 365).map((i) => new Date(today.getTime() + i * 86400000));
    const years = range(1950, today.getFullYear() + 15);
    if (withTime) {
      wheel(days.map((d) => d.toDateString().slice(0, 10)), Math.max(0, days.findIndex((d) => d.toDateString() === now.toDateString())), 2);
      wheel(range(1, 12).map(String), (now.getHours() + 11) % 12);
      wheel(range(0, 59).map(pad), now.getMinutes());
      wheel(['AM', 'PM'], now.getHours() >= 12 ? 1 : 0);
    } else {
      wheel(range(1, 31).map(String), now.getDate() - 1);
      wheel(MONTHS, now.getMonth());
      wheel(years.map(String), years.indexOf(now.getFullYear()));
    }

    const close = (v: string | null) => { back.remove(); done(v); };
    const result = () => {
      const [a, b, c, d] = readers.map((read) => read());
      if (withTime) {
        const day = days[a];
        return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}T${pad(((b + 1) % 12) + d * 12)}:${pad(c)}`;
      }
      // 31 February becomes the last day of February
      const last = new Date(years[c], b + 1, 0).getDate();
      return `${years[c]}-${pad(b + 1)}-${pad(Math.min(a + 1, last))}`;
    };
    const row = make('div', 'display:flex;justify-content:space-between;align-items:center');
    const cancel = make('button', 'background:none;border:0;color:#faf2ee;font-size:15px', 'Cancel');
    cancel.setAttribute('data-back', '');
    cancel.onclick = () => close(null);
    const ok = make('button', 'background:none;border:0;color:#f5cdb8;font-size:15px;font-weight:800', 'Done');
    ok.onclick = () => close(result());
    row.append(cancel, make('b', '', withTime ? 'Schedule message' : 'Choose date'), ok);
    sheet.append(row, wheels);
    back.append(sheet);
    document.body.append(back);
    starts.forEach((s) => s());
  });
}
