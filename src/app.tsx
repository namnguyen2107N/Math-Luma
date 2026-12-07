import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { content, activityPaths, topicSlug, type Activity } from './content';
import { LearningProvider, useLearning, useLearningActions, useStorageStatus } from './learning';
import { useAuth } from './auth';
import type { Account } from './auth-config';
import { BrandMark, Icon } from './illustrations';
import { HeroVisual } from './hero-visual';
import { ActivityPage } from './workspace';

const moduleStyle: Record<string, { theme: string; icon: string; short: string; description: string }> = {
  DISCOVER: { theme: 'sky', icon: 'compass', short: 'Discover', description: 'Play with models and see how math works.' },
  SOLVE: { theme: 'mint', icon: 'pencil', short: 'Solve', description: 'Try a real-world problem with help when you need it.' },
  EXPLAIN: { theme: 'lilac', icon: 'message', short: 'Explain', description: 'Find the words to share your math thinking.' },
};

function Brand() {
  return <Link className="brand" to="/" aria-label="MathLuma home"><BrandMark/><span>Math<span>Luma</span></span></Link>;
}

function Header() {
  const auth = useAuth();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const activity = content.activities.find(item => activityPaths[item.activity_code] === location.pathname);
  useEffect(() => { setOpen(false); }, [location.pathname]);
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError('');
    const error = await auth.signOut();
    if (error) {
      setSignOutError(error);
      setSigningOut(false);
    }
  }

  return <header ref={header} className="site-header" onKeyDown={event => {
    if (event.key === 'Escape' && open) { setOpen(false); toggle.current?.focus(); }
  }}>
    <div className="shell header-inner">
      <Brand/>
      <nav className={'primary-nav' + (open ? ' open' : '')} id="primary-nav" aria-label="Main navigation">
        {content.modules.map(module => <NavLink key={module.module_code} to={module.route}
          className={({ isActive }) => isActive || module.module_code === activity?.module_code ? 'nav-active' : ''}>
          {moduleStyle[module.module_code].short}
        </NavLink>)}
        <NavLink className="mobile-progress" to="/progress"><Icon name="trend" size={20}/> My progress</NavLink>
        <button type="button" className="nav-sign-out" onClick={() => void signOut()} disabled={signingOut} lang="vi">
          <Icon name="log-out" size={20}/> Đăng xuất
        </button>
      </nav>
      <div className="header-actions">
        <NavLink className="progress-link" to="/progress"><Icon name="trend" size={20}/> My progress</NavLink>
        <button className="icon-button header-sign-out" type="button" onClick={() => void signOut()} disabled={signingOut}
          lang="vi" aria-label="Đăng xuất" title="Đăng xuất"><Icon name="log-out" size={21}/></button>
      </div>
      <button ref={toggle} className="icon-button nav-toggle" type="button" aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open} aria-controls="primary-nav" onClick={() => setOpen(value => !value)}><Icon name={open ? 'close' : 'menu'}/></button>
    </div>
    {signOutError && <p className="shell sign-out-error" role="alert" lang="vi">{signOutError}</p>}
  </header>;
}

function Footer() {
  return <footer className="site-footer"><div className="shell footer-inner">
    <Brand/><span>Math in English · Grade 5</span>
    <Link to="/progress">My progress <Icon name="arrow" size={17}/></Link>
  </div></footer>;
}

function ModuleCards() {
  return (
      <div className="module-grid">
        {content.modules.map(module => {
          const style = moduleStyle[module.module_code];
          return <Link className={'module-card ' + style.theme} key={module.module_code} to={module.route}>
            <span className="module-icon"><Icon name={style.icon} size={27}/></span>
            <span className="module-card-copy"><strong>{style.short}</strong><span>{style.description}</span></span>
            <span className="module-arrow"><Icon name="arrow" size={21}/></span>
          </Link>;
        })}
      </div>
  );
}

function ModulesPage() {
  return <section className="shell interior">
    <Breadcrumb entries={[{ name: 'Learning modules' }]}/>
    <div className="interior-heading mint"><span className="module-icon"><Icon name="compass" size={29}/></span>
      <div><h1>Choose how you want to learn</h1><p>Explore, solve a problem, or explain your thinking.</p></div>
    </div>
    <ModuleCards/>
  </section>;
}

