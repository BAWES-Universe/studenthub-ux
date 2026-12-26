import { AVAIL, NEWCO, P, ST } from '../data/data';
import { Empty, Li, open, val } from '../kit';
import { Back, CoLogo, Egg, Face, Ic, S, go, nm, t } from '../ui';
import { mine } from '../company/pages';
import { newStores } from '../company/sheets';
import { talkOf } from '../team/sheets';
import { JobRow, best } from './hello';

/* ---------- every main page on someone's first day. Each one says what will be here and the next thing to do ---------- */
const Todo = ({ xs }) => (
  <ol className="todo">
    {xs.map(([done, l, sub, f]) => {
      const Row = f && !done ? 'button' : 'div';
      return (
        <li key={l} className={done && done !== 'wait' ? 'on' : ''}>
          <Row onClick={f && !done ? f : undefined}>
            <span className="tick">
              {done === 'wait' ? <i className="pulse" /> : done ? <Ic n="check" s={16} /> : null}
            </span>
            <span className="grow">
              <b>{t(l)}</b>
              {sub && (
                <>
                  <br />
                  <span className="sub sm">{t(sub)}</span>
                </>
              )}
            </span>
            {f && !done && <Ic n="next" s={18} flip />}
          </Row>
        </li>
      );
    })}
  </ol>
);

