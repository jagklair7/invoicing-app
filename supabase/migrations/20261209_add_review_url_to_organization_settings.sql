alter table organization_settings
  add column if not exists review_url text;

update organization_settings
  set review_url = 'https://klair.ca/review'
  where org_id = '7ab37af4-c2c7-442d-bfba-cd83bbd1cce9';