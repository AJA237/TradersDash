import React, { useState, useEffect, useRef } from 'react';
import type { Trade } from '../types';
import { getAIAssistantInsight } from '../services/geminiService';
import { UploadCloudIcon, Trash2Icon, XIcon } from './icons';
import { useAppSelector } from '../store/hooks';
import { TagInput } from './ui/TagInput';

interface TradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  trade: Trade | Partial<Trade> | null;
  onSave: (trade: Trade) => void;
  onDelete: (tradeId: string) => void;
}

const ImageUpload: React.FC<{
  label: string;
  imageUrl?: string;
  onImageSelect: (base64: string) => void;
  onImageRemove: () => void;
}> = ({ label, imageUrl, onImageSelect, onImageRemove }) => {
    const inputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                onImageSelect(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    return (
        <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-600 rounded-lg relative h-40">
             <input
                type="file"
                ref={inputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/png, image/jpeg, image/gif"
            />
            {imageUrl ? (
                <>
                    <img src={imageUrl} alt={label} className="absolute inset-0 w-full h-full object-cover rounded-lg" />
                    <button 
                        onClick={(e) => {
                            e.preventDefault();
                            onImageRemove();
                        }}
                        className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1 hover:bg-black/80 transition-colors"
                        aria-label="Remove image"
                    >
                       <XIcon className="w-4 h-4" />
                    </button>
                </>
            ) : (
                <div 
                    className="flex flex-col items-center justify-center cursor-pointer text-center"
                    onClick={() => inputRef.current?.click()}
                >
                    <UploadCloudIcon className="w-8 h-8 text-gray-500 mb-2"/>
                    <p className="text-sm text-gray-400">{label}</p>
                    <span className="text-xs text-blue-400 hover:underline mt-1">Upload File</span>
                </div>
            )}
        </div>
    );
};


const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
    <button onClick={onClick} className={`px-4 py-2 text-sm font-semibold rounded-t-lg transition-colors ${active ? 'bg-gray-700 text-white' : 'text-gray-400 hover:bg-gray-600'}`}>
        {children}
    </button>
)

const LabeledInput: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className }) => (
  <div className={`flex flex-col ${className}`}>
    <label className="mb-1.5 text-sm font-medium text-gray-400">{label}</label>
    {children}
  </div>
);

const baseInputClasses = "bg-gray-900/50 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full";
const baseButtonClasses = "px-4 py-2 rounded-md text-sm font-semibold transition-colors";

