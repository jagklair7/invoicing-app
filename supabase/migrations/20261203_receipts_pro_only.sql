-- Enforce "Receipts is Pro-only" in the database, not just the UI.
-- Mirrors PlanContext.can(): an explicit plans.features key wins; otherwise
-- the plan name decides (pro and enterprise include receipts). Subscriptions
-- that aren't active/trialing get nothing. Run AFTER 20261203_receipts.sql.

create or replace function public.org_has_feature(p_org_id uuid, p_feature text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.org_subscriptions s
    join public.plans p on p.id = s.plan_id
    where s.org_id = p_org_id
      and (s.status is null or s.status in ('active', 'trialing'))
      and (
        lower(coalesce(p.features ->> p_feature, '')) = 'true'
        or (
          (p.features ->> p_feature) is null
          and p.name in ('pro', 'enterprise')
        )
      )
  );
$$;

grant execute on function public.org_has_feature(uuid, text) to authenticated;

-- Block creating or editing receipts without the feature. SELECT and DELETE
-- stay open so an org that downgrades can still view, export and delete
-- what it already entered.
create policy block_insert_without_plan on public.receipts
  as restrictive for insert
  with check (public.org_has_feature(org_id, 'receipts'));

create policy block_update_without_plan on public.receipts
  as restrictive for update
  using (public.org_has_feature(org_id, 'receipts'));
