import { useState, useRef, useCallback } from "react";
import { FamilyMember } from "@/types/family";
import { User, Cake, Pencil, Trash2, ZoomIn, ZoomOut, RotateCcw, Move } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateAge } from "@/utils/dateUtils";
import { cn } from "@/lib/utils";

interface FamilyTreeVisualProps {
  members: FamilyMember[];
  onEditMember: (member: FamilyMember) => void;
  onDeleteMember: (id: string) => void;
  onReorderMembers?: (members: FamilyMember[]) => void;
}

const relationTranslations: Record<string, string> = {
  self: 'الشخص',
  spouse: 'الزوج/الزوجة',
  father: 'الأب',
  mother: 'الأم',
  grandfather: 'الجد',
  grandmother: 'الجدة',
  son: 'الابن',
  daughter: 'الابنة',
  grandson: 'الحفيد',
  granddaughter: 'الحفيدة',
  sibling: 'الأخ/الأخت',
  uncle: 'العم/الخال',
  aunt: 'العمة/الخالة',
  nephew: 'ابن الأخ/الأخت',
  niece: 'ابنة الأخ/الأخت',
  cousin: 'ابن/ابنة العم/الخال',
};

// Border colors by relation category
const getBorderColor = (relation: string) => {
  switch (relation) {
    case 'self': return 'border-primary ring-2 ring-primary/20';
    case 'spouse': return 'border-pink-400';
    case 'father':
    case 'mother': return 'border-amber-400';
    case 'grandfather':
    case 'grandmother': return 'border-purple-400';
    case 'son':
    case 'daughter': return 'border-emerald-400';
    case 'grandson':
    case 'granddaughter': return 'border-teal-400';
    case 'sibling': return 'border-blue-400';
    case 'uncle':
    case 'aunt':
    case 'nephew':
    case 'niece':
    case 'cousin': return 'border-orange-400';
    default: return 'border-gray-400';
  }
};

interface MemberNodeProps {
  member: FamilyMember;
  allMembers?: FamilyMember[];
  onEdit: (member: FamilyMember) => void;
  onDelete: (id: string) => void;
  isCompact?: boolean;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent, member: FamilyMember) => void;
  onDragEnd?: () => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent, targetMember: FamilyMember) => void;
}

