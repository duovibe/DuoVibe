import { askText, confirmBox } from '../lib/dialog';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import type { Friend } from './Friends';

export function SafetyBox({ friend, onNotify }: { friend: Friend | null; onNotify: (m: string, t?: 'success' | 'error') => void }) {
  const { user } = useAuth();
  if (!supabase || !user || user.isDemo) return null;

  const report = async () => {
    if (!friend) return;
    const reason = (await askText(`Why are you reporting ${friend.name}?`))?.trim();
    if (!reason) return;
    const { error } = await supabase!.from('reports').insert({ reporter: user.id, reported: friend.user_id, reason: reason.slice(0, 500) });
    if (error) return onNotify(error.message, 'error');
    await supabase!.rpc('remove_friend', { p_friend: friend.user_id });
    onNotify('Reported and blocked', 'success');
    setTimeout(() => window.location.reload(), 1200);
  };

  const deleteAccount = async () => {
    if (!(await confirmBox('Delete your account and all your data? This cannot be undone.'))) return;
    await supabase!.storage.from('avatars').remove([user.id]);
    const { error } = await supabase!.rpc('delete_account');
    if (error) return onNotify(error.message, 'error');
    localStorage.clear();
    window.location.reload();
  };

  return (
    <div className="glass-card rounded-[24px] p-4 flex flex-col gap-3 text-sm">
      <b>Safety</b>
      {friend && <button type="button" className="text-left underline" onClick={report}>Report and block {friend.name}</button>}
      <button type="button" className="text-left text-red-300 underline" onClick={deleteAccount}>Delete my account</button>
    </div>
  );
}
