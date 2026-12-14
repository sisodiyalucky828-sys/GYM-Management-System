import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Dumbbell,
  Flame,
  HeartPulse,
  Mail,
  MapPin,
  Menu,
  Phone,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Timer,
  Users,
  X,
  Send,
  CheckCircle2,
} from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import ThemeToggle from '../components/common/ThemeToggle';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';

const FACILITIES = [
  {
    title: 'Olympic Lifting Bays',
    desc: '12 competition platforms with calibrated Eleiko plates, competition racks, and chalk-friendly rubber flooring.',
    icon: Dumbbell,
    tag: 'Zone 01',
  },
  {
    title: '40m Nitro Turf Arena',
    desc: 'Weighted sled lanes, battle ropes, Assault AirBikes, and Concept2 rowers for explosive metabolic output.',
    icon: Flame,
    tag: 'Zone 02',
  },
  {
    title: 'Combat & Heavy Bag Studio',
    desc: 'Pro-grade heavy bags, speed balls, and technical boxing/kickboxing ring with padded shock floor.',
    icon: ShieldCheck,
    tag: 'Zone 03',
  },
  {
    title: 'Infrared Sauna & Recovery',
    desc: 'Post-lift contrast therapy featuring infrared sauna cabins, cold plunge tubs, and percussion therapy.',
    icon: HeartPulse,
    tag: 'Zone 04',
  },
  {
    title: 'InBody 770 Assessment Lab',
    desc: 'Bi-weekly segmental muscle, visceral fat, and metabolic rate scans synced straight to your member portal.',
    icon: Sparkles,
    tag: 'Zone 05',
  },
  {
    title: '24/7 Smart Keycard Access',
    desc: 'Automated attendance check-in, digital lockers, private showers, and clean protein fuel bar.',
    icon: Timer,
    tag: 'Zone 06',
  },
];

const PROGRAMS = [
  {
    name: 'Power & Hypertrophy',
    duration: '60 min',
    intensity: 'High',
    desc: 'Structured barbell strength cycles paired with progressive hypertrophy accessory blocks.',
  },
  {
    name: 'Metabolic HIIT Burn',
    duration: '45 min',
    intensity: 'Peak',
    desc: 'Heart-rate-zone interval waves across turf sleds, ski ergs, and kettlebell complexes.',
  },
  {
    name: 'Strike & Conditioning',
    duration: '50 min',
    intensity: 'High',
    desc: 'Boxing pad combinations, heavy bag rounds, and rotational core conditioning.',
  },
  {
    name: 'Athletic Mobility & Rehab',
    duration: '45 min',
    intensity: 'Moderate',
    desc: 'Joint health, thoracic mobility, and posterior chain activation for pain-free heavy lifting.',
  },
];

const FALLBACK_PLANS = [
  {
    id: 1,
    name: '1 Month',
    durationMonths: 1,
    price: 2499,
    description: 'Flexible monthly access with full floor, locker, and initial InBody assessment.',
    features: ['Full gym floor access', 'Initial InBody body scan', 'Digital attendance tracking'],
  },
  {
    id: 2,
    name: '3 Months',
    durationMonths: 3,
    price: 6499,
    description: 'Build momentum with 90 days of structured programming and group classes.',
    features: ['Everything in 1 Month', 'Unlimited group HIIT & Strength classes', '1 trainer form check-in'],
  },
  {
    id: 3,
    name: '6 Months',
    durationMonths: 6,
    price: 11499,
    popular: true,
    description: 'Most popular transformation plan with bi-weekly scans and nutrition roadmap.',
    features: ['24/7 keycard gym access', 'Assigned coach & custom workout plan', 'Bi-weekly InBody progress reports'],
  },
  {
    id: 4,
    name: '12 Months',
    durationMonths: 12,
    price: 19999,
    description: 'Best annual value with VIP recovery lounge and priority personal coaching.',
    features: ['All-access 24/7 + Recovery Sauna', 'Monthly 1-on-1 coach review', '4 free guest passes/year'],
  },
  {
    id: 5,
    name: 'Custom Membership',
    durationMonths: 0,
    price: 3999,
    description: 'Tailored corporate, off-peak, or short-term competition prep memberships.',
    features: ['Custom duration & billing cycle', 'Optional 1-on-1 PT bundles', 'Dedicated account manager'],
  },
];

