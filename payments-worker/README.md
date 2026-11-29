# payments-worker (LinkLasso Pro)

`pay.linklasso.fodylabs.com` — лицензионный бэкенд LinkLasso Pro: Paddle checkout → D1 ledger → подписанный лицензионный ключ. Один Cloudflare Worker, тот же паттерн, что FodyShot (`fodyshot/payments-worker`) и `rent.fodylabs.com` (share/taxi/dispute). Делит общую базу `fodylabs_db` с FodyShot.

## Endpoints

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/api/config` | `{ paid, price, missing? }` — включены ли платежи |
| GET | `/api/claim?txn=…` | вернуть подписанный ключ лицензии (`{token}` / `{pending:true}`) |
| POST | `/api/verify` | `{token}` → `{valid, txn}` — проверка ключа + отзыв |
| POST | `/webhooks/paddle` | вебхук Paddle (completed / canceled / revised / adjustment) |
| GET | `/buy` | страница оплаты (загружает Paddle.js) |

## Секреты — конвенция «один JSON на провайдера»

Один секрет `PADDLE_CONFIG` (значение — JSON):

```json
{
  "PADDLE_API_KEY": "…",              // server-side, transactions.read
  "PADDLE_CLIENT_TOKEN": "…",         // публичный (test_… / live_…)
  "PADDLE_WEBHOOK_SECRET": "…",       // secret из notification destination
  "PADDLE_PRICE_LINKLASSO": "pri_…",  // price id Pro (цену/модель определить в Paddle)
  "PADDLE_ENVIRONMENT": "sandbox"     // опционально
}
```

Разворачивается `hydrateConfig()`. Локально: `.dev.vars`. `LICENSE_SECRET` опционален (выводится из `PADDLE_API_KEY`).

## Локальная разработка

```bash
npm install
# .dev.vars: PADDLE_CONFIG='{"PADDLE_API_KEY":"ts_…","PADDLE_CLIENT_TOKEN":"test_…",…}'
npm run dev
```

## Развёртывание

```bash
# 1) схема лежит в общей базе FodyLabs `fodylabs_db` (таблица linklasso_licenses)
npm run db:init            # wrangler d1 execute fodylabs_db --remote --file=./schema.sql

# 2) залить секрет (один JSON!)
npx wrangler secret put PADDLE_CONFIG

# 3) задеплоить (создаст custom domain pay.linklasso.fodylabs.com + DNS)
npm run deploy
```

URL вебхука в Paddle: `https://pay.linklasso.fodylabs.com/webhooks/paddle`.

## Лицензионный ключ

`base64url(payload).base64url(HMAC-SHA256)` над `{v:1, t:txn, i:issued_at}`. Действителен, пока покупка в ledger имеет статус `paid`; отзыв (refund/chargeback/cancel) делает `verify` → `{valid:false}`.

## TODO перед запуском продаж
- Определить цену и модель (разовая / подписка) и завести `PADDLE_PRICE_LINKLASSO` в Paddle.
- Константа `PRO_PRICE_USD = 19` в `src/pay.ts` — только для отображения, выставить под реальную цену.
- Миграция расширения (`chrome-tools`): заменить ExtensionPay-пейволл на вызовы `/api/verify`.
- Поправить privacy policy LinkLasso (сейчас написано «Paddle» — после миграции это станет корректно; удалить упоминание ExtensionPay).
