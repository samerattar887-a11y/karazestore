
import React, { useState, useEffect } from 'react';
import { LandingPageConfig } from '../../types';

interface LandingPageProps {
  isExiting: boolean;
  config: LandingPageConfig;
  fallbackLogo: string;
}

const LandingPage: React.FC<LandingPageProps> = ({ isExiting, config, fallbackLogo }) => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Allow fade-in animation to complete before showing content
    const timer = setTimeout(() => setIsReady(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const logoToDisplay = config.logoImage || fallbackLogo || '';

  return (
    <div className={`landing-page ${isExiting ? 'animate-landing-fade-out' : 'animate-landing-fade-in'}`}>
      <div className="relative z-10 flex flex-col items-center justify-center text-center p-4">
        {logoToDisplay && <img 
          src={logoToDisplay} 
          alt="KARAZE Logo" 
          className={`w-40 h-40 md:w-56 md:h-56 object-contain mb-6 transition-all duration-700 ease-in-out ${isReady ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}
          style={{ transitionDelay: '0.2s' }}
        />}
        <h1
            className={`text-4xl md:text-5xl font-bold font-playfair gold-gradient-text mb-8 text-glow transition-all duration-700 ease-in-out ${isReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'}`}
            style={{ textShadow: '0 0 30px rgba(252, 211, 77, 0.4)', transitionDelay: '0.5s' }}
        >
            {config.title}
        </h1>
      </div>
    </div>
  );
};

export default LandingPage;