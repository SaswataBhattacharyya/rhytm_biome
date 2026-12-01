import { UnprocessableEntityException } from '@nestjs/common';
import type { components } from '@rb/api-client';
import type { PoolClient } from 'pg';

import { lockCatalogueStock, type StockKey } from './stock-reservations.js';

type Line = components['schemas']['CartLine'];
type Details = Pick<Line, 'title' | 'option_label' | 'unit_price_paise'>;

type PurchaseLine = Pick<Line, 'kind' | 'subject_id' | 'quantity'>;
type PurchaseDetails = Details & StockKey & { quantity: number; in_stock: boolean };

async function readDetails(client: PoolClient, items: PurchaseLine[]) {
  const { rows } = await client.query<PurchaseDetails>(
    `select details.*, (input.item ->> 'quantity')::integer as quantity,
              rb_private.catalogue_has_stock(details.kind, details.lookup_key, details.item_id,
                (input.item ->> 'quantity')::integer) as in_stock
     from jsonb_array_elements($1::jsonb) with ordinality as input(item, position)
     left join lateral (
       select document ->> 'title' as title, null::text as option_label,
              document -> 'price_paise' as unit_price_paise,
              'kit' as kind, test.lookup_key, test.lookup_key as item_id
       from rb_private.catalogue_entries test
       where input.item ->> 'kind' = 'test' and test.kind = 'test' and test.published
         and test.lookup_key = input.item ->> 'subject_id'
         and exists (
           select from rb_private.catalogue_entries kit
           where kit.kind = 'kit' and kit.lookup_key = test.lookup_key and kit.published
         )
       union all
       select document ->> 'title', sku ->> 'size_label', sku -> 'price_paise', 'product', lookup_key, sku ->> 'id'
       from rb_private.catalogue_entries
       cross join lateral jsonb_array_elements(case when kind = 'product' then document -> 'skus' else '[]'::jsonb end) as sku
       where input.item ->> 'kind' = 'sku' and kind = 'product' and published
         and sku ->> 'id' = input.item ->> 'subject_id' and sku -> 'available' = 'true'::jsonb
       limit 1
     ) details on true order by input.position`,
    [JSON.stringify(items)],
  );
  return rows.map(details => {
    if (!details.title || !Number.isSafeInteger(details.unit_price_paise) || details.unit_price_paise < 0) {
      itemUnavailable('An item is unavailable. Review your cart.');
    }
    return details;
  });
}

export async function catalogueItemDetails(client: PoolClient, items: PurchaseLine[]): Promise<Details[]> {
  return (await readDetails(client, items)).map(({ title, option_label, unit_price_paise, in_stock }) => {
    if (!in_stock) itemUnavailable('The requested quantity is unavailable. Review your cart.');
    return { title, unit_price_paise, ...(option_label === null ? {} : { option_label }) };
  });
}

export async function lockOrderStock(client: PoolClient, items: PurchaseLine[]) {
  const initial = await readDetails(client, items);
  await lockCatalogueStock(client, initial);
  // Read again after waiting for any other order or stock count to commit.
  return (await readDetails(client, items)).map(({ kind, lookup_key, item_id, quantity, in_stock }, index) => {
    if (!in_stock || lookup_key !== initial[index].lookup_key || item_id !== initial[index].item_id) {
      itemUnavailable('The requested quantity is unavailable. Review your cart.');
    }
    return { kind, lookup_key, item_id, quantity };
  });
}

function itemUnavailable(message: string): never {
  throw new UnprocessableEntityException({ code: 'ITEM_UNAVAILABLE', message });
}
