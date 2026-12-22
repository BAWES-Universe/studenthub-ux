import { useState } from 'react';
import { held } from './ResolutionModel';
import { companyById } from '../../data/mockData';
import { useHub, money, named } from './hub';
import { Btn, Chip, Field, Modal, Note, KeyValue, I } from './ui';
import { parseKwd } from './FinanceBook';
import { summary, stateOf, allocations, amounts, csv, type Allocation } from './period';

export function BatchBills({ list, companies }: { list: Allocation[]; companies: string[] }) {
  const { data, t, role, ar, save, next, switchSeat, detail, go } = useHub();
  const book = stateOf(data);
  const [localId, inspect] = useState(''),
    [amount, input] = useState(''),
    [checked, check] = useState(false);
  const financial = role === 'finance';
  const linked = next && financial && companies.includes(detail);
  const id = linked ? detail : localId;
  const internal = financial || role === 'staff';
  const listFor = (co: string) => allocations.filter((a) => a.site.companyId === co);
  const items = listFor(id),
    total = summary(items, book),
    bill = book.bills[id],
    ready = book.prepared.includes(id);
  const disputed = next && items.find((a) => held(data, a.id));
  const hold =
    disputed ||
    !total.count ||
    total.approved !== items.length ||
    items.some((a) => {
      const r = book.cells[a.id];
      return !r || r.early + r.late < 3600 || !amounts(a, r).pay;
    });
  const match = parseKwd(amount) === bill?.amount;
  const reset = () => {
    if (linked) go('period');
    inspect('');
    input('');
    check(false);
  };
  const firms = companies.filter((co) => list.some((a) => a.site.companyId === co));
  function commit(action: 'issue' | 'prepare' | 'match') {
    if (!checked || !financial || hold || !firms.includes(id)) return;
    if (
      (action === 'match' && (!bill || bill.paid || !match)) ||
      (action === 'issue' && bill) ||
      (action === 'prepare' && ready)
    )
      return;
    const ok = save(
      action === 'issue'
        ? ['Period invoice issued', 'صدرت فاتورة الفترة']
        : action === 'prepare'
          ? ['Payroll export prepared', 'تم تجهيز ملف الرواتب']
          : ['Period invoice reconciled', 'تمت مطابقة فاتورة الفترة'],
      (d) => {
        const l = d.ledger!;
        if (action === 'prepare') l.prepared.push(id);
        else if (action === 'issue') l.bills[id] = { amount: total.total, paid: false };
        else l.bills[id].paid = true;
      },
      id + '-2027-01',
    );
    if (ok) {
      input('');
      check(false);
    }
  }
  return (
    <>
      <div className="px-balances">
        {firms.map((co) => {
          const summaryOf = summary(listFor(co), book),
            invoice = book.bills[co],
            stage =
              next && listFor(co).some((a) => held(data, a.id))
                ? t('On hold', 'معلّق')
                : invoice?.paid
                  ? t('Reconciled', 'مطابقة')
                  : invoice
                    ? t('Issued', 'صادرة')
                    : t('Draft', 'مسوّدة');
          return (
            <button type="button" data-statement={co} key={co} onClick={() => inspect(co)}>
              <div className="between">
                <b>{named(companyById(co)!, ar).split(' (')[0]}</b>
                <Chip tone={invoice ? 'green' : 'gray'}>{stage}</Chip>
              </div>
              <div className="between">
                <strong>
                  <bdi>{money(invoice?.amount ?? summaryOf.total)}</bdi>
                </strong>
                <I name="chevron-right" size={18} />
              </div>
              <div className="small muted">
                {t('Subsidiary invoice', 'فاتورة الشركة')} · <bdi>{co}</bdi>
              </div>
            </button>
          );
        })}
      </div>
      {firms.includes(id) && (
        <Modal key={id} title={named(companyById(id)!, ar)} close={reset}>
          <div className="between">
            <strong>{t('January · all stores', 'يناير · كل الفروع')}</strong>
            <bdi>{id} · 2027-01</bdi>
          </div>
          <KeyValue
            label={t('Approved / allocated', 'معتمد / مسند')}
            value={total.approved + ' / ' + items.length}
          />
          {internal && (
            <KeyValue label={t('Worker pay', 'أجر العاملين')} value={<bdi>{money(total.pay)}</bdi>} />
          )}
          <KeyValue
            label={t('Billable work', 'قيمة العمل')}
            value={<bdi>{money(total.total - total.fees)}</bdi>}
          />
          <KeyValue label={t('Transfer fees', 'رسوم التحويل')} value={<bdi>{money(total.fees)}</bdi>} />
          <KeyValue
            label={t('Total due', 'المبلغ المستحق')}
            value={<bdi>{money(bill?.amount ?? total.total)}</bdi>}
          />
          <div className="px-errors">
            {items.map((a) => {
              const row = book.cells[a.id];
              return (
                <div key={a.id} className="between small">
                  <bdi>
                    {a.id} · {a.site.id} · {row ? 'v' + row.version : '—'}
                  </bdi>
                  <bdi>{row ? money(amounts(a, row).total) : t('Missing', 'ناقص')}</bdi>
                </div>
              );
            })}
          </div>
          {disputed ? (
            <Note tone="amber">
              {t(
                'Hours under review. Resolve before payroll or invoicing.',
                'الدوام قيد المراجعة. يجب حلّ الاعتراض قبل الرواتب والفوترة.',
              )}{' '}
              <bdi>{disputed.id}</bdi>
              {internal && (
                <Btn
                  kind="line"
                  small
                  onClick={() => {
                    if (!linked) reset();
                    switchSeat('staff', 'exceptions', disputed.id);
                  }}
                >
                  {t('Open staff review', 'فتح مراجعة الفريق')}
                </Btn>
              )}
            </Note>
          ) : hold ? (
            <Note tone="amber">
              {t(
                'Demo hold. Review missing, unapproved, zero-pay or sub-hour lines before issuing.',
                'تعليق تجريبي. راجع السطور الناقصة أو غير المعتمدة أو الأقل من ساعة أو ذات الأجر الصفري.',
              )}
            </Note>
          ) : (
            <>
              {ready && internal && (
                <Note tone="green">
                  {t('Export prepared. No funds moved.', 'ملف الرواتب جاهز. لم تُحوّل أي مبالغ.')}
                </Note>
              )}
              {bill?.paid && (
                <Note tone="green">
                  {t('Reconciled against the entered statement.', 'تمت المطابقة مع كشف الحساب المُدخل.')}
                </Note>
              )}
              {financial && (
                <>
                  {bill && !bill.paid && (
                    <Field label={t('Statement amount · KWD', 'مبلغ كشف الحساب · د.ك')}>
                      <input
                        name="period-total"
                        inputMode="decimal"
                        value={amount}
                        onChange={(e) => {
                          input(e.target.value);
                          check(false);
                        }}
                      />
                    </Field>
                  )}
                  {amount && !match && (
                    <Note tone="red">
                      {t('Amount does not match the issued total.', 'المبلغ لا يطابق الإجمالي الصادر.')}
                    </Note>
                  )}
                  {(!ready || !bill?.paid) && (
                    <label className="row">
                      <input type="checkbox" checked={checked} onChange={(e) => check(e.target.checked)} />
                      {t('I reviewed the lines and totals', 'راجعت السطور والإجمالي')}
                    </label>
                  )}
                  <div className="row">
                    {!ready ? (
                      <Btn kind="line" disabled={!checked} onClick={() => commit('prepare')}>
                        {t('Prepare payroll', 'تجهيز الرواتب')}
                      </Btn>
                    ) : (
                      <Btn
                        small
                        kind="line"
                        icon="download"
                        onClick={() =>
                          csv('demo-payroll-' + id, [
                            ['DEMO', 'Store', 'Worker', 'Pay KWD'],
                            ...items.map((a) => [
                              a.id,
                              a.site.id,
                              a.personId,
                              (amounts(a, book.cells[a.id]).pay / 1000).toFixed(3),
                            ]),
                          ])
                        }
                      >
                        {t('Payroll review CSV', 'ملف مراجعة الرواتب')}
                      </Btn>
                    )}
                    {!bill ? (
                      <Btn disabled={!checked} onClick={() => commit('issue')}>
                        {t('Issue invoice', 'إصدار الفاتورة')}
                      </Btn>
                    ) : (
                      !bill.paid && (
                        <Btn disabled={!checked || !match} onClick={() => commit('match')}>
                          {t('Reconcile invoice', 'مطابقة الفاتورة')}
                        </Btn>
                      )
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
