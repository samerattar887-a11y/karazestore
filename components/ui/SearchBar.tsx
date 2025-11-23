import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const SearchBar: React.FC<SearchBarProps> = ({ value, onChange, placeholder = 'ابحث عن عطر...' }) => {
  return (
    <div className="relative w-full max-w-lg mx-auto">
      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
        <Search className="h-5 w-5 text-gray-500" />
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-gray-900/50 border border-gray-700 text-white rounded-full py-3 pr-10 pl-10 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all duration-300"
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 hover:text-white transition-colors"
          aria-label="Clear search"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );
};

export default SearchBar;
