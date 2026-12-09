
cd import { useState } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ProgramsAndSchedule from './components/ProgramsAndSchedule';
import Pricing from './components/Pricing';
import TrainersAndStories from './components/TrainersAndStories';
import ContactSection from './components/ContactSection';
import TrialModal from './components/TrialModal';
import Footer from './components/Footer';

export default function App() {
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [trialInterest, setTrialInterest] = useState('7-Day Free Trial');

  const handleOpenTrial = (interestLabel = '7-Day Free Trial') => {
    setTrialInterest(interestLabel);
    setTrialModalOpen(true);
  };

  return (
    <div className="app-shell">
      <Navbar onOpenTrial={handleOpenTrial} />
      <main>
        <Hero onOpenTrial={handleOpenTrial} />
        <ProgramsAndSchedule />
        <Pricing onOpenTrial={handleOpenTrial} />
        <TrainersAndStories onOpenTrial={handleOpenTrial} />
        <ContactSection />
      </main>
      <Footer />
      <TrialModal
        isOpen={trialModalOpen}
        initialInterest={trialInterest}
        onClose={() => setTrialModalOpen(false)}
      />
    </div>
  );
}
