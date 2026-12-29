// DuoVibe's own pop-ups, used instead of the plain system boxes
type Kind = 'say' | 'confirm' | 'text' | 'pin';

function open(message: string, kind: Kind): Promise<string | null> {
  return new Promise((done) => {
    const make = (tag: string, css: string, text = '') => {
      const el = document.createElement(tag);
      el.style.cssText = css;
      el.textContent = text;
      return el;
    };
    const back = make('div', 'position:fixed;inset:0;z-index:100;display:flex;align-items:flex-end;justify-content:center;background:rgba(5,3,10,.7);padding:16px 16px calc(24px + env(safe-area-inset-bottom))');
    back.className = 'pop';
    const box = make('div', 'width:100%;max-width:420px;border-radius:28px;padding:24px;background:#1b1422;border:1px solid rgba(245,205,184,.25);text-align:center;color:#faf2ee');
    box.append(make('p', 'font-size:16px;font-weight:700;margin-bottom:18px', message));
    const close = (value: string | null) => { back.remove(); done(value); };
    const button = (label: string, main: boolean, run: () => void) => {
      const b = make('button', `flex:1;padding:13px;border-radius:999px;font-weight:800;border:0;${main ? 'background:linear-gradient(120deg,#f5cdb8,#d98c8e);color:#1a0e16' : 'background:rgba(255,255,255,.08);color:#faf2ee'}`, label) as HTMLButtonElement;
      b.type = 'button';
      b.onclick = run;
      return b;
    };
    const row = make('div', 'display:flex;gap:10px');

    if (kind === 'pin') {
      let pin = '';
      const dots = make('p', 'font-size:30px;letter-spacing:12px;margin-bottom:16px', '○○○○');
      const pad = make('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:10px');
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '✕', '0', '⌫'].forEach((key) => {
        pad.append(button(key, false, () => {
          if (key === '✕') return close(null);
          pin = key === '⌫' ? pin.slice(0, -1) : (pin + key).slice(0, 4);
          dots.textContent = '●'.repeat(pin.length) + '○'.repeat(4 - pin.length);
          if (pin.length === 4) setTimeout(() => close(pin), 150);
        }));
      });
      box.append(dots, pad);
    } else {
      const input = make('textarea', 'width:100%;border-radius:16px;padding:12px;margin-bottom:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.15);color:#faf2ee') as HTMLTextAreaElement;
      if (kind === 'text') box.append(input);
      if (kind !== 'say') row.append(button('Cancel', false, () => close(null)));
      row.append(button(kind === 'text' ? 'Send' : kind === 'say' ? 'OK' : 'Yes', true, () => close(kind === 'text' ? input.value : 'yes')));
      box.append(row);
    }
    back.append(box);
    document.body.append(back);
  });
}

export const say = (message: string) => open(message, 'say');
export const confirmBox = async (message: string) => (await open(message, 'confirm')) !== null;
export const askText = (message: string) => open(message, 'text');
export const askPin = (message: string) => open(message, 'pin');