const MemberNode = ({ 
  member, 
  allMembers = [],
  onEdit, 
  onDelete,
  isCompact = false,
  isDragging = false,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: MemberNodeProps) => {
  // Get linked family members
  const father = allMembers.find(m => m.id === member.fatherId);
  const mother = allMembers.find(m => m.id === member.motherId);
  const spouse = allMembers.find(m => m.id === member.spouseId);
  return (
    <div 
      draggable
      onDragStart={(e) => onDragStart?.(e, member)}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onDrop={(e) => onDrop?.(e, member)}
      className={cn(
        "relative bg-card border-2 rounded-xl shadow-lg transition-all duration-300 hover:shadow-xl cursor-grab active:cursor-grabbing",
        getBorderColor(member.relation),
        member.deathDate && "opacity-75",
        isCompact ? "p-3 min-w-[140px]" : "p-4 min-w-[200px]",
        isDragging && "opacity-50 scale-95 ring-4 ring-primary/50"
      )}
    >
      {/* Drag indicator */}
      <div className="absolute top-1 left-1/2 -translate-x-1/2 opacity-40 hover:opacity-100 transition-opacity">
        <Move className="w-3 h-3 text-muted-foreground" />
      </div>

      <div className="flex flex-col items-center text-center gap-2 pt-2">
        {/* Avatar */}
        <div className={cn(
          "rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shadow-md",
          isCompact ? "w-12 h-12" : "w-16 h-16"
        )}>
          {member.photo ? (
            <img src={member.photo} alt={member.name} className="w-full h-full rounded-full object-cover" />
          ) : (
            <User className={isCompact ? "w-6 h-6" : "w-8 h-8"} />
          )}
        </div>
        
        {/* Name & Relation */}
        <div>
          <h4 className={cn("font-bold text-foreground", isCompact ? "text-sm" : "text-base")}>
            {member.name}
          </h4>
          <p className="text-xs text-muted-foreground">{relationTranslations[member.relation]}</p>
          {member.deathDate && (
            <span className="text-[10px] bg-muted px-2 py-0.5 rounded-full">متوفى</span>
          )}
        </div>
        
        {/* Details */}
        {!isCompact && member.birthDate && (
          <div className="text-[10px] text-muted-foreground space-y-1 w-full">
            <p className="flex items-center justify-center gap-1">
              <Cake className="w-3 h-3" />
              {calculateAge(member.birthDate, member.deathDate)}
            </p>
          </div>
        )}

        {/* Family Links */}
        {!isCompact && (father || mother || spouse) && (
          <div className="text-[10px] text-muted-foreground space-y-0.5 w-full bg-muted/30 rounded px-2 py-1">
            {father && (
              <p className="truncate"><span className="text-amber-600">الأب:</span> {father.name}</p>
            )}
            {mother && (
              <p className="truncate"><span className="text-amber-600">الأم:</span> {mother.name}</p>
            )}
            {spouse && (
              <p className="truncate"><span className="text-pink-500">الزوج/ة:</span> {spouse.name}</p>
            )}
          </div>
        )}
        
        {/* Actions */}
        <div className="flex gap-1 mt-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => { e.stopPropagation(); onEdit(member); }}
            className="h-7 w-7 p-0"
          >
            <Pencil className="w-3 h-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => { e.stopPropagation(); onDelete(member.id); }}
            className="h-7 w-7 p-0 hover:bg-destructive hover:text-destructive-foreground"
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export const FamilyTreeVisual = ({ members, onEditMember, onDeleteMember, onReorderMembers }: FamilyTreeVisualProps) => {
  const [zoom, setZoom] = useState(1);
  const [draggedMember, setDraggedMember] = useState<FamilyMember | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Zoom controls
  const handleZoomIn = useCallback(() => {
    setZoom(prev => Math.min(prev + 0.15, 2));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoom(prev => Math.max(prev - 0.15, 0.5));
  }, []);

  const handleResetZoom = useCallback(() => {
    setZoom(1);
  }, []);

  // Drag and drop handlers
  const handleDragStart = useCallback((e: React.DragEvent, member: FamilyMember) => {
    setDraggedMember(member);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', member.id);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggedMember(null);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback((e: React.DragEvent, targetMember: FamilyMember) => {
    e.preventDefault();
    if (!draggedMember || draggedMember.id === targetMember.id) return;
    
    // Only allow reordering within the same relation type
    if (draggedMember.relation !== targetMember.relation) {
      setDraggedMember(null);
      return;
    }

    const newMembers = [...members];
    const draggedIndex = newMembers.findIndex(m => m.id === draggedMember.id);
    const targetIndex = newMembers.findIndex(m => m.id === targetMember.id);

    // Swap positions
    [newMembers[draggedIndex], newMembers[targetIndex]] = [newMembers[targetIndex], newMembers[draggedIndex]];
    
    onReorderMembers?.(newMembers);
    setDraggedMember(null);
  }, [draggedMember, members, onReorderMembers]);

  // Organize members by relationship
  const self = members.find(m => m.relation === 'self');
  const spouse = members.filter(m => m.relation === 'spouse');
  const grandparents = members.filter(m => m.relation === 'grandfather' || m.relation === 'grandmother');
  const parents = members.filter(m => m.relation === 'father' || m.relation === 'mother');
  const children = members.filter(m => m.relation === 'son' || m.relation === 'daughter');
  const grandchildren = members.filter(m => m.relation === 'grandson' || m.relation === 'granddaughter');
  const siblings = members.filter(m => m.relation === 'sibling');
  const extended = members.filter(m => ['uncle', 'aunt', 'nephew', 'niece', 'cousin'].includes(m.relation));

  if (members.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
          <User className="w-12 h-12 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">لا توجد أفراد في شجرة العائلة</h3>
        <p className="text-muted-foreground">ابدأ بإضافة نفسك كـ "الشخص" أولاً</p>
      </div>
    );
  }

  const nodeProps = {
    allMembers: members,
    onEdit: onEditMember,
    onDelete: onDeleteMember,
    onDragStart: handleDragStart,
    onDragEnd: handleDragEnd,
    onDragOver: handleDragOver,
    onDrop: handleDrop,
  };

  return (
    <div className="relative" dir="rtl">
      {/* Zoom Controls */}
      <div className="sticky top-0 z-20 flex justify-center gap-2 pb-4 bg-background/80 backdrop-blur-sm pt-2">
        <div className="flex items-center gap-1 bg-card border rounded-lg p-1 shadow-md">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomOut}
            disabled={zoom <= 0.5}
            className="h-8 w-8 p-0"
            title="تصغير"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          
          <div className="px-2 min-w-[50px] text-center text-sm font-medium text-muted-foreground">
            {Math.round(zoom * 100)}%
          </div>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleZoomIn}
            disabled={zoom >= 2}
            className="h-8 w-8 p-0"
            title="تكبير"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
          
          <div className="w-px h-6 bg-border mx-1" />
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetZoom}
            className="h-8 w-8 p-0"
            title="إعادة تعيين"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="flex items-center gap-2 bg-muted/50 rounded-lg px-3 py-1 text-xs text-muted-foreground">
          <Move className="w-3 h-3" />
          <span>اسحب لإعادة الترتيب</span>
        </div>
      </div>

      {/* Tree Container with Zoom */}
      <div 
        ref={containerRef}
        className="overflow-x-auto overflow-y-auto pb-4"
        style={{ maxHeight: 'calc(100vh - 280px)' }}
      >
        <div 
          className="inline-block min-w-full p-6 space-y-6 transition-transform duration-200"
          style={{ 
            transform: `scale(${zoom})`, 
            transformOrigin: 'top center',
            width: zoom !== 1 ? `${100 / zoom}%` : '100%'
          }}
        >
          {/* Grandparents Level */}
          {grandparents.length > 0 && (
            <>
              <div className="text-center mb-2">
                <span className="text-xs font-medium text-purple-500 bg-purple-50 px-3 py-1 rounded-full">الأجداد</span>
              </div>
              <div className="flex justify-center items-end gap-4">
                {grandparents.map((gp) => (
                  <MemberNode 
                    key={gp.id} 
                    member={gp} 
                    {...nodeProps}
                    isDragging={draggedMember?.id === gp.id}
                    isCompact 
                  />
                ))}
              </div>
              <div className="flex justify-center">
                <div className="w-0.5 h-6 bg-gradient-to-b from-purple-400/50 to-amber-400/50" />
              </div>
            </>
          )}

          {/* Parents Level */}
          {parents.length > 0 && (
            <>
              <div className="text-center mb-2">
                <span className="text-xs font-medium text-amber-600 bg-amber-50 px-3 py-1 rounded-full">الوالدين</span>
              </div>
              <div className="flex justify-center items-end gap-4">
                {parents.map((parent) => (
                  <MemberNode 
                    key={parent.id} 
                    member={parent} 
                    {...nodeProps}
                    isDragging={draggedMember?.id === parent.id}
                    isCompact 
                  />
                ))}
              </div>
              
              {/* Connector from parents to self/siblings */}
              <div className="flex justify-center">
                <div className="flex flex-col items-center">
                  <div className="w-0.5 h-6 bg-gradient-to-b from-amber-400/50 to-primary/50" />
                  {(siblings.length > 0 || self) && (
                    <div className="relative">
                      <div className="h-0.5 bg-primary/30" style={{ width: `${Math.max(1, siblings.length) * 150 + 100}px` }} />
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 flex justify-center gap-16">
                        {self && <div className="w-0.5 h-6 bg-primary/50" />}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Self + Spouse + Siblings Level */}
          <div className="flex justify-center items-center gap-8 flex-wrap">
            {/* Siblings on the right */}
            {siblings.length > 0 && (
              <div className="flex items-center gap-4">
                {siblings.map((sibling) => (
                  <div key={sibling.id} className="relative">
                    {parents.length > 0 && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-0.5 h-6 bg-blue-400/50" />
                    )}
                    <MemberNode 
                      member={sibling} 
                      {...nodeProps}
                      isDragging={draggedMember?.id === sibling.id}
                      isCompact 
                    />
                  </div>
                ))}
                <div className="h-0.5 w-8 bg-blue-400/30" />
              </div>
            )}

            {/* Self & Spouse in center */}
            {(self || spouse.length > 0) && (
              <div className="flex items-center gap-2">
                {self && (
                  <div className="relative">
                    {parents.length > 0 && siblings.length === 0 && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-0.5 h-6 bg-primary/50" />
                    )}
                    <MemberNode 
                      member={self} 
                      {...nodeProps}
                      isDragging={draggedMember?.id === self.id}
                    />
                  </div>
                )}
                
                {/* Marriage connector */}
                {self && spouse.length > 0 && (
                  <div className="flex items-center">
                    <div className="w-4 h-0.5 bg-pink-400/50" />
                    <div className="w-4 h-4 rounded-full border-2 border-pink-400 bg-pink-100 flex items-center justify-center">
                      <span className="text-[8px]">💕</span>
                    </div>
                    <div className="w-4 h-0.5 bg-pink-400/50" />
                  </div>
                )}
                
                {spouse.map((sp) => (
                  <MemberNode 
                    key={sp.id} 
                    member={sp} 
                    {...nodeProps}
                    isDragging={draggedMember?.id === sp.id}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Connector to children */}
          {children.length > 0 && (self || spouse.length > 0) && (
            <div className="flex justify-center">
              <div className="flex flex-col items-center">
                <div className="w-0.5 h-6 bg-gradient-to-b from-primary/50 to-emerald-400/50" />
                <div 
                  className="h-0.5 bg-emerald-400/30" 
                  style={{ width: `${Math.max(1, children.length - 1) * 160 + 50}px` }} 
                />
              </div>
            </div>
          )}

          {/* Children Level */}
          {children.length > 0 && (
            <>
              <div className="text-center mb-2">
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full">الأبناء</span>
              </div>
              <div className="flex justify-center items-start gap-4 flex-wrap">
                {children.map((child) => (
                  <div key={child.id} className="relative">
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-0.5 h-6 bg-emerald-400/50" />
                    <MemberNode 
                      member={child} 
                      {...nodeProps}
                      isDragging={draggedMember?.id === child.id}
                      isCompact 
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Grandchildren Level */}
          {grandchildren.length > 0 && (
            <>
              <div className="flex justify-center">
                <div className="w-0.5 h-6 bg-gradient-to-b from-emerald-400/50 to-teal-400/50" />
              </div>
              <div className="text-center mb-2">
                <span className="text-xs font-medium text-teal-600 bg-teal-50 px-3 py-1 rounded-full">الأحفاد</span>
              </div>
              <div className="flex justify-center items-start gap-4 flex-wrap">
                {grandchildren.map((gc) => (
                  <div key={gc.id} className="relative">
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-0.5 h-6 bg-teal-400/50" />
                    <MemberNode 
                      member={gc} 
                      {...nodeProps}
                      isDragging={draggedMember?.id === gc.id}
                      isCompact 
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Extended Family Section */}
          {extended.length > 0 && (
            <>
              <div className="mt-8 pt-6 border-t border-border/50">
                <div className="text-center mb-4">
                  <span className="text-xs font-medium text-orange-600 bg-orange-50 px-3 py-1 rounded-full">العائلة الممتدة</span>
                </div>
                <div className="flex justify-center items-start gap-4 flex-wrap">
                  {extended.map((member) => (
                    <MemberNode 
                      key={member.id} 
                      member={member} 
                      {...nodeProps}
                      isDragging={draggedMember?.id === member.id}
                      isCompact 
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Legend */}
          <div className="mt-8 pt-6 border-t border-border/50">
            <h4 className="text-sm font-semibold text-muted-foreground mb-3 text-center">دليل الألوان</h4>
            <div className="flex justify-center gap-3 flex-wrap text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full border-2 border-primary" />
                <span>الشخص</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full border-2 border-pink-400" />
                <span>الزوج/ة</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full border-2 border-purple-400" />
                <span>الأجداد</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full border-2 border-amber-400" />
                <span>الوالدين</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full border-2 border-emerald-400" />
                <span>الأبناء</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full border-2 border-teal-400" />
                <span>الأحفاد</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full border-2 border-blue-400" />
                <span>الإخوة</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full border-2 border-orange-400" />
                <span>العائلة الممتدة</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