/* a person looking for work */
const Today = () => {
  const told = AVAIL.size > 0 && S.areas.length > 0,
    applied = S.applied.length > 0;
  return (
    <div className="firstp">
      <section className="welcome">
        <Back />
        <Egg step={applied ? 2 : told ? 1 : 0} s={120} />
        <h1>{applied ? t('The store is reading your profile') : t('Your first shift will be here')}</h1>
        <p>
          {applied
            ? t('Most answer within a day. We tell you as soon as they do.')
            : t('Time, place, who to ask for and what to wear. All in one spot.')}
        </p>
        <button className="btn hot" onClick={() => go(told ? 'find' : 'hello')}>
          {told ? t('Find work') : t('Answer four questions')}
        </button>
      </section>
      <div>
        <h2 style={{ marginBottom: 6 }}>{t('Getting started')}</h2>
        <Todo
          xs={[
            [told, 'Say where and when you can work', 'Four taps', () => go('hello')],
            [applied, 'Apply to one job', 'Your profile goes with it', () => go('find')],
            [!!val('papers', 'Civil ID, front'), 'Add your ID', 'Only when a store says yes', () => open('papers')],
            [!!val('bank', 'IBAN'), 'Say where your pay goes', 'Before your first payday', () => open('bank')],
          ]}
        />
        {told && (
          <>
            <h2 style={{ margin: '30px 0 8px' }}>{t('Good places to start')}</h2>
            <div className="jobs">
              {best().map((j) => (
                <JobRow key={j.id} j={j} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
const Pay = () => (
  <Empty
    egg={0}
    a={t('Your pay grows here')}
    b={t('Every shift shows what it earned, the same evening. It is paid to your bank each month.')}
    x={[
      [t('Find work'), () => go('find'), 'hot'],
      [t('Say where your pay goes'), () => open('bank')],
    ]}
  />
);

/* a company that has just registered */
const stores = () => newStores('dana');
/* StudentHub asked this company for something more before it can say yes */
const me = () => S.f.me || 'jnew',
  asked = () => !S.approved && S.ok[me()] === 'asked',
  answered = () => !S.approved && S.ok[me()] === 'answered';
const Coverage = () => (
  <div className="firstp">
    <section className="welcome">
      <Back />
      <Egg step={S.approved ? 3 : S.f.waiting ? 2 : 1} s={120} />
      <h1>
        {S.approved
          ? t('You are approved')
          : asked()
            ? t('We need one more thing from you')
            : t('We are checking your company')}
      </h1>
      <p>
        {asked() ? (
          <bdi>{talkOf(me()).at(-1)?.ask}</bdi>
        ) : answered() ? (
          t('Maha has your answer and is checking it. Nothing to do for now.')
        ) : !S.approved ? (
          t('Usually the same day. Get ready now and it all starts the moment you are approved.')
        ) : mine() ? (
          t('What you wrote is with Maha. She is picking people for it now.')
        ) : (
          t('Say who you need and Maha finds them.')
        )}
      </p>
      <button className="btn hot" onClick={() => (asked() ? open('answermore', me()) : go('staffing'))}>
        {asked()
          ? t('Answer Maha')
          : S.approved && mine()
            ? t('Look at your request')
            : S.f.waiting
              ? t('Change who you need')
              : t('Write who you need')}
      </button>
    </section>
    <div>
      <h2 style={{ marginBottom: 6 }}>{t('Getting started')}</h2>
      <Todo
        xs={[
          [
            S.approved || (asked() ? false : 'wait'),
            'StudentHub checks your licence',
            S.approved
              ? ''
              : asked()
                ? 'Waiting for you: answer Maha'
                : answered()
                  ? 'Maha has your answer'
                  : 'Nothing to do. We write to you when it is done.',
            asked() ? () => open('answermore', me()) : undefined,
          ],
          [
            stores().length > 0,
            'Add your first store',
            'So people know where to go',
            () => open('storeedit', 'new:dana'),
          ],
          [
            !!S.f.waiting || !!mine(),
            'Say who you need',
            S.approved ? '' : 'It is sent when you are approved',
            () => go('staffing'),
          ],
          [
            (S.f.invited || []).length > 0,
            'Let your store managers in',
            'They see only their own store',
            () => open('invite'),
          ],
        ]}
      />
      <p className="sub" style={{ marginTop: 22 }}>
        {t('After that, this page shows every store and who is on shift, hour by hour.')}
      </p>
    </div>
  </div>
);
const Bills = () => (
  <Empty
    egg={0}
    a={t('No bills yet')}
    b={t('The first one comes after the first month someone works for you. You only pay for hours you approved.')}
  />
);
const Company = () => (
  <>
    <div className="head">
      <div className="grow stackv">
        <h1>{nm(NEWCO)}</h1>
        <p className="sub">{t('Being checked')}</p>
      </div>
    </div>
    <div className="split">
      <section>
        <h2>{t('Stores')}</h2>
        {stores().length ? (
          <div className="lines">
            {stores().map((k) => (
              <Li key={k} a={nm(ST[k])} b={t('New, nobody works here yet')} f={() => open('store', k)} />
            ))}
          </div>
        ) : (
          <Empty a={t('No stores yet')} b={t('Add one and it gets its own row, its own shifts and its own manager.')} />
        )}
        <button className="btn pale" onClick={() => open('storeedit', 'new:dana')}>
          <Ic n="plus" />
          {t('Add a store')}
        </button>
      </section>
      <section className="lines">
        <Li pic={<Ic n="me" s="26" />} a={t('Who can do what')} b={t('Only you, for now')} f={() => open('invite')} />
        <Li pic={<Ic n="sheet" s="26" />} a={t('Contract and rates')} b={t('Agreed with you after the check')} />
        <Li pic={<Ic n="ask" s="26" />} a={t('Get help')} f={() => open('help')} />
      </section>
    </div>
  </>
);

/* the StudentHub team, before anything has come in */
const Desk = () => (
  <Empty
    egg={3}
    a={t('Nothing is waiting')}
    b={t('New companies, IDs to check, hours people disagree with and pay on hold all land here, one list.')}
  />
);
const Requests = () => (
  <Empty
    egg={0}
    a={t('No company has asked for people yet')}
    b={t('A request arrives with the job, days, hours and pay already read. You pick people and share a shortlist.')}
    x={[[t('A request for a company'), () => open('reqedit', null), 'hot']]}
  />
);
const People = () => {
  const xs = P.filter((p) => p.added);
  return xs.length ? (
    <>
      <div className="head">
        <h1 className="grow">{t(xs.length === 1 ? '1 person' : '{n} people', { n: xs.length })}</h1>
        <button className="btn pale" onClick={() => open('addperson')}>
          <Ic n="plus" />
          {t('Add a person')}
        </button>
      </div>
      <div className="lines">
        {xs.map((p) => (
          <Li
            key={p.id}
            pic={<Face p={p} s="46" />}
            a={nm(p)}
            b={t('They have a link to finish the rest themselves')}
            f={() => open('person', p.id)}
          />
        ))}
      </div>
    </>
  ) : (
    <NoPeople />
  );
};
const NoPeople = () => (
  <Empty
    egg={0}
    a={t('Nobody here yet')}
    b={t('People join by themselves. You can also add one, or bring a list from Excel.')}
    x={[
      [t('Add a person'), () => open('addperson'), 'hot'],
      [t('Import from Excel'), () => open('import')],
    ]}
  />
);
const Companies = () => {
  const xs = S.f.joined || [];
  return xs.length ? (
    <>
      <div className="head">
        <h1 className="grow">{t('Companies')}</h1>
        <button className="btn pale" onClick={() => open('register', 1)}>
          <Ic n="plus" />
          {t('Add a company')}
        </button>
      </div>
      <div className="lines">
        {xs.map((c) => {
          const wait = S.ok[c.id] !== 'done',
            asked = S.ok[c.id] === 'asked';
          return (
            <Li
              key={c.id}
              pic={<CoLogo name={c['Company name']} s="46" />}
              a={c['Company name']}
              b={
                asked
                  ? t('Waiting for their answer')
                  : S.ok[c.id] === 'answered'
                    ? t('They answered. Check it.')
                    : wait
                      ? t('Being checked')
                      : t('Checked')
              }
              f={wait ? () => open('q', c.id) : undefined}
            />
          );
        })}
      </div>
    </>
  ) : (
    <NoCompanies />
  );
};
const NoCompanies = () => (
  <Empty
    egg={0}
    a={t('No companies yet')}
    b={t('Each one gets its own page: stores, contract, people, bills and calls.')}
    x={[[t('Add a company'), () => open('register', 1), 'hot']]}
  />
);
const Hours = () => (
  <Empty
    egg={0}
    a={t('No hours to check')}
    b={t('When people have worked, paste the attendance sheet here. Everyone is matched for you.')}
  />
);
const Later = ({ a, b }) => <Empty egg={0} a={t(a)} b={t(b)} />;

export const FIRST = {
  today: Today,
  pay: Pay,
  coverage: Coverage,
  bills: Bills,
  company: Company,
  desk: Desk,
  requests: Requests,
  people: People,
  companies: Companies,
  hours: Hours,
  payout: () => <Later a="Nobody to pay yet" b="The bank file is made here once the hours are checked." />,
  moneyin: () => <Later a="No bills yet" b="Bills make themselves from approved hours. Payments are matched here." />,
  costs: () => <Later a="No team costs yet" b="Salaries and expenses go here." />,
  reports: () => <Later a="Nothing to report yet" b="Numbers start after the first shift." />,
};
