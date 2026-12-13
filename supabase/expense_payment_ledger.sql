-- Expense installment ledger. Existing invoices and paid amounts are preserved as the opening payment.
alter table public.company_expenses
  add column if not exists payment_history jsonb not null default '[]'::jsonb;

update public.company_expenses
set payment_history = jsonb_build_array(jsonb_build_object(
  'id', gen_random_uuid()::text,
  'amount', paid_amount,
  'paid_at', coalesce(expense_date::text, current_date::text),
  'payment_method', coalesce(payment_method, 'cash'),
  'notes', 'دفعة مسجلة قبل تفعيل سجل الدفعات',
  'receipt_number', coalesce(nullif(receipt_number, ''), 'EXP-' || left(id::text, 8))
))
where paid_amount > 0
  and (payment_history is null or payment_history = '[]'::jsonb);

alter table public.company_expenses
  add constraint company_expenses_payment_history_array_check
  check (jsonb_typeof(payment_history) = 'array' and jsonb_array_length(payment_history) <= 500);
