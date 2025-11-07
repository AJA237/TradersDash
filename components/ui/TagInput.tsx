
import React, { useState } from 'react';
import { XIcon } from '../icons';

interface TagInputProps {
  tags: string[];
  setTags: (tags: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
}

export const TagInput: React.FC<TagInputProps> = ({ tags, setTags, suggestions = [], placeholder }) => {
  const [inputValue, setInputValue] = useState('');
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const newTag = inputValue.trim();
      if (newTag && !tags.includes(newTag)) {
        setTags([...tags, newTag]);
      }
      setInputValue('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };
  
  const addSuggestion = (suggestion: string) => {
      if(!tags.includes(suggestion)) {
          setTags([...tags, suggestion]);
      }
  }

  return (
    <div>
        <div className="flex flex-wrap gap-2 p-2 bg-gray-900/50 border border-gray-600 rounded-md focus-within:ring-2 focus-within:ring-blue-500">
        {tags.map(tag => (
            <span key={tag} className="flex items-center bg-blue-600/50 text-blue-300 text-sm font-medium px-2 py-1 rounded">
            {tag}
            <button onClick={() => removeTag(tag)} className="ml-2 text-blue-200 hover:text-white">
                <XIcon className="w-3 h-3" />
            </button>
            </span>
        ))}
        <input
            type="text"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder || "Add a tag..."}
            className="bg-transparent focus:outline-none flex-1 min-w-[120px]"
        />
        </div>
        {suggestions.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
                {suggestions.filter(s => !tags.includes(s)).map(suggestion => (
                    <button key={suggestion} onClick={() => addSuggestion(suggestion)} className="text-xs bg-gray-600/50 text-gray-300 px-2 py-1 rounded-full hover:bg-gray-600">
                        + {suggestion}
                    </button>
                ))}
            </div>
        )}
    </div>
  );
};
