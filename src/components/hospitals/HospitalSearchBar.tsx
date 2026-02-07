import React from 'react';
import { Search } from 'lucide-react';
import { Input } from "@/components/ui/input";

interface HospitalSearchBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  resultCount: number;
}

const HospitalSearchBar: React.FC<HospitalSearchBarProps> = ({
  searchTerm,
  onSearchChange,
  resultCount,
}) => {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex-1 max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search hospitals by name, address..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 border-gray-200 focus:border-[#E02020] focus:ring-[#E02020]/20"
        />
      </div>
      <span className="text-sm text-gray-500 whitespace-nowrap">
        {resultCount} hospital{resultCount !== 1 ? 's' : ''} found
      </span>
    </div>
  );
};

export default HospitalSearchBar;