function Home() {
  const [topic, setTopic] = useState(0);
  const lesson = content.lessons[topic];
  const first = activityPaths[lesson.activity_codes[0]];
  return <>
    <section className="shell hero">
      <div className="hero-copy">
        <div className="subject-label"><Icon name="star" size={17}/> Math in English · Grade 5</div>
        <h1>See how<br className="desktop-break"/> <span>math works.</span></h1>
        <p className="hero-description">Explore visual models, solve problems, and explain your thinking.</p>
        <fieldset className="topic-choice">
          <legend>Choose a topic</legend>
          {content.lessons.map((item, index) => <label className={'topic-option' + (topic === index ? ' selected' : '')} key={item.lesson_code}>
            <input type="radio" name="home-topic" checked={topic === index} onChange={() => setTopic(index)}/>
            <Icon name={index === 0 ? 'pie' : 'speed'} size={20}/>
            <span>{index === 0 ? 'Fractions' : 'Speed, Distance & Time'}</span>
          </label>)}
        </fieldset>
        <Link className="button primary hero-cta" to={first}>Start learning <Icon name="arrow" size={22}/></Link>
      </div>
      <HeroVisual key={lesson.lesson_code} topic={topic === 0 ? 'fractions' : 'speed'} title={lesson.title_en}/>
    </section>
    <section className="shell home-modules" id="modules" aria-labelledby="learn-your-way">
      <h2 id="learn-your-way">Learn your way</h2>
      <ModuleCards/>
    </section>
  </>;
}

export function Breadcrumb({ entries }: { entries: Array<{ name: string; to?: string }> }) {
  return <nav aria-label="Breadcrumb" className="breadcrumb">
    <ol><li><Link to="/">Home</Link></li>
      {entries.map(({ name, to }) => <li key={name}><Icon name="chevron" size={13}/>{to ? <Link to={to}>{name}</Link> : <span aria-current="page">{name}</span>}</li>)}
    </ol>
  </nav>;
}

export function statusText(progress?: { completed: boolean }) {
  return progress?.completed ? 'Completed' : progress ? 'In progress' : 'Not started';
}

export function ActivityLink({ activity }: { activity: Activity }) {
  const { progress } = useLearning();
  const current = progress[activity.activity_code];
  const style = moduleStyle[activity.module_code];
  return <Link className={'activity-link ' + style.theme} to={activityPaths[activity.activity_code]}>
    <span className="module-icon"><Icon name={current?.completed ? 'check' : style.icon} size={23}/></span>
    <span className="activity-link-copy"><strong>{activity.title_en}</strong><small>{style.short} · {activity.estimated_minutes} min</small></span>
    <span className={'status-tag' + (current?.completed ? ' done' : '')}>{statusText(current)}</span>
    <Icon name="arrow" size={21}/>
  </Link>;
}

function LessonPage({ overview = false }: { overview?: boolean }) {
  const learning = useLearningActions();
  const params = useParams();
  const selectedModule = overview ? undefined : content.modules.find(module => module.module_code.toLowerCase() === params.module);
  const selectedTopic = params.topic ? content.lessons.find(lesson => topicSlug(lesson.topic_code) === params.topic) : undefined;
  const progress = useLearning().progress;
  useEffect(() => {
    if (selectedModule && !params.topic) void learning.event('MODULE_OPENED', null, { module_code: selectedModule.module_code });
  }, [selectedModule, params.topic]);
  if ((!overview && !selectedModule) || (params.topic && !selectedTopic)) return <NotFound/>;
  const style = selectedModule && moduleStyle[selectedModule.module_code];
  const title = selectedTopic?.title_en ?? selectedModule?.title_en ?? 'Choose a topic';
  const entries = selectedModule && selectedTopic
    ? [{ name: style!.short, to: selectedModule.route }, { name: title }]
    : [{ name: title }];
  const chosenActivities = selectedTopic?.activity_codes.map(code => content.byActivity.get(code)!).filter(item => !selectedModule || item.module_code === selectedModule.module_code);
  return <section className="shell interior">
    <Breadcrumb entries={entries}/>
    <div className={'interior-heading ' + (style?.theme ?? 'sky')}>
      <span className="module-icon"><Icon name={style?.icon ?? 'book'} size={29}/></span>
      <div><h1>{title}</h1><p>{selectedTopic?.title_vi ?? selectedModule?.description_en ?? 'Choose a topic and follow it through Discover, Solve, and Explain.'}</p></div>
    </div>
    {selectedTopic ? <>
      <div className="activity-list">
        {chosenActivities?.map(item => <ActivityLink key={item.activity_code} activity={item}/>)}
      </div>
      {chosenActivities?.[0] && <div className="card lesson-goals"><h2>What you'll learn</h2>
        <ul>{chosenActivities[0].objectives.math.map(goal => <li key={goal}>{goal}</li>)}</ul></div>}
    </> : <div className="topic-grid">
      {content.lessons.map((lesson, index) => {
        const activities = lesson.activity_codes.map(code => content.byActivity.get(code)!)
          .filter(item => !selectedModule || item.module_code === selectedModule.module_code);
        const done = activities.filter(item => progress[item.activity_code]?.completed).length;
        const href = selectedModule
          ? selectedModule.route + '/' + topicSlug(lesson.topic_code)
          : activityPaths[activities.find(item => !progress[item.activity_code]?.completed)?.activity_code ?? activities[0].activity_code];
        return <Link className={'card lesson-topic ' + (index === 0 ? 'mint' : 'sky')} key={lesson.lesson_code} to={href}>
          <span className="module-icon"><Icon name={index === 0 ? 'pie' : 'speed'} size={26}/></span>
          <h2>{lesson.title_en}</h2><p lang="vi">{lesson.title_vi}</p>
          <span className="lesson-topic-bottom">{done} of {activities.length} completed <Icon name="arrow" size={21}/></span>
        </Link>;
      })}
    </div>}
  </section>;
}

