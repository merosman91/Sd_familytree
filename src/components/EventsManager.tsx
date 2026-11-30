import { useState } from "react";
import { FamilyEvent, EventType } from "@/types/family";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Heart, GraduationCap, Baby, Briefcase, Award, 
  Plane, Calendar, Plus, Trash2, X 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface EventsManagerProps {
  events: FamilyEvent[];
  onChange: (events: FamilyEvent[]) => void;
}

const eventTypeOptions: { value: EventType; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'marriage', label: 'زواج', icon: <Heart className="w-4 h-4" />, color: 'text-pink-500' },
  { value: 'graduation', label: 'تخرج', icon: <GraduationCap className="w-4 h-4" />, color: 'text-blue-500' },
  { value: 'birth', label: 'ولادة', icon: <Baby className="w-4 h-4" />, color: 'text-green-500' },
  { value: 'job', label: 'وظيفة', icon: <Briefcase className="w-4 h-4" />, color: 'text-amber-500' },
  { value: 'retirement', label: 'تقاعد', icon: <Briefcase className="w-4 h-4" />, color: 'text-gray-500' },
  { value: 'award', label: 'جائزة/إنجاز', icon: <Award className="w-4 h-4" />, color: 'text-yellow-500' },
  { value: 'travel', label: 'سفر/هجرة', icon: <Plane className="w-4 h-4" />, color: 'text-cyan-500' },
  { value: 'other', label: 'أخرى', icon: <Calendar className="w-4 h-4" />, color: 'text-purple-500' },
];

export const getEventIcon = (type: EventType) => {
  const option = eventTypeOptions.find(o => o.value === type);
  return option?.icon || <Calendar className="w-4 h-4" />;
};

export const getEventColor = (type: EventType) => {
  const option = eventTypeOptions.find(o => o.value === type);
  return option?.color || 'text-muted-foreground';
};

export const getEventLabel = (type: EventType) => {
  const option = eventTypeOptions.find(o => o.value === type);
  return option?.label || 'حدث';
};

export const EventsManager = ({ events, onChange }: EventsManagerProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newEvent, setNewEvent] = useState<Partial<FamilyEvent>>({
    type: 'other',
    title: '',
    date: '',
    description: '',
  });

  const handleAddEvent = () => {
    if (!newEvent.title?.trim()) return;
    
    const event: FamilyEvent = {
      id: Date.now().toString(),
      type: newEvent.type || 'other',
      title: newEvent.title.trim(),
      date: newEvent.date || undefined,
      description: newEvent.description?.trim() || undefined,
    };
    
    onChange([...events, event]);
    setNewEvent({ type: 'other', title: '', date: '', description: '' });
    setIsAdding(false);
  };

  const handleRemoveEvent = (eventId: string) => {
    onChange(events.filter(e => e.id !== eventId));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium">الأحداث المهمة</Label>
        {!isAdding && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsAdding(true)}
            className="h-7 gap-1 text-xs"
          >
            <Plus className="w-3 h-3" />
            إضافة حدث
          </Button>
        )}
      </div>

      {/* Existing Events List */}
      {events.length > 0 && (
        <div className="space-y-2">
          {events.map((event) => (
            <div 
              key={event.id} 
              className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg group"
            >
              <div className={cn("shrink-0", getEventColor(event.type))}>
                {getEventIcon(event.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{event.title}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{getEventLabel(event.type)}</span>
                  {event.date && (
                    <>
                      <span>•</span>
                      <span>{new Date(event.date).toLocaleDateString('ar-SA')}</span>
                    </>
                  )}
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveEvent(event.id)}
                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive hover:text-destructive-foreground"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Add Event Form */}
      {isAdding && (
        <div className="p-3 border rounded-lg bg-card space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">حدث جديد</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsAdding(false)}
              className="h-6 w-6 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">نوع الحدث</Label>
              <Select 
                value={newEvent.type} 
                onValueChange={(value) => setNewEvent({ ...newEvent, type: value as EventType })}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {eventTypeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <div className="flex items-center gap-2">
                        <span className={option.color}>{option.icon}</span>
                        <span>{option.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">التاريخ</Label>
              <Input
                type="date"
                value={newEvent.date || ''}
                onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">العنوان *</Label>
            <Input
              value={newEvent.title || ''}
              onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
              placeholder="مثال: تخرج من الجامعة"
              className="h-8 text-xs text-right"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">وصف (اختياري)</Label>
            <Input
              value={newEvent.description || ''}
              onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
              placeholder="تفاصيل إضافية..."
              className="h-8 text-xs text-right"
            />
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handleAddEvent}
            disabled={!newEvent.title?.trim()}
            className="w-full h-8 text-xs"
          >
            إضافة الحدث
          </Button>
        </div>
      )}

      {events.length === 0 && !isAdding && (
        <p className="text-xs text-muted-foreground text-center py-2">
          لم تتم إضافة أحداث بعد
        </p>
      )}
    </div>
  );
};