export const TradeModal: React.FC<TradeModalProps> = ({ isOpen, onClose, trade, onSave, onDelete }) => {
  const { currentUser } = useAppSelector((state) => state.auth);
  const { userSettings, tradingAccounts, activeTradingAccountId } = useAppSelector((state) => state.data);
  const activeTradingAccount = tradingAccounts.find(a => a.id === activeTradingAccountId);
  
  const [activeTab, setActiveTab] = useState<'details' | 'review'>('details');
  const [formData, setFormData] = useState<Partial<Trade>>({});
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiInsight, setAiInsight] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const defaultJournalQuestions = userSettings?.journalSettings?.customQuestions || [];

  const getEmptyTrade = (): Omit<Trade, 'id' | 'userId' | 'tradingAccountId'> => ({
      pair: 'EUR/USD',
      direction: 'Buy',
      result: 'Win',
      rr: '1:2',
      pnl: 0,
      mindsetTags: [],
      strategyChecklist: [],
      feedback: defaultJournalQuestions.map(q => ({ question: q, answer: '' })),
      rating: 5,
      beforeChartUrl: '',
      afterChartUrl: '',
      date: new Date().toISOString()
  });

  useEffect(() => {
    if (isOpen) {
        const emptyTrade = getEmptyTrade();
        if (trade && 'id' in trade && trade.id) { // Editing
          const feedback = [...emptyTrade.feedback];
          trade.feedback?.forEach(fb => {
              const index = feedback.findIndex(q => q.question === fb.question);
              if (index !== -1) feedback[index].answer = fb.answer;
          });
          setFormData({...trade, feedback});
        } else { // New
          setFormData({
            ...emptyTrade,
            ...trade // Overwrite defaults with any pending data
          });
        }
        setAiInsight('');
    }
  }, [trade, isOpen, userSettings]);

  const handleChange = <K extends keyof Trade>(key: K, value: Trade[K]) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleFeedbackChange = (question: string, answer: string) => {
    setFormData(prev => {
        const newFeedback = [...(prev.feedback || [])];
        const questionIndex = newFeedback.findIndex(f => f.question === question);
        if (questionIndex > -1) {
            newFeedback[questionIndex] = { ...newFeedback[questionIndex], answer };
        } else {
            newFeedback.push({ question, answer });
        }
        return { ...prev, feedback: newFeedback };
    });
  };

  const handleAskAI = async () => {
    setIsAiLoading(true);
    setAiInsight('');
    const fullTradeForAI = { ...getEmptyTrade(), ...formData, id: formData.id || 'temp', userId: currentUser!.id, tradingAccountId: activeTradingAccount!.id } as Trade
    const insight = await getAIAssistantInsight(fullTradeForAI);
    setAiInsight(insight);
    setIsAiLoading(false);
  };
  
  const handleSaveClick = () => {
      if (!currentUser || !activeTradingAccount) return;
      const tradeToSave: Trade = {
        ...getEmptyTrade(),
        ...formData,
        id: formData.id || `trade-${Date.now()}`,
        userId: currentUser.id,
        tradingAccountId: activeTradingAccount.id,
      };
      onSave(tradeToSave);
  };
  
  const handleDeleteClick = () => {
    if(formData.id) {
        onDelete(formData.id);
        setShowDeleteConfirm(false);
    }
  };

  if (!isOpen || !userSettings) return null;
  
  const isEditing = !!(trade && 'id' in trade && trade.id);

  return (
    <div className="fixed inset-0 bg-black/70 z-40 flex items-center justify-center backdrop-blur-sm" onClick={onClose}>
      <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <header className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold">{isEditing ? 'Review Trade' : 'Log New Trade'}</h2>
          <div>
            {isEditing && (
              <button onClick={() => setShowDeleteConfirm(true)} className="mr-2 text-gray-400 hover:text-red-400 transition-colors">
                <Trash2Icon className="w-5 h-5"/>
              </button>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                <XIcon className="w-6 h-6"/>
            </button>
          </div>
        </header>

        <div className="px-6 pt-2 border-b border-gray-700">
            <TabButton active={activeTab === 'details'} onClick={() => setActiveTab('details')}>Trade Details</TabButton>
            <TabButton active={activeTab === 'review'} onClick={() => setActiveTab('review')}>Market Bio-Feedback</TabButton>
        </div>

        <main className="flex-1 p-6 overflow-y-auto space-y-6">
          {activeTab === 'details' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <LabeledInput label="Date">
                    <input type="date" value={(formData.date || '').split('T')[0]} onChange={e => handleChange('date', new Date(e.target.value).toISOString())} className={baseInputClasses} />
                </LabeledInput>
                <LabeledInput label="Pair (e.g., EUR/USD)">
                    <input type="text" value={formData.pair || ''} onChange={e => handleChange('pair', e.target.value)} className={baseInputClasses}/>
                </LabeledInput>
                
                <LabeledInput label="Direction">
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => handleChange('direction', 'Buy')} className={`${baseButtonClasses} ${formData.direction === 'Buy' ? 'bg-green-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Buy</button>
                    <button onClick={() => handleChange('direction', 'Sell')} className={`${baseButtonClasses} ${formData.direction === 'Sell' ? 'bg-red-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}>Sell</button>
                  </div>
                </LabeledInput>
                <LabeledInput label="Result">
                  <div className="grid grid-cols-3 gap-2">
                    <button onClick={() => handleChange('result', 'Win')} className={`${baseButtonClasses} ${formData.result === 'Win' ? 'bg-green-600' : 'bg-gray-700'}`}>Win</button>
                    <button onClick={() => handleChange('result', 'Loss')} className={`${baseButtonClasses} ${formData.result === 'Loss' ? 'bg-red-600' : 'bg-gray-700'}`}>Loss</button>
                    <button onClick={() => handleChange('result', 'Break-Even')} className={`${baseButtonClasses} ${formData.result === 'Break-Even' ? 'bg-yellow-600' : 'bg-gray-700'}`}>B/E</button>
                  </div>
                </LabeledInput>
                
                <LabeledInput label="P&L ($)">
                    <input type="number" value={formData.pnl || 0} onChange={e => handleChange('pnl', parseFloat(e.target.value) || 0)} className={baseInputClasses}/>
                </LabeledInput>
                <LabeledInput label="R:R (e.g., 1:3.5)">
                    <input type="text" value={formData.rr || ''} onChange={e => handleChange('rr', e.target.value)} className={baseInputClasses}/>
                </LabeledInput>

                <LabeledInput label="Strategy Checklist" className="md:col-span-2">
                    <TagInput 
                        tags={formData.strategyChecklist || []}
                        setTags={(tags) => handleChange('strategyChecklist', tags)}
                        // Fix: Use optional chaining to safely access confirmationTags.
                        suggestions={userSettings.journalSettings?.confirmationTags || []}
                        placeholder="Add confirmation tags..."
                    />
                </LabeledInput>
                
                 <LabeledInput label="Mindset Tags" className="md:col-span-2">
                    <TagInput 
                        tags={formData.mindsetTags || []}
                        setTags={(tags) => handleChange('mindsetTags', tags)}
                        // Fix: Use optional chaining to safely access mindsetTags.
                        suggestions={userSettings.journalSettings?.mindsetTags || []}
                        placeholder="Add mindset tags..."
                    />
                </LabeledInput>
                
                <div className="md:col-span-2 grid grid-cols-2 gap-6">
                    <ImageUpload 
                        label='"Before" Chart Screenshot'
                        imageUrl={formData.beforeChartUrl}
                        onImageSelect={(url) => handleChange('beforeChartUrl', url)}
                        onImageRemove={() => handleChange('beforeChartUrl', '')}
                    />
                     <ImageUpload 
                        label='"After" Chart Screenshot'
                        imageUrl={formData.afterChartUrl}
                        onImageSelect={(url) => handleChange('afterChartUrl', url)}
                        onImageRemove={() => handleChange('afterChartUrl', '')}
                    />
                </div>
            </div>
          )}
          
          {activeTab === 'review' && (
             <div className="space-y-4">
                {(formData.feedback || []).map(({ question, answer }) => (
                     <LabeledInput key={question} label={question}>
                        <textarea value={answer} onChange={e => handleFeedbackChange(question, e.target.value)} rows={3} className={baseInputClasses}/>
                    </LabeledInput>
                ))}
               
                <LabeledInput label="Trade Rating (1-10)">
                    <div className="flex items-center space-x-2">
                        <input type="range" min="1" max="10" value={formData.rating || 5} onChange={e => handleChange('rating', parseInt(e.target.value, 10) || 5)} className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"/>
                        <span className="font-bold text-lg w-8 text-center">{formData.rating || 5}</span>
                    </div>
                </LabeledInput>

                <div className="border-t border-gray-700 pt-4 mt-4">
                    <h3 className="text-lg font-semibold mb-2">AI Coach</h3>
                    <div className="bg-gray-900/50 p-4 rounded-lg min-h-[100px] text-sm text-gray-300">
                        {isAiLoading && <p>Thinking...</p>}
                        {aiInsight ? <p style={{ whiteSpace: 'pre-wrap' }}>{aiInsight}</p> : !isAiLoading && <p className="text-gray-500">Click "Ask AI Coach" after filling out your bio-feedback for a second opinion.</p>}
                    </div>
                    <button onClick={handleAskAI} disabled={isAiLoading} className="mt-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition-colors duration-200 disabled:bg-gray-600 disabled:cursor-not-allowed">
                        {isAiLoading ? 'Getting Insight...' : 'Ask AI Coach'}
                    </button>
                </div>
             </div>
          )}
        </main>
        
        <footer className="p-4 bg-gray-800/50 border-t border-gray-700 flex justify-end space-x-2">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold text-gray-300 bg-gray-700 hover:bg-gray-600 rounded-lg">Cancel</button>
          <button onClick={handleSaveClick} className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg">{isEditing ? 'Save Changes' : 'Log Trade'}</button>
        </footer>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center backdrop-blur-sm">
            <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-2xl p-6 max-w-sm">
                <h3 className="text-lg font-bold">Delete Trade</h3>
                <p className="text-gray-400 mt-2">Are you sure you want to permanently delete this trade journal entry?</p>
                <div className="flex justify-end space-x-2 mt-6">
                    <button onClick={() => setShowDeleteConfirm(false)} className="px-4 py-2 text-sm font-semibold text-gray-300 bg-gray-700 hover:bg-gray-600 rounded-lg">Cancel</button>
                    <button onClick={handleDeleteClick} className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg">Delete</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};
