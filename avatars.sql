insert into storage.buckets (id, name, public) values ('avatars','avatars',true) on conflict do nothing;
create policy "add own photo" on storage.objects for insert to authenticated with check (bucket_id='avatars' and name = auth.uid()::text);
create policy "see own photo" on storage.objects for select to authenticated using (bucket_id='avatars' and name = auth.uid()::text);
create policy "change own photo" on storage.objects for update to authenticated using (bucket_id='avatars' and name = auth.uid()::text);
