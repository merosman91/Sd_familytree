import { FamilyMember, EventType } from "@/types/family";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Heart, GraduationCap, Baby, Briefcase, Award, 
  Plane, CalendarDays, Skull, Gift, Clock 
} from "lucide-react";
import { cn } from "@/lib/utils";

interface FamilyTimelineProps {
  members: FamilyMember[];
}

interface TimelineItem {
  date: string;
  title: string;
  memberName: string;
  type: EventType;
  description?: string;
}

const eventConfig: Record<EventType, { label: string; icon: React.ReactNode; dotClass: string; bgClass: string }> = {
  marriage: { label: 'زواج', icon: <Heart className="w-3.5 h-3.5" />, dotClass: 'bg-rose-500', bgClass: 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300' },
  graduation: { label: 'تخرج', icon: <GraduationCap className="w-3.5 h-3.5" />, dotClass: 'bg-emerald-500', bgClass: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300' },
  birth: { label: 'ولادة', icon: <Baby className="w-3.5 h-3.5" />, dotClass: 'bg-sky-500', bgClass: 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300' },
  death: { label: 'وفاة', icon: <Skull className="w-3.5 h-3.5" />, dotClass: 'bg-gray-500', bgClass: 'bg-gray-100 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300' },
  job: { label: 'وظيفة', icon: <Briefcase className="w-3.5 h-3.5" />, dotClass: 'bg-blue-500', bgClass: 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300' },
  retirement: { label: 'تقاعد', icon: <Gift className="w-3.5 h-3.5" />, dotClass: 'bg-amber-500', bgClass: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300' },
  award: { label: 'جائزة', icon: <Award className="w-3.5 h-3.5" />, dotClass: 'bg-yellow-500', bgClass: 'bg-yellow-50 dark:bg-yellow-950/50 text-yellow-700 dark:text-yellow-300' },
  travel: { label: 'سفر', icon: <Plane className="w-3.5 h-3.5" />, dotClass: 'bg-indigo-500', bgClass: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300' },
  other: { label: 'أخرى', icon: <CalendarDays className="w-3.5 h-3.5" />, dotClass: 'bg-purple-500', bgClass: 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300' },
};

export const FamilyTimeline = ({ members }: FamilyTimelineProps) => {
  // Collect all events with dates
  const timelineItems: TimelineItem[] = [];

  members.forEach(member => {
    // Add birth as event
    if (member.birthDate) {
      timelineItems.push({
        date: member.birthDate,
        title: `ولادة ${member.name}`,
        memberName: member.name,
        type: 'birth',
      });
    }
    // Add death as event
    if (member.deathDate) {
      timelineItems.push({
        date: member.deathDate,
        title: `وفاة ${member.name}`,
        memberName: member.name,
        type: 'death',
      });
    }
    // Add member events
    (member.events || []).forEach(event => {
      if (event.date) {
        timelineItems.push({
          date: event.date,
          title: event.title,
          memberName: member.name,
          type: event.type,
          description: event.description,
        });
      }
    });
  });

  // Sort by date descending (newest first)
  timelineItems.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (timelineItems.length === 0) {
    return (
      <Card className="bg-card/50 backdrop-blur-sm border-border/50 mt-4">
        <CardContent className="py-8 text-center">
          <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">لا توجد أحداث مؤرخة بعد</p>
        </CardContent>
      </Card>
    );
  }

  // Group by year
  const groupedByYear: Record<string, TimelineItem[]> = {};
  timelineItems.forEach(item => {
    const year = new Date(item.date).getFullYear().toString();
    if (!groupedByYear[year]) groupedByYear[year] = [];
    groupedByYear[year].push(item);
  });

  const years = Object.keys(groupedByYear).sort((a, b) => Number(b) - Number(a));

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50 mt-4">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary" />
          الجدول الزمني ({timelineItems.length} حدث)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative max-h-[400px] overflow-y-auto pr-2 space-y-4">
          {years.map(year => (
            <div key={year}>
              <div className="sticky top-0 z-10 bg-card/90 backdrop-blur-sm mb-2">
                <span className="text-xs font-bold text-primary bg-primary/10 rounded-full px-3 py-1">
                  {year}
                </span>
              </div>
              <div className="relative border-r-2 border-border/50 mr-2 space-y-3">
                {groupedByYear[year].map((item, idx) => {
                  const config = eventConfig[item.type];
                  return (
                    <div key={`${item.date}-${idx}`} className="relative pr-5">
                      {/* Dot */}
                      <div className={cn(
                        "absolute right-[-5px] top-2 w-2.5 h-2.5 rounded-full ring-2 ring-background",
                        config.dotClass
                      )} />
                      {/* Content */}
                      <div className={cn("rounded-lg p-2.5 text-xs", config.bgClass)}>
                        <div className="flex items-center gap-1.5 mb-1">
                          {config.icon}
                          <span className="font-semibold">{item.title}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[10px] opacity-75">
                          <span>{new Date(item.date).toLocaleDateString('ar-SA')}</span>
                          <span>•</span>
                          <span>{item.memberName}</span>
                        </div>
                        {item.description && (
                          <p className="mt-1 text-[10px] opacity-70">{item.description}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