function ProgressPage() {
  const { progress, lastActivity } = useLearning();
  const { remoteEnabled, sync, persistent, retry } = useStorageStatus();
  const done = content.activities.filter(activity => progress[activity.activity_code]?.completed).length;
  const recent = lastActivity ? content.byActivity.get(lastActivity) : undefined;
  const lesson = content.lessons.find(item => item.lesson_code === recent?.lesson_code);
  const next = recent && !progress[recent.activity_code]?.completed ? recent.activity_code
    : lesson?.activity_codes.find(code => !progress[code]?.completed)
      ?? content.activities.find(activity => !progress[activity.activity_code]?.completed)?.activity_code;
  return <section className="shell interior">
    <Breadcrumb entries={[{ name: 'My progress' }]}/>
    <div className="interior-heading lilac">
      <span className="module-icon"><Icon name="trend" size={30}/></span>
      <div><h1>My progress</h1><p>{done} of {content.activities.length} activities completed</p></div>
      {next && <Link className="button primary" to={activityPaths[next]}>{recent ? 'Continue learning' : 'Start learning'}<Icon name="arrow" size={20}/></Link>}
    </div>
    {!persistent && <p className="notice" role="status">Browser storage is unavailable. Progress is available while this page stays open.</p>}
    {remoteEnabled && <div className="notice" role="status">{sync === 'synced' ? 'Progress synced.' : sync === 'syncing' ? 'Syncing progress…' : 'Progress saved on this device.'}
      {sync === 'paused' && <button className="button text-button" type="button" onClick={retry}>Try sync again</button>}</div>}
    {content.lessons.map((item, index) => <section className="progress-lesson" key={item.lesson_code}>
      <h2><Icon name={index === 0 ? 'pie' : 'speed'} size={23}/>{item.title_en}</h2>
      <div className="activity-list">{item.activity_codes.map(code => <ActivityLink key={code} activity={content.byActivity.get(code)!}/>)}</div>
    </section>)}
  </section>;
}

function NotFound() {
  return <section className="shell interior"><div className="card empty-state"><Icon name="compass" size={38}/><h1>Page not found</h1><p>Choose a topic to keep learning.</p><Link className="button primary" to="/lessons">Browse topics<Icon name="arrow" size={20}/></Link></div></section>;
}

function App() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const item = content.activities.find(activity => activityPaths[activity.activity_code] === pathname);
    document.title = item ? item.title_en + ' · MathLuma' : pathname === '/progress' ? 'My progress · MathLuma' : 'MathLuma · See how math works';
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname]);
  return <><a className="skip-link" href="#main" onClick={event => { event.preventDefault(); main.current?.scrollIntoView(); main.current?.focus(); }}>Skip to content</a><Header/>
    <main ref={main} id="main" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Home/>}/>
        <Route path="/modules" element={<ModulesPage/>}/>
        <Route path="/modules/:module" element={<LessonPage/>}/>
        <Route path="/modules/:module/:topic" element={<LessonPage/>}/>
        <Route path="/lessons" element={<LessonPage overview/>}/>
        {content.activities.map(activity => <Route key={activity.activity_code} path={activityPaths[activity.activity_code]}
          element={<ActivityPage key={activity.activity_code} activity={activity}/>}/>)}
        <Route path="/progress" element={<ProgressPage/>}/>
        <Route path="*" element={<NotFound/>}/>
      </Routes>
    </main><Footer/></>;
}


export function AuthenticatedApp({ account }: { account: Account }) {
  return <LearningProvider key={account.id} account={account}><App/></LearningProvider>;
}
