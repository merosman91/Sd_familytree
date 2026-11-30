import { Search, X, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Relation } from "@/types/family";

interface SearchFilterProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  relationFilter: Relation | 'all';
  onRelationFilterChange: (relation: Relation | 'all') => void;
}

const relationOptions: { value: Relation | 'all'; label: string }[] = [
  { value: 'all', label: 'جميع القرابات' },
  { value: 'self', label: 'الشخص' },
  { value: 'spouse', label: 'الزوج/الزوجة' },
  { value: 'father', label: 'الأب' },
  { value: 'mother', label: 'الأم' },
  { value: 'grandfather', label: 'الجد' },
  { value: 'grandmother', label: 'الجدة' },
  { value: 'son', label: 'الابن' },
  { value: 'daughter', label: 'الابنة' },
  { value: 'grandson', label: 'الحفيد' },
  { value: 'granddaughter', label: 'الحفيدة' },
  { value: 'sibling', label: 'الأخ/الأخت' },
  { value: 'uncle', label: 'العم/الخال' },
  { value: 'aunt', label: 'العمة/الخالة' },
  { value: 'nephew', label: 'ابن الأخ/الأخت' },
  { value: 'niece', label: 'ابنة الأخ/الأخت' },
  { value: 'cousin', label: 'ابن/ابنة العم/الخال' },
];

export const SearchFilter = ({
  searchQuery,
  onSearchChange,
  relationFilter,
  onRelationFilterChange,
}: SearchFilterProps) => {
  const hasFilters = searchQuery || relationFilter !== 'all';

  const clearFilters = () => {
    onSearchChange('');
    onRelationFilterChange('all');
  };

  return (
    <div className="flex flex-col sm:flex-row gap-3 p-4 bg-card/50 backdrop-blur-sm rounded-xl border border-border/50 mb-4">
      <div className="flex-1 relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="ابحث بالاسم..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pr-10 bg-background"
        />
      </div>
      
      <div className="flex gap-2">
        <Select
          value={relationFilter}
          onValueChange={(value) => onRelationFilterChange(value as Relation | 'all')}
        >
          <SelectTrigger className="w-full sm:w-[180px] bg-background">
            <Filter className="w-4 h-4 ml-2 text-muted-foreground" />
            <SelectValue placeholder="تصفية حسب القرابة" />
          </SelectTrigger>
          <SelectContent className="bg-popover">
            {relationOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button
            variant="ghost"
            size="icon"
            onClick={clearFilters}
            className="shrink-0"
            title="مسح الفلاتر"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
};
