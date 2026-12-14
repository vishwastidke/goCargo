import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { BrandHeader } from './components/layout/BrandHeader';
import { getHomePath } from './config/roleHome';
import AuthModal from './features/auth/AuthModal';
import Button from './components/ui/Button';
import { useSearchParams } from 'react-router-dom';

const SCREENSHOTS = {
  findSpace: '/screenshots/find-space.png',
  filledForm: '/screenshots/find-space3.png',
  messages: '/screenshots/messages1.png',
  messages2: '/screenshots/meassages2.png',
  timeline: '/screenshots/transit-timeline2.png',
  bookingsTable: '/screenshots/bookings-table2.jpg',
  deliveryCode: '/screenshots/delivery-timeline.png',
  containersTable: '/screenshots/operator-containers.png',
  adminDashboard: '/screenshots/admin-dashboard.png',
};

const FAQS = [
  {
    q: 'Do I need to pay for a full 20ft or 40ft container if my cargo is small?',
    a: 'No. Exporters and importers book only the exact cubic meters (CBM) needed inside partially filled railway containers moving between Inland Container Depots (ICDs) and ports.',
  },
  {
    q: 'How do rail Logistics Service Providers (LSPs) list spare container space?',
    a: 'Rail operators apply through the app and undergo a manual facility and data-quality inspection. Once approved by admin, they publish live container-wise CBM availability and accept prepaid bookings.',
  },
  {
    q: 'Can exporters and operators chat before confirming a booking?',
    a: 'Yes. Every container listing includes a built-in direct chat window so both sides can confirm cargo specs, HSN codes, packaging, and depot gate-in deadlines before payment.',
  },
  {
    q: 'How does the live demo environment work?',
    a: 'Clicking any Try Live Demo or role button logs you into a pre-seeded demo account (Exporter, Rail Operator, or Admin) with simulated rail transit states and delivery verification codes—no sign-up required.',
  },
];

