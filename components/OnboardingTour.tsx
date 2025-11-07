import React, { useState, useLayoutEffect } from 'react';
import { TargetIcon, XIcon } from './icons';

interface TourStep {
  title: string;
  content: string;
  targetSelector?: string;
}

interface OnboardingTourProps {
  isOpen: boolean;
  onClose: () => void;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: "Welcome to Trader's Dash!",
    content: "This brief tour will guide you through the key features to help you get started on your journey to disciplined trading."
  },
  {
    targetSelector: '[aria-label="Dashboard"]',
    title: 'The Dashboard',
    content: "Your mission control. Track your account equity, win rate, and other key performance indicators at a glance."
  },
  {
    targetSelector: '[aria-label="Trade Journal"]',
    title: 'The Trade Journal',
    content: 'The heart of your development. Log every trade with detailed notes, charts, and psychological feedback.'
  },
  {
    targetSelector: '[aria-label="Trader\'s Toolkit"]',
    title: 'The Trader\'s Toolkit',
    content: 'A suite of professional calculators for position sizing, risk-to-reward, and more. Plan your trades with precision.'
  },
  {
    targetSelector: '[aria-label="Self-Analysis"]',
    title: 'The Self-Analysis Engine',
    content: "Discover your edge. This section analyzes your trading data to reveal patterns in your performance and adherence to your plan."
  },
  {
    title: "You're Ready to Go!",
    content: "You're all set. Start by configuring your Trading Plan in Settings, then start logging trades. Happy trading!"
  },
];

export const OnboardingTour: React.FC<OnboardingTourProps> = ({ isOpen, onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [highlightStyle, setHighlightStyle] = useState<React.CSSProperties>({});
  const [modalStyle, setModalStyle] = useState<React.CSSProperties>({});

  useLayoutEffect(() => {
    if (!isOpen) return;

    const step = TOUR_STEPS[currentStep];
    const { targetSelector } = step;

    const element = targetSelector ? document.querySelector(targetSelector) as HTMLElement : null;

    if (element) {
        element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
        const rect = element.getBoundingClientRect();
        
        setHighlightStyle({
          width: rect.width + 16,
          height: rect.height + 16,
          top: rect.top - 8,
          left: rect.left - 8,
        });
        
        const modalLeft = window.innerWidth < 768 ? 16 : rect.left + rect.width + 24;
        const modalTop = rect.top;

        setModalStyle({
          top: modalTop,
          left: modalLeft,
        });
    } else {
      // Center modal for steps without a target
      setHighlightStyle({
        width: 0,
        height: 0,
        top: '50%',
        left: '50%',
      });
      setModalStyle({
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      });
    }
  }, [currentStep, isOpen]);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (!isOpen) return null;

  const step = TOUR_STEPS[currentStep];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === TOUR_STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300" onClick={onClose}></div>
      <div
        className="absolute rounded-lg border-2 border-blue-500 border-dashed shadow-2xl transition-all duration-300 ease-in-out"
        style={highlightStyle}
      ></div>
      <div
        className="absolute bg-gray-800 border border-gray-700 rounded-lg shadow-2xl w-80 p-5 z-10 transition-all duration-300 ease-in-out"
        style={modalStyle}
      >
        <div className="flex items-start space-x-3 mb-3">
          <div className="bg-blue-600/20 text-blue-400 p-2 rounded-full flex-shrink-0">
            <TargetIcon className="w-6 h-6"/>
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">{step.title}</h3>
          </div>
        </div>
        
        <p className="text-sm text-gray-300 mb-5">{step.content}</p>

        <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
                {currentStep + 1} / {TOUR_STEPS.length}
            </div>
            <div className="flex items-center space-x-2">
                {!isFirstStep && (
                    <button
                        onClick={handlePrev}
                        className="px-4 py-1.5 text-sm font-semibold text-gray-300 bg-gray-700 hover:bg-gray-600 rounded-md transition-colors"
                    >
                        Prev
                    </button>
                )}
                 <button
                    onClick={handleNext}
                    className="px-4 py-1.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
                >
                    {isLastStep ? 'Finish' : 'Next'}
                </button>
            </div>
        </div>
        <button onClick={onClose} className="absolute top-3 right-3 text-gray-500 hover:text-white transition-colors">
            <XIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
