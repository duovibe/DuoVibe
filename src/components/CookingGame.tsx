import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { GameArt } from './GameArt';

// The Wok Hei cooking game, running inside the app
export function CookingGame() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState('/kitchen3d.html');
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener('duovibe-tab', close);
    return () => window.removeEventListener('duovibe-tab', close);
  }, []);
  return (
    <>
      <button type="button" className="glass-card flex w-full items-center gap-4 rounded-3xl p-4 text-left" onClick={() => setOpen(true)}>
        <span className="w-16"><GameArt name="Chef Battle" /></span>
        <span><b className="block">Cooking Challenge</b><span className="text-xs opacity-60">Free 3D cooking, or compete with friends</span></span>
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-[55] flex flex-col bg-[#1a0d08] safe-pt">
          <div className="flex items-center gap-2 px-3 py-2 text-sm font-bold text-white">
            <button data-back type="button" className="mr-auto" onClick={() => setOpen(false)}>‹ Games</button>
            {([['/kitchen3d.html', '3D Kitchen'], ['/wokhei.html', 'Challenge']] as const).map(([url, label]) => <button key={url} type="button" className={`rounded-full px-3 py-1 text-xs ${page === url ? 'rg-gradient text-[#1A0E16]' : 'bg-white/10'}`} onClick={() => setPage(url)}>{label}</button>)}
          </div>
          <iframe key={page} src={page} title="Cooking Challenge" allow="autoplay; clipboard-write" className="min-h-0 w-full flex-1 border-0" />
        </div>,
        document.body,
      )}
    </>
  );
}