function FadeSection({ id, bg = 'bg-surface', children }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section id={id} className={`${bg} py-[56px] lg:py-[96px]`}>
      <div
        ref={ref}
        className={`mx-auto w-full max-w-[1120px] px-5 sm:px-6 transition-all duration-500 ease-out ${
          visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        {children}
      </div>
    </section>
  );
}

function ScreenshotFrame({ src, alt, label, className = '', onEnlarge }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      onClick={() => onEnlarge && onEnlarge({ src, alt, label })}
      className={`group relative overflow-hidden rounded-banner border border-line bg-surface shadow-sm ${
        onEnlarge ? 'cursor-pointer lg:cursor-default' : ''
      } ${className}`}
    >
      {!imgError ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-auto block object-cover"
        />
      ) : (
        <div className="flex min-h-[200px] w-full flex-col items-center justify-center bg-page p-6 text-center">
          <div className="mb-2 rounded-banner border border-line bg-surface px-3 py-1.5 text-[14px] font-medium text-ink">
            {label || alt}
          </div>
          <p className="text-[14px] text-ink-muted">
            Screenshot: <code className="text-ink">{src}</code>
          </p>
        </div>
      )}

      {onEnlarge && (
        <span className="lg:hidden absolute bottom-2.5 right-2.5 rounded-banner border border-line bg-surface/95 px-2.5 py-1 text-small font-medium text-ink shadow-float">
          Tap to enlarge
        </span>
      )}
    </div>
  );
}

export default function LandingPage({ onDemoLogin }) {
  const user = useSelector((s) => s.auth?.user?.data);
  const [authMode, setAuthMode] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Two-way role toggles (Exporter primary/default)
  const [calcRole, setCalcRole] = useState('EXPORTER');
  const [howRole, setHowRole] = useState('EXPORTER');
  const [cbm, setCbm] = useState(8);

  const [openFaq, setOpenFaq] = useState(0);
  const [enlargedImage, setEnlargedImage] = useState(null);
  const [laptopModalRole, setLaptopModalRole] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [demoBusy, setDemoBusy] = useState(null); // which role is logging in
  const [demoError, setDemoError] = useState('');

  useEffect(() => {
    document.documentElement.style.scrollBehavior = 'smooth';
    return () => {
      document.documentElement.style.scrollBehavior = '';
    };
  }, []);

  useEffect(() => {
    const mode = searchParams.get('login') ? 'login' : searchParams.get('signup') ? 'signup' : null;
    if (!mode) return;

    setAuthMode(mode);

    // Remove the note so a refresh doesn't reopen the modal after it's closed
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  if (user) return <Navigate to={getHomePath(user)} replace />;

  // Calculator math (20ft rail container = 33 CBM)
  const fullContainerRate = 54000;
  const ratePerCbm = 1850;
  const sharedRailCost = cbm * ratePerCbm;
  const estimatedSavings = Math.max(0, fullContainerRate - sharedRailCost);

  const handleDemoTrigger = async (role = 'EXPORTER') => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setCopiedLink(false);
      setLaptopModalRole(role);
      return;
    }
    if (!onDemoLogin) {
      setAuthMode('signup'); // demo is off, so behave as before
      return;
    }
    setDemoBusy(role);
    setDemoError('');
    try {
      await onDemoLogin(role); // the parent logs in and navigates
    } catch {
      setDemoError('Could not start the demo. Please try again in a moment.');
    } finally {
      setDemoBusy(null);
    }
  };
  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
    } catch {
      setCopiedLink(true);
    }
  };

  return (
    <div className="min-h-screen bg-surface font-sans text-ink antialiased">
      {/* 0. Demo Strip (~36px, light grey, small text, centered) */}
      <div className="border-b border-line bg-page text-small text-ink-muted">
        <div className="mx-auto flex max-w-page justify-between gap-4 px-6 py-2">
          <span>Demo environment. Payments and tracking are simulated.</span>
          <span className="hidden gap-4 sm:flex">
            {['Built by V', 'GitHub', "How it's built"].map((t) => (
              <a
                key={t}
                href="#project"
                className={`underline underline-offset-2 hover:text-accent ${focus}`}
              >
                {t}
              </a>
            ))}
          </span>
        </div>
      </div>

      {/* 1. Menu Bar (~72px) */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-line">
        <nav className="mx-auto flex h-[72px] w-full max-w-[1120px] items-center justify-between px-5 sm:px-6">
          <a href="#" className="flex items-center gap-2.5 cursor-pointer">
            <BrandHeader size="sm" to={getHomePath(user)} />
          </a>

          <div className="ml-36 hidden lg:flex items-center gap-7 text-[14px] text-ink-soft">
            <a href="#how-it-works" className="hover:text-accent transition cursor-pointer">
              How it Works
            </a>
            <a href="#shipments" className="hover:text-accent transition cursor-pointer">
              Shipments &amp; Fleet
            </a>
            <a href="#audiences" className="hover:text-accent transition cursor-pointer">
              Exporters &amp; LSPs
            </a>
            <a href="#faq" className="hover:text-accent transition cursor-pointer">
              FAQ
            </a>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden lg:block">
              <Button variant="secondary" onClick={() => setAuthMode('login')}>
                Login
              </Button>
            </div>
            <Button onClick={() => handleDemoTrigger('EXPORTER')}>Try Live Demo</Button>

            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-control border border-line bg-surface text-ink hover:bg-page cursor-pointer"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-line bg-surface px-5 py-4">
            <div className="mx-auto flex max-w-[1120px] flex-col gap-3 text-[16px] text-ink-soft">
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-ink"
              >
                How it Works
              </a>
              <a
                href="#shipments"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-ink"
              >
                Shipments &amp; Fleet
              </a>
              <a
                href="#audiences"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-ink"
              >
                Exporters &amp; LSPs
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-ink"
              >
                FAQ
              </a>
              <div className="pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthMode('login');
                  }}
                  className="text-[14px] font-medium text-accent-ink hover:underline cursor-pointer"
                >
                  Login with account →
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2. Hero Section */}
        <section className="bg-surface py-[56px] lg:py-[96px]">
          <div className="mx-auto w-full max-w-[1120px] px-5 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left 55% */}
              <div className="lg:col-span-7 flex flex-col items-start">
                <h1 className="text-[36px] sm:text-[42px] lg:text-[48px] font-medium tracking-tight text-ink leading-[1.12]">
                  Share spare space in nearby railway cargo containers.
                </h1>

                <p className="mt-5 text-[16px] lg:text-[18px] font-normal text-ink-soft leading-[1.6] max-w-[560px]">
                  Exporters book exact cubic meters without paying for an empty container, while
                  verified rail operators monetize unused space on scheduled rakes—with direct chat
                  and online payment.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3 w-full sm:w-auto">
                  <Button
                    onClick={() => handleDemoTrigger('EXPORTER')}
                    className="flex-1 sm:flex-initial justify-center"
                  >
                    Explore as Exporter
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => handleDemoTrigger('LSP')}
                    className="flex-1 sm:flex-initial justify-center"
                  >
                    Explore as Rail Operator (LSP)
                  </Button>
                </div>

                <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[14px] text-ink-muted">
                  <span>No sign-up needed</span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => handleDemoTrigger('ADMIN')}
                    className="text-accent-ink hover:underline cursor-pointer font-medium"
                  >
                    Open Admin inspection view →
                  </button>
                </div>
              </div>

              {/* Right 45%: Dual-Role Calculator */}
              <div className="lg:col-span-5 w-full">
                <div className="rounded-banner border border-line bg-page p-6">
                  <div className="grid grid-cols-2 rounded-control border border-line bg-surface p-1 text-[14px]">
                    <button
                      type="button"
                      onClick={() => setCalcRole('EXPORTER')}
                      className={`rounded-control py-1.5 font-medium transition cursor-pointer ${
                        calcRole === 'EXPORTER'
                          ? 'bg-accent text-white'
                          : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      I&apos;m shipping cargo
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalcRole('LSP')}
                      className={`rounded-control py-1.5 font-medium transition cursor-pointer ${
                        calcRole === 'LSP' ? 'bg-accent text-white' : 'text-ink-soft hover:text-ink'
                      }`}
                    >
                      I operate containers
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-[14px] font-medium text-ink">
                      {calcRole === 'EXPORTER'
                        ? 'Consignment volume needed'
                        : 'Spare container space listed'}
                    </span>
                    <span className="rounded-control border border-accent-line bg-accent-soft px-2.5 py-0.5 text-[14px] font-medium text-accent-ink tabular-nums">
                      {cbm} CBM
                    </span>
                  </div>

                  <p className="mt-1 text-[14px] text-ink-muted">
                    {calcRole === 'EXPORTER'
                      ? 'Compare partial rail booking against a full 20ft container (33 CBM).'
                      : 'See extra revenue recovered from unfilled volume on a 20ft rail container.'}
                  </p>

                  <div className="mt-4">
                    <input
                      id="hero-cbm-slider"
                      type="range"
                      min="1"
                      max="33"
                      value={cbm}
                      onChange={(e) => setCbm(Number(e.target.value))}
                      aria-label="Container volume in CBM"
                      className="w-full accent-accent cursor-pointer"
                    />
                    <div className="mt-2 flex justify-between text-[14px] text-ink-muted tabular-nums">
                      <span>{calcRole === 'EXPORTER' ? '1 CBM' : '1 CBM'}</span>
                      <span>{calcRole === 'EXPORTER' ? '33 CBM' : '33 CBM'}</span>
                    </div>
                  </div>

                  {calcRole === 'EXPORTER' ? (
                    <div className="mt-5 rounded-banner border border-line bg-surface p-4 flex flex-col gap-2.5 text-[14px]">
                      <div className="flex items-center justify-between">
                        <span className="text-ink-soft">Full 20ft rail container</span>
                        <span className="text-ink-muted line-through tabular-nums">
                          ₹{fullContainerRate.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-ink-soft">Your partial space ({cbm} CBM)</span>
                        <span className="font-medium text-ink tabular-nums">
                          ₹{sharedRailCost.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="border-t border-line-strong pt-2.5 flex items-center justify-between">
                        <span className="font-medium text-success-ink">
                          Estimated freight saved
                        </span>
                        <span className="text-[18px] font-medium text-success-ink tabular-nums">
                          ₹{estimatedSavings.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <span className="text-ink-muted text-caption ">
                        {' '}
                        Your share is the operator's rate per CBM (₹
                        {ratePerCbm.toLocaleString('en-IN')}) times your CBM. Rates shown are sample
                        data.
                      </span>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-banner border border-line bg-surface p-4 flex flex-col gap-2.5 text-[14px]">
                      <div className="flex items-center justify-between">
                        <span className="text-ink-soft">Unlisted empty space ({cbm} CBM)</span>
                        <span className="text-ink-muted tabular-nums">₹0 earned</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-ink-soft">Published rate per CBM</span>
                        <span className="font-medium text-ink tabular-nums">
                          ₹{ratePerCbm.toLocaleString('en-IN')} / CBM
                        </span>
                      </div>
                      <div className="border-t border-line-strong pt-2.5 flex items-center justify-between">
                        <span className="font-medium text-success-ink">
                          Extra revenue recovered
                        </span>
                        <span className="text-[18px] font-medium text-success-ink tabular-nums">
                          +₹{sharedRailCost.toLocaleString('en-IN')}
                        </span>
                      </div>
                      <span className="text-ink-muted text-caption flex justify-center">
                        Rates shown are sample data
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Find Space Screenshot */}
        <FadeSection id="find-space" bg="bg-surface">
          <div>
            <h2 className="text-[26px] lg:text-[32px] font-medium tracking-tight text-ink mb-5">
              Real-time container space suitable for your cargo
            </h2>

            <div className="overflow-hidden rounded-banner border border-line bg-surface shadow-sm">
              <div className="flex items-center gap-2 border-b border-line bg-page px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-line-strong" />
                <div className="ml-3 rounded-control border border-line bg-surface px-3 py-0.5 text-[14px] text-ink-muted">
                  app.gocargo.in/find
                </div>
              </div>

              <ScreenshotFrame
                src={SCREENSHOTS.findSpace}
                alt="Container-wise rail availability board showing remaining CBM and rates"
                label="Container-Wise Rail Space Board"
                className="border-0 rounded-none shadow-none"
                onEnlarge={setEnlargedImage}
              />
            </div>

            <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <p className="text-[16px] lg:text-[18px] text-ink-soft">
                Tell us your cargo. See containers with space, and what you&apos;d pay for each.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button onClick={() => handleDemoTrigger('EXPORTER')}>Try this yourself</Button>
                <Button variant="secondary" onClick={() => handleDemoTrigger('LSP')}>
                  Manage as Operator
                </Button>
              </div>
            </div>
          </div>
        </FadeSection>

        {/* 4. Trust Strip */}
        <FadeSection id="trust-strip" bg="bg-page">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 shrink-0 text-accent mt-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <div>
                <div className="text-[16px] font-medium text-ink">Instant trader signup</div>
                <div className="text-[14px] text-ink-soft mt-0.5">Self-register with zero wait</div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 shrink-0 text-accent mt-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <div>
                <div className="text-[16px] font-medium text-ink">Inspected rail LSPs</div>
                <div className="text-[14px] text-ink-soft mt-0.5">
                  Verified data &amp; depot checks
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 shrink-0 text-accent mt-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                />
              </svg>
              <div>
                <div className="text-[16px] font-medium text-ink">Direct two-way chat</div>
                <div className="text-[14px] text-ink-soft mt-0.5">
                  Trader &amp; LSP coordinate live
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <svg
                className="h-5 w-5 shrink-0 text-accent mt-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              <div>
                <div className="text-[16px] font-medium text-ink">Prepaid &amp; OTP verified</div>
                <div className="text-[14px] text-ink-soft mt-0.5">
                  Online payment &amp; code handoff
                </div>
              </div>
            </div>
          </div>
        </FadeSection>

        {/* 5. How It Works */}
        <FadeSection id="how-it-works" bg="bg-surface">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-[28px] lg:text-[32px] font-medium tracking-tight text-ink">
                How it works
              </h2>
              <p className="mt-2 text-[16px] lg:text-[18px] text-ink-soft">
                {howRole === 'EXPORTER'
                  ? 'Book partial space in a railway container in three simple steps.'
                  : 'Get verified, publish open rail container capacity, and fill your rakes.'}
              </p>
            </div>

            <div className="inline-flex rounded-control border border-line bg-page p-1 text-[14px] self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setHowRole('EXPORTER')}
                className={`rounded-control px-3.5 py-1.5 font-medium transition cursor-pointer ${
                  howRole === 'EXPORTER'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                For Exporters
              </button>
              <button
                type="button"
                onClick={() => setHowRole('LSP')}
                className={`rounded-control px-3.5 py-1.5 font-medium transition cursor-pointer ${
                  howRole === 'LSP'
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-ink-soft hover:text-ink'
                }`}
              >
                For Rail Operators
              </button>
            </div>
          </div>

          {howRole === 'EXPORTER' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="rounded-banner border border-line bg-surface p-5 flex flex-col justify-between gap-5">
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-control bg-accent-soft text-[14px] font-medium text-accent-ink">
                    1
                  </span>
                  <h3 className="mt-3 text-[18px] font-medium text-ink">
                    Enter cargo &amp; match space
                  </h3>
                  <p className="mt-1 text-[16px] text-ink-soft">
                    Self-register instantly and filter nearby rail containers by ICD route and CBM.
                  </p>
                </div>
                <ScreenshotFrame
                  src={SCREENSHOTS.filledForm}
                  alt="Filled cargo search form"
                  label="Step 1: Cargo Search Form"
                  onEnlarge={setEnlargedImage}
                />
              </div>

              <div className="rounded-banner border border-line bg-surface p-5 flex flex-col justify-between gap-5">
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-control bg-accent-soft text-[14px] font-medium text-accent-ink">
                    2
                  </span>
                  <h3 className="mt-3 text-[18px] font-medium text-ink">Chat &amp; pay online</h3>
                  <p className="mt-1 text-[16px] text-ink-soft">
                    Confirm stuffing cut-offs with the operator in-app and pay via gateway.
                  </p>
                </div>
                <ScreenshotFrame
                  src={SCREENSHOTS.messages}
                  alt="Direct messages screen between trader and rail operator"
                  label="Step 2: Direct Operator Chat"
                  onEnlarge={setEnlargedImage}
                />
              </div>

              <div className="rounded-banner border border-line bg-surface p-5 flex flex-col justify-between gap-5">
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-control bg-accent-soft text-[14px] font-medium text-accent-ink">
                    3
                  </span>
                  <h3 className="mt-3 text-[18px] font-medium text-ink">
                    Track transit to handoff
                  </h3>
                  <p className="mt-1 text-[16px] text-ink-soft">
                    Follow rail milestones and release delivery with your 6-digit handoff code.
                  </p>
                </div>
                <ScreenshotFrame
                  src={SCREENSHOTS.timeline}
                  alt="Shipment milestone timeline screen"
                  label="Step 3: Transit Timeline"
                  onEnlarge={setEnlargedImage}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="rounded-banner border border-line bg-surface p-5 flex flex-col justify-between gap-5">
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-control bg-accent-soft text-[14px] font-medium text-success-ink">
                    1
                  </span>
                  <h3 className="mt-3 text-[18px] font-medium text-ink">
                    Apply &amp; pass inspection
                  </h3>
                  <p className="mt-1 text-[16px] text-ink-soft">
                    Submit operator credentials; approval is granted after quality and data
                    verification.
                  </p>
                </div>
                <ScreenshotFrame
                  src={SCREENSHOTS.adminDashboard}
                  alt="Operator verification and inspection status"
                  label="Step 1: Inspection & Approval"
                  onEnlarge={setEnlargedImage}
                />
              </div>

              <div className="rounded-banner border border-line bg-surface p-5 flex flex-col justify-between gap-5">
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-control bg-accent-soft text-[14px] font-medium text-success-ink">
                    2
                  </span>
                  <h3 className="mt-3 text-[18px] font-medium text-ink">
                    Publish live container space
                  </h3>
                  <p className="mt-1 text-[16px] text-ink-soft">
                    List partially filled rail containers with real-time available CBM and per-unit
                    pricing.
                  </p>
                </div>
                <ScreenshotFrame
                  src={SCREENSHOTS.containersTable}
                  alt="Operator publishing container capacity"
                  label="Step 2: Container Space Board"
                  onEnlarge={setEnlargedImage}
                />
              </div>

              <div className="rounded-banner border border-line bg-surface p-5 flex flex-col justify-between gap-5">
                <div>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-control bg-accent-soft text-[14px] font-medium text-success-ink">
                    3
                  </span>
                  <h3 className="mt-3 text-[18px] font-medium text-ink">
                    Coordinate &amp; fulfill bookings
                  </h3>
                  <p className="mt-1 text-[16px] text-ink-soft">
                    Chat directly with shippers, update transit milestones, and verify delivery via
                    OTP.
                  </p>
                </div>
                <ScreenshotFrame
                  src={SCREENSHOTS.messages2}
                  alt="Operator chatting with exporter on booking"
                  label="Step 3: Shipper Chat & Fulfillment"
                  onEnlarge={setEnlargedImage}
                />
              </div>
            </div>
          )}
        </FadeSection>

        {/* 6. Your Shipments */}
        <FadeSection id="shipments" bg="bg-page">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-4 flex flex-col gap-4">
              <h2 className="text-[28px] lg:text-[32px] font-medium tracking-tight text-ink">
                Every shipment in one place.
              </h2>

              <ul className="mt-2 flex flex-col gap-4 text-[16px] text-ink-soft">
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>
                    <strong className="font-medium text-ink">Shared live statuses:</strong>{' '}
                    Exporters track booking progress while operators manage capacity and dispatch
                    states.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>
                    <strong className="font-medium text-ink">Locked upfront pricing:</strong> Exact
                    CBM rate and online payment status stay visible to both parties.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>
                    <strong className="font-medium text-ink">Chat thread:</strong> Every
                    conversation stays attached to its container and booking ID.
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-8">
              <ScreenshotFrame
                src={SCREENSHOTS.bookingsTable}
                alt="Bookings table showing shipment statuses, prices, and chat links"
                label="Unified Bookings & Container Status View"
                onEnlarge={setEnlargedImage}
              />
            </div>
          </div>
        </FadeSection>

        {/* 7. Follow a Booking */}
        <FadeSection id="follow-booking" bg="bg-surface">
          <div className="text-center max-w-[640px] mx-auto">
            <h2 className="text-[28px] lg:text-[32px] font-medium tracking-tight text-ink">
              Follow a booking from depot to delivery
            </h2>
            <p className="mt-2 text-[16px] lg:text-[18px] text-ink-soft">
              Operators update each rail milestone in real time until the exporter&apos;s consignee
              confirms receipt.
            </p>
          </div>

          <div className="mt-10 mx-auto max-w-[920px]">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 lg:gap-2 relative">
              {[
                { step: 'Booked', desc: 'Space locked & paid online', done: true },
                { step: 'Picked up', desc: 'Cargo gated in at origin ICD', done: true },
                { step: 'In transit', desc: 'Rail rake moving on corridor', active: true },
                { step: 'Arrived', desc: 'Container unloaded at destination', done: false },
                {
                  step: 'Delivered with code',
                  desc: 'Verified via 6-digit handoff code',
                  done: false,
                },
              ].map((item, idx, arr) => (
                <div
                  key={item.step}
                  className="flex lg:flex-col items-start lg:items-center lg:text-center flex-1 relative"
                >
                  {idx < arr.length - 1 && (
                    <>
                      <div className="lg:hidden absolute left-[13px] top-7 bottom-[-24px] w-[2px] bg-line" />
                      <div className="hidden lg:block absolute left-[50%] right-[-50%] top-[13px] h-[2px] bg-line" />
                    </>
                  )}

                  <div
                    className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[14px] font-medium ${
                      item.done
                        ? 'border-success bg-success text-white'
                        : item.active
                          ? 'border-accent bg-accent text-white'
                          : 'border-line-strong bg-surface text-ink-muted'
                    }`}
                  >
                    {item.done ? '✓' : idx + 1}
                  </div>

                  <div className="ml-3.5 lg:ml-0 lg:mt-3">
                    <div className="text-[16px] font-medium text-ink">{item.step}</div>
                    <div className="text-[14px] text-ink-muted mt-0.5">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 mx-auto max-w-[840px]">
            <p className="mt-3 text-center text-[14px] text-ink-muted">
              Simulated transit: in the demo environment, switch between Operator and Exporter to
              advance stages and verify the 6-digit delivery code.
            </p>
          </div>
        </FadeSection>

        {/* 8. Two Audiences */}
        <FadeSection id="audiences" bg="bg-page">
          <div className="mb-10">
            <h2 className="text-[28px] lg:text-[32px] font-medium tracking-tight text-ink">
              Two sides, one railway consolidation platform
            </h2>
            <p className="mt-2 text-[16px] lg:text-[18px] text-ink-soft">
              Built for small-lot traders booking space and rail operators filling unused container
              volume.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left: Exporters */}
            <div className="rounded-banner border border-accent-line bg-surface p-6 lg:p-7 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-block rounded-control bg-accent-soft px-2.5 py-1 text-[14px] font-medium text-accent-ink">
                    For Exporters &amp; Importers
                  </span>
                  <span className="text-[14px] text-ink-muted">Instant self-signup</span>
                </div>

                <h3 className="mt-4 text-[22px] font-medium text-ink">
                  Book partial rail space with zero waiting
                </h3>
                <p className="mt-2 text-[16px] text-ink-soft">
                  Register in seconds with no inspection hurdles. Compare container-wise space
                  across nearby ICDs, chat directly with operators, and pay online.
                </p>

                <ul className="mt-5 flex flex-col gap-2.5 text-[16px] text-ink-soft">
                  <li>· Instant self-registration — no approval queue</li>
                  <li>· Transparent per-CBM pricing with no broker markups</li>
                  <li>· Direct operator chat &amp; code-protected destination release</li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button onClick={() => handleDemoTrigger('EXPORTER')}>Try Exporter Demo</Button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="text-[14px] font-medium text-accent-ink hover:underline cursor-pointer"
                >
                  Create trader account →
                </button>
              </div>
            </div>

            {/* Right: Rail Operators / LSPs */}
            <div className="rounded-banner border border-line bg-surface overflow-hidden flex flex-col justify-between">
              <div>
                <div className="p-6 lg:p-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block rounded-control bg-success-soft px-2.5 py-1 text-[14px] font-medium text-success-ink">
                      For Rail Logistics Providers (LSPs)
                    </span>
                    <span className="text-[14px] text-ink-muted">Inspection-verified</span>
                  </div>

                  <h3 className="mt-3 text-[22px] font-medium text-ink">
                    Monetize unused container capacity
                  </h3>
                  <p className="mt-2 text-[16px] text-ink-soft">
                    Apply online and get approved after data-quality inspection. Publish real-time
                    spare volume on scheduled rail rakes and receive prepaid bookings.
                  </p>
                  <ul className="mt-5 flex flex-col gap-2.5 text-[16px] text-ink-soft">
                    <li>· Publish containers — Fill the empty space</li>
                    <li>· Set your own rates and cargo types you accept</li>
                    <li>· Manage containers and bookings in one place</li>
                  </ul>
                </div>
              </div>

              <div className="px-6 pb-6 lg:px-7 lg:pb-7 flex flex-wrap items-center gap-3">
                <Button variant="secondary" onClick={() => handleDemoTrigger('LSP')}>
                  Try Operator Demo
                </Button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="text-[14px] font-medium text-ink-soft hover:text-accent-ink hover:underline cursor-pointer"
                >
                  Apply as rail operator →
                </button>
              </div>
            </div>
          </div>
        </FadeSection>

        {/* 9. What's Inside */}
        <FadeSection id="whats-inside" bg="bg-surface">
          <div className="mb-10">
            <h2 className="text-[28px] lg:text-[32px] font-medium tracking-tight text-ink">
              What&apos;s inside the platform
            </h2>
            <p className="mt-2 text-[16px] lg:text-[18px] text-ink-soft">
              Every tool needed for exporters, rail operators, and platform admins.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  title: 'Container-wise inventory',
                  desc: 'Live remaining CBM and weight updated per railway container.',
                },
                {
                  title: 'LSP inspection gate',
                  desc: 'Admin approval workflow verifies operator data quality before listing.',
                },
                {
                  title: '15-min slot holds',
                  desc: 'Temporary capacity lock while the exporter completes payment.',
                },
                {
                  title: 'Online payment gateway',
                  desc: 'Instant checkout with prepaid booking confirmation for operators.',
                },
                {
                  title: 'Two-way contextual chat',
                  desc: 'Direct messaging tied to each shipment and container listing.',
                },
                {
                  title: 'OTP delivery handoff',
                  desc: 'Six-digit code verification before marking cargo delivered.',
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-banner border border-line bg-surface p-4 flex flex-col gap-2"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-control bg-accent-soft text-accent-ink">
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-[16px] font-medium text-ink">{feat.title}</h3>
                  <p className="text-[14px] text-ink-soft leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>

            <div className="lg:col-span-4 flex flex-col gap-2.5">
              <ScreenshotFrame
                src={SCREENSHOTS.adminDashboard}
                alt="Admin inspection and platform oversight dashboard"
                label="Admin Inspection & Oversight"
                onEnlarge={setEnlargedImage}
              />
              <div className="flex items-center justify-between text-[14px] text-ink-muted px-0.5">
                <span>Admin inspection &amp; audit view</span>
                <button
                  type="button"
                  onClick={() => handleDemoTrigger('ADMIN')}
                  className="text-accent-ink hover:underline cursor-pointer font-medium"
                >
                  Inspect Admin →
                </button>
              </div>
            </div>
          </div>
        </FadeSection>

        {/* 10. See It in 2 Minutes */}
        {/* <FadeSection id="walkthrough" bg="bg-page">
          <div className="rounded-banner border border-line bg-surface p-6 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6">
                <span className="text-[14px] font-medium text-accent-ink">
                  Guided Two-Way Walkthrough
                </span>
                <h2 className="mt-1 text-[28px] lg:text-[32px] font-medium tracking-tight text-ink">
                  See both sides in 2 minutes
                </h2>
                <p className="mt-2 text-[16px] text-ink-soft">
                  Experience the full Exporter + Rail Operator loop in the live sandbox:
                </p>

                <ol className="mt-5 flex flex-col gap-3 text-[16px] text-ink">
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-page border border-line text-[14px] font-medium text-ink">
                      1
                    </span>
                    <span>Open the <strong className="font-medium">Exporter demo</strong> and find partial space on a nearby rail container.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-page border border-line text-[14px] font-medium text-ink">
                      2
                    </span>
                    <span>Chat with the operator and pay online to lock your CBM slot.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-page border border-line text-[14px] font-medium text-ink">
                      3
                    </span>
                    <span>Switch to the <strong className="font-medium">Rail Operator demo</strong> to publish container space and advance transit.</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-page border border-line text-[14px] font-medium text-ink">
                      4
                    </span>
                    <span>Open <strong className="font-medium">Admin view</strong> to inspect and approve new LSP applications.</span>
                  </li>
                </ol>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button onClick={() => handleDemoTrigger('EXPORTER')}>
                    Launch Exporter Demo
                  </Button>
                  <Button variant="secondary" onClick={() => handleDemoTrigger('LSP')}>
                    Launch Operator Demo
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <a
                  href="#footer-project"
                  onClick={(e) => {
                    e.preventDefault();
                    handleDemoTrigger('EXPORTER');
                  }}
                  className="group relative block overflow-hidden rounded-banner border border-line bg-page shadow-sm cursor-pointer"
                >
                  <div className="aspect-video w-full flex flex-col items-center justify-center bg-page p-6 text-center relative">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-float transition-transform group-hover:scale-105">
                      <svg className="h-6 w-6 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                    <span className="mt-3 text-[16px] font-medium text-ink">
                      Watch 2-minute product walkthrough
                    </span>
                    <span className="mt-1 text-[14px] text-ink-muted">
                      Exporter booking + Operator container management · 02:14
                    </span>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </FadeSection> */}

        {/* 11. FAQ */}
        <FadeSection id="faq" bg="bg-surface">
          <div className="mx-auto w-full max-w-[720px]">
            <h2 className="text-[28px] lg:text-[32px] font-medium tracking-tight text-ink mb-8">
              Frequently asked questions
            </h2>

            <div className="flex flex-col gap-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-banner border border-line bg-surface overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[16px] font-medium text-ink hover:bg-page transition cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <span className="shrink-0 text-[18px] text-ink-muted">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-4 text-[16px] text-ink-soft leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </FadeSection>
      </main>

      {/* 12. Footer */}
      <footer id="footer-project" className="bg-page py-[28px] lg:py-[56px]">
        <div className="mx-auto w-full max-w-[1120px] px-5 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div>
                <div className="flex items-center gap-2.5">
                  <BrandHeader size="sm" to={getHomePath(user)} />
                </div>
                <p className="mt-3 text-[16px] text-ink-soft max-w-[400px]">
                  Two-way railway container consolidation marketplace connecting small-lot traders
                  with inspected rail operators.
                </p>
              </div>

              <div className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-ink-soft">
                <a href="#find-space" className="hover:text-ink hover:underline cursor-pointer">
                  Live Marketplace
                </a>
                <a href="#how-it-works" className="hover:text-ink hover:underline cursor-pointer">
                  How it Works
                </a>
                <a href="#audiences" className="hover:text-ink hover:underline cursor-pointer">
                  Exporters &amp; LSPs
                </a>
                <a href="#faq" className="hover:text-ink hover:underline cursor-pointer">
                  FAQ
                </a>
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className="hover:text-ink hover:underline cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className="hover:text-ink hover:underline cursor-pointer"
                >
                  Sign up
                </button>
              </div>

              <p className="text-[14px] text-ink-muted">
                © {new Date().getFullYear()} GoCargo. Demo environment · Built by V.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-banner border border-line bg-surface p-6">
                <h3 className="text-[16px] font-medium text-ink">About this project</h3>
                <p className="mt-2 text-[14px] text-ink-soft leading-relaxed">
                  Full-stack railway LCL consolidation platform featuring role-based access
                  (Exporter, Rail LSP, Admin), inspection-gated operator onboarding, transactional
                  slot holds, real-time chat, and OTP delivery confirmation.
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {[
                    'React',
                    'Redux Toolkit',
                    'Tailwind CSS',
                    'Node.js',
                    'Express',
                    'PostgreSQL',
                    'Redis',
                    'Socket.IO',
                    'Drizzle ORM',
                  ].map((tech) => (
                    <span
                      key={tech}
                      className="rounded-control border border-line bg-page px-2.5 py-1 text-[14px] text-ink-soft"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center gap-5 text-[14px] font-medium text-accent-ink">
                  <a
                    href="https://github.com"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline cursor-pointer"
                  >
                    GitHub Repository ↗
                  </a>
                  <a href="#walkthrough" className="hover:underline cursor-pointer">
                    2-Min Demo Video
                  </a>
                  <a
                    href="https://linkedin.com"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:underline cursor-pointer"
                  >
                    LinkedIn ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile / Tablet (< 1024px) "Best on a laptop" Modal */}
      {laptopModalRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={() => setLaptopModalRole(null)}
        >
          <div
            className="w-full max-w-[400px] rounded-card border border-line bg-surface p-6 shadow-float"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-[18px] font-medium text-ink">Best experienced on a laptop</h3>
            <p className="mt-2 text-[14px] text-ink-soft leading-relaxed">
              The live workspace includes multi-column container tables, booking holds, and
              split-pane operator chat designed for desktop screens (1024px+).
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <Button onClick={handleCopyUrl} className="w-full justify-center">
                {copiedLink ? 'Link copied to clipboard ✓' : 'Copy demo link for laptop'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  const role = laptopModalRole;
                  setLaptopModalRole(null);
                  if (onDemoLogin) {
                    onDemoLogin(role);
                  } else {
                    setAuthMode('signup');
                  }
                }}
                className="w-full justify-center"
              >
                Continue on this device anyway
              </Button>
            </div>

            <button
              type="button"
              onClick={() => setLaptopModalRole(null)}
              className="mt-4 w-full text-center text-[14px] text-ink-muted hover:text-ink cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Mobile Tap-to-Enlarge Screenshot Lightbox */}
      {enlargedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4"
          onClick={() => setEnlargedImage(null)}
        >
          <div
            className="w-full max-w-[960px] rounded-card border border-line bg-surface p-3 shadow-float"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 px-1">
              <span className="text-[14px] font-medium text-ink">
                {enlargedImage.label || enlargedImage.alt}
              </span>
              <button
                type="button"
                onClick={() => setEnlargedImage(null)}
                className="rounded-control border border-line px-2.5 py-1 text-[14px] text-ink-soft hover:text-ink cursor-pointer"
              >
                Close
              </button>
            </div>
            <img
              src={enlargedImage.src}
              alt={enlargedImage.alt}
              className="w-full h-auto rounded-banner border border-line"
            />
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {authMode && (
        <AuthModal mode={authMode} onClose={() => setAuthMode(null)} onModeChange={setAuthMode} />
      )}
    </div>
  );
}
