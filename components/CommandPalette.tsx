
import React, { useState, useEffect, useRef } from 'react';
import { SearchIcon } from './icons';

interface Command {
  name: string;
  keywords?: string;
  action: () => void;
  icon: React.ReactNode;
}

interface CommandPaletteProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  commands: Command[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, setIsOpen, commands }) => {
  const [search, setSearch] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredCommands = search
    ? commands.filter(cmd =>
        cmd.name.toLowerCase().includes(search.toLowerCase()) ||
        cmd.keywords?.toLowerCase().includes(search.toLowerCase())
      )
    : commands;

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setSearch('');
      setActiveIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [search]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex(prev => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const activeCommand = filteredCommands[activeIndex];
        if (activeCommand) {
          activeCommand.action();
          setIsOpen(false);
        }
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, activeIndex, setIsOpen]);
  
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex justify-center pt-20" onClick={() => setIsOpen(false)}>
      <div className="w-full max-w-lg bg-gray-800 border border-gray-700 rounded-lg shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="relative">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Type a command or search..."
            className="w-full bg-transparent border-b border-gray-700 p-4 pl-12 text-lg focus:outline-none"
          />
        </div>
        <ul className="p-2 max-h-96 overflow-y-auto">
          {filteredCommands.length > 0 ? (
            filteredCommands.map((cmd, index) => (
              <li
                key={cmd.name}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  cmd.action();
                  setIsOpen(false);
                }}
                className={`flex items-center p-3 rounded-md cursor-pointer ${
                  index === activeIndex ? 'bg-blue-600/30 text-blue-300' : 'text-gray-300 hover:bg-gray-700/50'
                }`}
              >
                <span className="mr-3">{cmd.icon}</span>
                {cmd.name}
              </li>
            ))
          ) : (
            <li className="p-4 text-center text-gray-500">No results found.</li>
          )}
        </ul>
      </div>
    </div>
  );
};
