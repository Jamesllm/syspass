-- SysPass 1.5.0 · etiquetas de las cuentas (p. ej. "Contraseña incorrecta"), editables por empresa
create table labels (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references orgs(id) on delete cascade,
  name       text not null,
  color      text not null default '#8a8a8a' check (color ~ '^#[0-9a-f]{6}$'),
  priority   boolean not null default false,   -- sale primero en Revisión
  position   integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index labels_name_uq on labels (org_id, lower(name));

insert into labels (org_id, name, color, priority, position)
select o.id, d.name, d.color, d.priority, d.pos
  from orgs o
 cross join (values
   ('Contraseña incorrecta', '#dc2626', true,  1),
   ('Por cambiar',           '#c2410c', true,  2),
   ('Por verificar',         '#c08a2e', true,  3),
   ('Verificada',            '#3f9c5a', false, 4)
 ) as d(name, color, priority, pos);

-- Al borrar una etiqueta, sus cuentas quedan sin etiqueta
alter table accounts add column label_id uuid references labels(id) on delete set null;
create index accounts_label_idx on accounts (label_id) where label_id is not null;
