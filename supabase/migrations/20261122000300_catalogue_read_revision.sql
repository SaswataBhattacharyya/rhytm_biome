create table rb_private.catalogue_read_revision (
  singleton boolean primary key default true check (singleton),
  revision integer not null default 1 check (revision > 0)
);

insert into rb_private.catalogue_read_revision default values;
grant select on rb_private.catalogue_read_revision to rb_api;

create function rb_private.bump_catalogue_read_revision() returns trigger
language plpgsql security definer set search_path = pg_catalog as $$
begin
  if tg_op = 'INSERT' then
    if not new.published then return null; end if;
  elsif tg_op = 'DELETE' then
    if not old.published then return null; end if;
  elsif (not old.published and not new.published)
     or (old.published = new.published and old.document = new.document) then
    return null;
  end if;

  update rb_private.catalogue_read_revision set revision = revision + 1 where singleton;
  return null;
end;
$$;

revoke all on function rb_private.bump_catalogue_read_revision() from public;

create trigger catalogue_read_revision_changed
after insert or delete or update of document, published on rb_private.catalogue_entries
for each row execute function rb_private.bump_catalogue_read_revision();
