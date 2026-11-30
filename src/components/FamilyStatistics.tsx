import { FamilyMember, EventType } from "@/types/family";
import { Users, User2, Baby, Calendar, Heart, Skull, GraduationCap, Briefcase, Award, Plane, Gift, CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface FamilyStatisticsProps {
  members: FamilyMember[];
}

const calculateAgeFromDate = (birthDate: string, deathDate?: string): number | null => {
  if (!birthDate) return null;
  
  const birth = new Date(birthDate);
  const end = deathDate ? new Date(deathDate) : new Date();
  
  let age = end.getFullYear() - birth.getFullYear();
  const monthDiff = end.getMonth() - birth.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && end.getDate() < birth.getDate())) {
    age--;
  }
  
  return age;
};

export const FamilyStatistics = ({ members }: FamilyStatisticsProps) => {
  if (members.length === 0) {
    return null;
  }

  // Calculate statistics
  const males = members.filter(m => m.gender === 'male').length;
  const females = members.filter(m => m.gender === 'female').length;
  const others = members.filter(m => m.gender === 'other').length;

  const living = members.filter(m => !m.deathDate).length;
  const deceased = members.filter(m => m.deathDate).length;

  // Calculate ages for those with birth dates
  const ages = members
    .map(m => calculateAgeFromDate(m.birthDate || '', m.deathDate))
    .filter((age): age is number => age !== null && age >= 0);

  const averageAge = ages.length > 0 
    ? Math.round(ages.reduce((a, b) => a + b, 0) / ages.length) 
    : 0;

  const oldestAge = ages.length > 0 ? Math.max(...ages) : 0;
  const youngestAge = ages.length > 0 ? Math.min(...ages) : 0;

  // Get oldest and youngest members
  const membersWithAges = members
    .map(m => ({
      member: m,
      age: calculateAgeFromDate(m.birthDate || '', m.deathDate)
    }))
    .filter((item): item is { member: FamilyMember; age: number } => item.age !== null && item.age >= 0);

  const oldestMember = membersWithAges.length > 0 
    ? membersWithAges.reduce((prev, curr) => curr.age > prev.age ? curr : prev).member 
    : null;

  const youngestMember = membersWithAges.length > 0 
    ? membersWithAges.reduce((prev, curr) => curr.age < prev.age ? curr : prev).member 
    : null;

  // Count by relation type
  const relationCounts = {
    parents: members.filter(m => ['father', 'mother'].includes(m.relation)).length,
    grandparents: members.filter(m => ['grandfather', 'grandmother'].includes(m.relation)).length,
    children: members.filter(m => ['son', 'daughter'].includes(m.relation)).length,
    grandchildren: members.filter(m => ['grandson', 'granddaughter'].includes(m.relation)).length,
    siblings: members.filter(m => m.relation === 'sibling').length,
    extended: members.filter(m => ['uncle', 'aunt', 'nephew', 'niece', 'cousin'].includes(m.relation)).length,
  };

  // Count events by type
  const allEvents = members.flatMap(m => m.events || []);
  const totalEvents = allEvents.length;
  const eventCounts: Record<EventType, number> = {
    marriage: allEvents.filter(e => e.type === 'marriage').length,
    graduation: allEvents.filter(e => e.type === 'graduation').length,
    birth: allEvents.filter(e => e.type === 'birth').length,
    death: allEvents.filter(e => e.type === 'death').length,
    job: allEvents.filter(e => e.type === 'job').length,
    retirement: allEvents.filter(e => e.type === 'retirement').length,
    award: allEvents.filter(e => e.type === 'award').length,
    travel: allEvents.filter(e => e.type === 'travel').length,
    other: allEvents.filter(e => e.type === 'other').length,
  };

  const eventTypeConfig: Record<EventType, { label: string; icon: React.ReactNode; bgClass: string; textClass: string; iconClass: string }> = {
    marriage: { label: 'زواج', icon: <Heart className="w-4 h-4" />, bgClass: 'bg-rose-50 dark:bg-rose-950/50', textClass: 'text-rose-600', iconClass: 'text-rose-500' },
    graduation: { label: 'تخرج', icon: <GraduationCap className="w-4 h-4" />, bgClass: 'bg-emerald-50 dark:bg-emerald-950/50', textClass: 'text-emerald-600', iconClass: 'text-emerald-500' },
    birth: { label: 'ولادة', icon: <Baby className="w-4 h-4" />, bgClass: 'bg-sky-50 dark:bg-sky-950/50', textClass: 'text-sky-600', iconClass: 'text-sky-500' },
    death: { label: 'وفاة', icon: <Skull className="w-4 h-4" />, bgClass: 'bg-gray-100 dark:bg-gray-800/50', textClass: 'text-gray-600', iconClass: 'text-gray-500' },
    job: { label: 'وظيفة', icon: <Briefcase className="w-4 h-4" />, bgClass: 'bg-blue-50 dark:bg-blue-950/50', textClass: 'text-blue-600', iconClass: 'text-blue-500' },
    retirement: { label: 'تقاعد', icon: <Gift className="w-4 h-4" />, bgClass: 'bg-amber-50 dark:bg-amber-950/50', textClass: 'text-amber-600', iconClass: 'text-amber-500' },
    award: { label: 'جائزة', icon: <Award className="w-4 h-4" />, bgClass: 'bg-yellow-50 dark:bg-yellow-950/50', textClass: 'text-yellow-600', iconClass: 'text-yellow-500' },
    travel: { label: 'سفر', icon: <Plane className="w-4 h-4" />, bgClass: 'bg-indigo-50 dark:bg-indigo-950/50', textClass: 'text-indigo-600', iconClass: 'text-indigo-500' },
    other: { label: 'أخرى', icon: <CalendarDays className="w-4 h-4" />, bgClass: 'bg-purple-50 dark:bg-purple-950/50', textClass: 'text-purple-600', iconClass: 'text-purple-500' },
  };

  // Members with most events
  const membersWithEventCounts = members
    .map(m => ({ member: m, count: (m.events || []).length }))
    .filter(item => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          إحصائيات العائلة
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Gender Distribution */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">التوزيع حسب الجنس</h4>
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-blue-50 dark:bg-blue-950/50 rounded-lg p-3 text-center">
              <User2 className="w-5 h-5 text-blue-500 mx-auto mb-1" />
              <p className="text-xl font-bold text-blue-600">{males}</p>
              <p className="text-[10px] text-muted-foreground">ذكور</p>
            </div>
            <div className="bg-pink-50 dark:bg-pink-950/50 rounded-lg p-3 text-center">
              <User2 className="w-5 h-5 text-pink-500 mx-auto mb-1" />
              <p className="text-xl font-bold text-pink-600">{females}</p>
              <p className="text-[10px] text-muted-foreground">إناث</p>
            </div>
            <div className="bg-purple-50 dark:bg-purple-950/50 rounded-lg p-3 text-center">
              <Users className="w-5 h-5 text-purple-500 mx-auto mb-1" />
              <p className="text-xl font-bold text-purple-600">{members.length}</p>
              <p className="text-[10px] text-muted-foreground">الإجمالي</p>
            </div>
          </div>
        </div>

        {/* Living vs Deceased */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">حالة الأفراد</h4>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-emerald-50 dark:bg-emerald-950/50 rounded-lg p-3 text-center">
              <Heart className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
              <p className="text-xl font-bold text-emerald-600">{living}</p>
              <p className="text-[10px] text-muted-foreground">على قيد الحياة</p>
            </div>
            <div className="bg-gray-100 dark:bg-gray-800/50 rounded-lg p-3 text-center">
              <Skull className="w-5 h-5 text-gray-500 mx-auto mb-1" />
              <p className="text-xl font-bold text-gray-600">{deceased}</p>
              <p className="text-[10px] text-muted-foreground">متوفون</p>
            </div>
          </div>
        </div>

        {/* Age Statistics */}
        {ages.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground">إحصائيات الأعمار</h4>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-amber-50 dark:bg-amber-950/50 rounded-lg p-3 text-center">
                <Calendar className="w-5 h-5 text-amber-500 mx-auto mb-1" />
                <p className="text-xl font-bold text-amber-600">{averageAge}</p>
                <p className="text-[10px] text-muted-foreground">متوسط العمر</p>
              </div>
              <div className="bg-red-50 dark:bg-red-950/50 rounded-lg p-3 text-center">
                <p className="text-xl font-bold text-red-600">{oldestAge}</p>
                <p className="text-[10px] text-muted-foreground">أكبر عمر</p>
                {oldestMember && (
                  <p className="text-[9px] text-muted-foreground truncate">{oldestMember.name}</p>
                )}
              </div>
              <div className="bg-green-50 dark:bg-green-950/50 rounded-lg p-3 text-center">
                <Baby className="w-5 h-5 text-green-500 mx-auto mb-1" />
                <p className="text-xl font-bold text-green-600">{youngestAge}</p>
                <p className="text-[10px] text-muted-foreground">أصغر عمر</p>
                {youngestMember && (
                  <p className="text-[9px] text-muted-foreground truncate">{youngestMember.name}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Relation Distribution */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-muted-foreground">التوزيع حسب القرابة</h4>
          <div className="grid grid-cols-3 gap-1.5 text-[11px]">
            {relationCounts.grandparents > 0 && (
              <div className="bg-purple-50 dark:bg-purple-950/50 rounded-lg p-2 text-center">
                <p className="font-bold text-purple-600">{relationCounts.grandparents}</p>
                <p className="text-muted-foreground">أجداد</p>
              </div>
            )}
            {relationCounts.parents > 0 && (
              <div className="bg-amber-50 dark:bg-amber-950/50 rounded-lg p-2 text-center">
                <p className="font-bold text-amber-600">{relationCounts.parents}</p>
                <p className="text-muted-foreground">والدين</p>
              </div>
            )}
            {relationCounts.siblings > 0 && (
              <div className="bg-blue-50 dark:bg-blue-950/50 rounded-lg p-2 text-center">
                <p className="font-bold text-blue-600">{relationCounts.siblings}</p>
                <p className="text-muted-foreground">إخوة</p>
              </div>
            )}
            {relationCounts.children > 0 && (
              <div className="bg-emerald-50 dark:bg-emerald-950/50 rounded-lg p-2 text-center">
                <p className="font-bold text-emerald-600">{relationCounts.children}</p>
                <p className="text-muted-foreground">أبناء</p>
              </div>
            )}
            {relationCounts.grandchildren > 0 && (
              <div className="bg-teal-50 dark:bg-teal-950/50 rounded-lg p-2 text-center">
                <p className="font-bold text-teal-600">{relationCounts.grandchildren}</p>
                <p className="text-muted-foreground">أحفاد</p>
              </div>
            )}
            {relationCounts.extended > 0 && (
              <div className="bg-orange-50 dark:bg-orange-950/50 rounded-lg p-2 text-center">
                <p className="font-bold text-orange-600">{relationCounts.extended}</p>
                <p className="text-muted-foreground">عائلة ممتدة</p>
              </div>
            )}
          </div>
        </div>

        {/* Events Statistics */}
        {totalEvents > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CalendarDays className="w-4 h-4" />
              إحصائيات الأحداث ({totalEvents} حدث)
            </h4>
            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              {(Object.entries(eventCounts) as [EventType, number][])
                .filter(([_, count]) => count > 0)
                .map(([type, count]) => {
                  const config = eventTypeConfig[type];
                  return (
                    <div 
                      key={type} 
                      className={`${config.bgClass} rounded-lg p-2 text-center`}
                    >
                      <div className={`${config.iconClass} mx-auto mb-1 flex justify-center`}>
                        {config.icon}
                      </div>
                      <p className={`font-bold ${config.textClass}`}>{count}</p>
                      <p className="text-muted-foreground">{config.label}</p>
                    </div>
                  );
                })}
            </div>
            
            {/* Top members with events */}
            {membersWithEventCounts.length > 0 && (
              <div className="mt-2 pt-2 border-t border-border/50">
                <p className="text-[10px] text-muted-foreground mb-1">الأكثر أحداثاً:</p>
                <div className="space-y-1">
                  {membersWithEventCounts.map(({ member, count }) => (
                    <div key={member.id} className="flex items-center justify-between text-[10px]">
                      <span className="truncate">{member.name}</span>
                      <span className="text-primary font-medium">{count} أحداث</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