const FALLBACK_TRAINERS = [
  {
    id: 1,
    fullName: 'Vikram Rathore',
    specialization: 'Strength & Powerlifting (CSCS)',
    experienceYears: 9,
    scheduleSummary: 'Mon–Sat • 6 AM – 2 PM',
    availabilityStatus: 'AVAILABLE',
  },
  {
    id: 2,
    fullName: 'Meera Krishnan',
    specialization: 'HIIT & Boxing Conditioning',
    experienceYears: 7,
    scheduleSummary: 'Mon–Sat • 4 PM – 9 PM',
    availabilityStatus: 'AVAILABLE',
  },
  {
    id: 3,
    fullName: 'Kabir Malhotra',
    specialization: 'Body Recomposition & Mobility',
    experienceYears: 8,
    scheduleSummary: 'Tue–Sun • 7 AM – 4 PM',
    availabilityStatus: 'AVAILABLE',
  },
];

const TESTIMONIALS = [
  {
    name: 'Rohan Deshmukh',
    badge: 'Lost 14 kg in 16 weeks',
    quote:
      'Having my workout schedule, attendance streak, and trainer check-ins inside the FITZONE member dashboard kept me accountable every single week.',
  },
  {
    name: 'Ananya Iyer',
    badge: '+35 kg Deadlift PR',
    quote:
      'Cleanest equipment in the city and zero overcrowding. The trainers genuinely track your progress rather than handing out generic templates.',
  },
  {
    name: 'Siddharth Nair',
    badge: 'Active 12-Month Member',
    quote:
      'Renewal reminders arrive before expiry, online receipts download in seconds, and the recovery sauna after leg day is unbeatable.',
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [trainers, setTrainers] = useState(FALLBACK_TRAINERS);
  const [contact, setContact] = useState({
    clubName: 'Main Performance Club',
    clubAddress: '42 Velocity Square, 100ft Road, Indiranagar, Bengaluru 560038',
    clubHours: 'Mon–Sun: 5:00 AM – 11:00 PM • 24/7 Keycard Access for 6M & 12M Members',
    clubPhone: '+91 88397 15938',
    clubEmail: 'sisodiyalucky828@gmail.com',
  });
  const [inquiry, setInquiry] = useState({ name: '', email: '', phone: '', message: '' });
  const [sendingInquiry, setSendingInquiry] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);

  useEffect(() => {
    api.public
      .homeOverview()
      .then((res) => {
        if (res?.plans?.length) setPlans(res.plans);
        if (res?.trainers?.length) setTrainers(res.trainers);
        if (res?.contact) setContact((prev) => ({ ...prev, ...res.contact }));
      })
      .catch(() => {
        // Fallback static showcase data remains active when backend isn't started yet
      });
  }, []);

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setSendingInquiry(true);
    try {
      await api.public.submitInquiry(inquiry);
      setInquirySent(true);
      setInquiry({ name: '', email: '', phone: '', message: '' });
      showToast('Our team received your inquiry and will contact you shortly!', 'success', 'Inquiry Sent');
    } catch (err) {
      showToast(err.message || 'Could not reach server. Please try again.', 'error');
    } finally {
      setSendingInquiry(false);
    }
  };

  const portalPath = user ? (user.role === 'ADMIN' ? '/admin' : '/member') : '/login';

  return (
    <div className="min-h-screen bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/85 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-3.5">
          <a href="#hero">
            <BrandLogo subtitle="Gym Management System" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-300">
            <a href="#about" className="hover:text-orange-500 transition-colors">About</a>
            <a href="#facilities" className="hover:text-orange-500 transition-colors">Facilities</a>
            <a href="#programs" className="hover:text-orange-500 transition-colors">Programs</a>
            <a href="#trainers" className="hover:text-orange-500 transition-colors">Trainers</a>
            <a href="#pricing" className="hover:text-orange-500 transition-colors">Pricing</a>
            <a href="#contact" className="hover:text-orange-500 transition-colors">Contact</a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              to={portalPath}
              className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-700 hover:border-orange-500/60 hover:text-orange-500 dark:border-zinc-800 dark:text-zinc-200 transition-colors"
            >
              {user ? (user.role === 'ADMIN' ? 'Admin Dashboard' : 'Member Portal') : 'Sign In'}
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-orange-600 transition-colors"
            >
              Join Now <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenu((p) => !p)}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-2"
              aria-label="Toggle menu"
            >
              {mobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-6 py-4 space-y-3">
            {['About', 'Facilities', 'Programs', 'Trainers', 'Pricing', 'Contact'].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                onClick={() => setMobileMenu(false)}
                className="block text-sm font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {item}
              </a>
            ))}
            <div className="pt-2 flex gap-2">
              <Link
                to={portalPath}
                className="flex-1 text-center rounded-xl border border-zinc-200 dark:border-zinc-800 py-2.5 text-sm font-semibold"
              >
                {user ? 'Open Dashboard' : 'Sign In'}
              </Link>
              <Link
                to="/register"
                className="flex-1 text-center rounded-xl bg-orange-500 py-2.5 text-sm font-bold text-white"
              >
                Join Now
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="hero"
        className="relative overflow-hidden bg-zinc-950 text-white border-b border-zinc-800"
      >
        <img
          src="/images/hero-gym.jpg"
          alt="FITZONE commercial strength and turf training facility"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(9,9,11,0.96) 0%, rgba(9,9,11,0.82) 52%, rgba(9,9,11,0.58) 100%)',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/35 bg-orange-500/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-widest text-orange-400">
              <Flame className="h-3.5 w-3.5" /> Engineered Performance &amp; Smart Gym Operations
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06]">
              Precision Training.
              <span className="text-orange-500"> Commercial Power.</span>
              <br />
              Built for Results.
            </h1>
            <p className="text-base sm:text-lg text-zinc-300 max-w-2xl leading-relaxed">
              FITZONE combines Olympic-grade strength floors, certified transformation coaches, and
              a real-time digital member platform so every workout, check-in, and milestone stays on track.
            </p>

            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-orange-500/25 hover:bg-orange-600 transition-all"
              >
                Join Now — Start Training <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#pricing"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-white hover:border-orange-500/60 transition-all"
              >
                View Membership Plans
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-zinc-800/80 max-w-xl">
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-white">20,000</p>
                <p className="text-xs text-zinc-400 mt-0.5">Sq Ft Performance Floor</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-orange-500">24/7</p>
                <p className="text-xs text-zinc-400 mt-0.5">Smart Member Check-In</p>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-white">4.9★</p>
                <p className="text-xs text-zinc-400 mt-0.5">1,500+ Active Athletes</p>
              </div>
            </div>
          </div>

          {/* Right Side Commercial Showcase Visual */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/90 p-6 shadow-2xl space-y-5">
              <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
                <svg viewBox="0 0 420 220" className="w-full h-auto" aria-hidden="true">
                  <defs>
                    <linearGradient id="fzOrange" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#f97316" />
                      <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                  </defs>
                  {/* Architectural gym squat rack & Olympic barbell silhouette */}
                  <rect x="40" y="20" width="12" height="175" rx="3" fill="#27272a" />
                  <rect x="368" y="20" width="12" height="175" rx="3" fill="#27272a" />
                  <rect x="40" y="34" width="340" height="8" rx="4" fill="#3f3f46" />
                  <rect x="18" y="188" width="384" height="10" rx="5" fill="#18181b" />
                  {/* Loaded Barbell */}
                  <rect x="65" y="102" width="290" height="10" rx="5" fill="#e4e4e7" />
                  <rect x="52" y="64" width="18" height="86" rx="5" fill="url(#fzOrange)" />
                  <rect x="30" y="76" width="16" height="62" rx="4" fill="#fb923c" />
                  <rect x="350" y="64" width="18" height="86" rx="5" fill="url(#fzOrange)" />
                  <rect x="374" y="76" width="16" height="62" rx="4" fill="#fb923c" />
                  {/* Telemetry Pulse Line */}
                  <path
                    d="M 20 175 L 115 175 L 138 145 L 160 185 L 185 125 L 210 175 L 400 175"
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.7"
                  />
                </svg>
                <div className="mt-3 flex items-center justify-between text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" /> LIVE FLOOR TELEMETRY
                  </span>
                  <span>OLYMPIC IRON + TURF</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
                  <p className="text-xs text-zinc-400">Member Dashboard</p>
                  <p className="text-sm font-bold text-white mt-0.5">Workouts &amp; Expiry Alerts</p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
                  <p className="text-xs text-zinc-400">Verified Billing</p>
                  <p className="text-sm font-bold text-white mt-0.5">Instant Digital Receipts</p>
                </div>
              </div>

              <Link
                to="/login"
                className="flex items-center justify-between rounded-xl border border-orange-500/30 bg-orange-500/10 px-4 py-3 text-sm font-semibold text-orange-400 hover:bg-orange-500/20 transition-colors"
              >
                <span>Already a Member or Admin? Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* About Our Gym */}
      <section id="about" className="py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
              About FITZONE
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              A Commercial Training Club Built on Discipline, Science &amp; Transparency
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
              We engineered FITZONE to eliminate guesswork—both on the lifting platform and behind the
              front desk. Members get world-class biomechanics equipment, structured coach programming,
              and crystal-clear membership tracking.
            </p>
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              {[
                'Calibrated strength & Olympic lifting bays',
                'Verified digital attendance & progress logs',
                'Automatic 7-day & 3-day renewal reminders',
                'Certified strength & nutrition specialists',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2 className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Certified Coaches', value: '18+', icon: Award },
              { label: 'Weekly Group Sessions', value: '45+', icon: Clock },
              { label: 'Active Transformations', value: '1,500+', icon: Users },
              { label: 'Equipment Stations', value: '110+', icon: Dumbbell },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <Icon className="h-6 w-6 text-orange-500 mb-3" />
                  <p className="text-3xl font-extrabold">{stat.value}</p>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-1">
                    {stat.label}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Gym Facilities */}
      <section
        id="facilities"
        className="py-20 bg-zinc-50 dark:bg-zinc-900/40 border-y border-zinc-200 dark:border-zinc-800/80"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
              World-Class Facilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2">
              Six Dedicated Performance Zones
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FACILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950 hover:border-orange-500/50 transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-11 w-11 rounded-xl bg-orange-500/10 text-orange-500 grid place-items-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Training Programs */}
      <section id="programs" className="py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
              Training Programs
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2">
              Structured Tracks for Every Goal
            </h2>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-orange-500 hover:text-orange-600"
          >
            Unlock Your Program <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {PROGRAMS.map((prog) => (
            <div
              key={prog.name}
              className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/60 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-orange-500 mb-3">
                  <span>{prog.duration}</span>
                  <span className="rounded-full bg-orange-500/10 px-2.5 py-0.5">
                    {prog.intensity}
                  </span>
                </div>
                <h3 className="text-lg font-bold mb-2">{prog.name}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {prog.desc}
                </p>
              </div>
              <Link
                to="/register"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-900 dark:text-white hover:text-orange-500"
              >
                Join Program <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Personal Trainers */}
      <section
        id="trainers"
        className="py-20 bg-zinc-50 dark:bg-zinc-900/40 border-y border-zinc-200 dark:border-zinc-800/80"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
              Personal Trainers
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2">
              Meet Our Certified Performance Coaches
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {trainers.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white font-extrabold text-xl grid place-items-center shrink-0">
                    {(t.fullName || 'FZ')
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold">{t.fullName}</h3>
                    <p className="text-xs font-semibold text-orange-500">{t.specialization}</p>
                  </div>
                </div>
                <div className="space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
                  <p>
                    <strong className="text-zinc-800 dark:text-zinc-200">Experience:</strong>{' '}
                    {t.experienceYears || 5}+ years
                  </p>
                  <p>
                    <strong className="text-zinc-800 dark:text-zinc-200">Schedule:</strong>{' '}
                    {t.scheduleSummary || 'Mon–Sat'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Membership Plans & Pricing */}
      <section id="pricing" className="py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            Membership Plans &amp; Pricing
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2">
            Transparent Memberships Built to Fit Your Schedule
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2">
            Choose from 1, 3, 6, 12 Month or Custom Membership options with instant activation.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isPopular = plan.popular || plan.durationMonths === 6;
            const features = plan.features || [
              'Full floor & strength equipment access',
              'Digital check-in & attendance logs',
              'Automatic expiry & renewal alerts',
            ];
            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-7 flex flex-col justify-between transition-all ${
                  isPopular
                    ? 'border-orange-500 bg-zinc-950 text-white shadow-2xl shadow-orange-500/15'
                    : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xl font-bold">{plan.name}</h3>
                    {isPopular && (
                      <span className="rounded-full bg-orange-500 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                        Most Popular
                      </span>
                    )}
                  </div>
                  <p className={`text-sm mb-5 ${isPopular ? 'text-zinc-400' : 'text-zinc-500 dark:text-zinc-400'}`}>
                    {plan.description}
                  </p>
                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="text-4xl font-extrabold">
                      ₹{Number(plan.price).toLocaleString('en-IN')}
                    </span>
                    <span className={`text-xs ${isPopular ? 'text-zinc-400' : 'text-zinc-500'}`}>
                      {plan.durationMonths > 0 ? `/ ${plan.durationMonths} mo` : '/ custom'}
                    </span>
                  </div>
                  <ul className="space-y-2.5 text-sm mb-7">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-orange-500 shrink-0 mt-0.5" />
                        <span className={isPopular ? 'text-zinc-200' : 'text-zinc-700 dark:text-zinc-300'}>
                          {f}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={`/register?plan=${encodeURIComponent(plan.name)}`}
                  className={`w-full text-center rounded-xl py-3 text-sm font-bold transition-colors ${
                    isPopular
                      ? 'bg-orange-500 text-white hover:bg-orange-600'
                      : 'bg-zinc-900 text-white hover:bg-orange-500 dark:bg-white dark:text-zinc-950 dark:hover:bg-orange-500 dark:hover:text-white'
                  }`}
                >
                  Join Now
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="py-20 bg-zinc-50 dark:bg-zinc-900/40 border-y border-zinc-200 dark:border-zinc-800/80">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
              Customer Testimonials
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mt-2">
              Trusted by Serious Everyday Athletes
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <div
                key={item.name}
                className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950 space-y-4"
              >
                <div className="flex items-center gap-1 text-orange-500">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className="h-4 w-4 fill-orange-500" />
                  ))}
                </div>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed flex gap-2">
                  <Quote className="h-4 w-4 text-orange-500 shrink-0 mt-1" />
                  <span>{item.quote}</span>
                </p>
                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <p className="font-bold text-sm">{item.name}</p>
                  <p className="text-xs font-semibold text-orange-500">{item.badge}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Information & Inquiry */}
      <section id="contact" className="py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
                Contact Information
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight mt-2">
                Visit FITZONE Performance Club
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-2">
                Book a facility walk-through, corporate group rate, or speak with our head coaching desk.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{contact.clubName}</p>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    {contact.clubAddress}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Club Hours</p>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    {contact.clubHours}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Front Desk</p>
                  <p className="text-zinc-500 dark:text-zinc-400">{contact.clubPhone}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Support &amp; Billing</p>
                  <p className="text-zinc-500 dark:text-zinc-400">{contact.clubEmail}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-900/60">
              {inquirySent ? (
                <div className="text-center py-10 space-y-3">
                  <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
                  <h3 className="text-xl font-bold">Inquiry Submitted</h3>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Thanks for contacting FITZONE. Our front desk team will reach out shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquirySent(false)}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInquirySubmit} className="space-y-4">
                  <h3 className="text-xl font-bold mb-2">Request a Tour or Callback</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={inquiry.name}
                        onChange={(e) => setInquiry((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Your name"
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={inquiry.phone}
                        onChange={(e) => setInquiry((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="+91 98765 00000"
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={inquiry.email}
                      onChange={(e) => setInquiry((p) => ({ ...p, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1">
                      Message
                    </label>
                    <textarea
                      rows="3"
                      value={inquiry.message}
                      onChange={(e) => setInquiry((p) => ({ ...p, message: e.target.value }))}
                      placeholder="Tell us your fitness goals or preferred membership..."
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950 focus:border-orange-500 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sendingInquiry}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    {sendingInquiry ? 'Sending...' : 'Submit Inquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo size="sm" subtitle="Commercial Gym Platform" />
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            © {new Date().getFullYear()} FITZONE Gym Management System. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
