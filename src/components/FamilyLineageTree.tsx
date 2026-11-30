import { useState, useMemo, useCallback } from "react";
import { FamilyMember } from "@/types/family";
import { User, Cake, Pencil, Trash2, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateAge } from "@/utils/dateUtils";
import { cn } from "@/lib/utils";

interface FamilyLineageTreeProps {
  members: FamilyMember[];
  onEditMember: (member: FamilyMember) => void;
  onDeleteMember: (id: string) => void;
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
    default: return 'border-orange-400';
  }
};

interface TreeNode {
  member: FamilyMember;
  children: TreeNode[];
  spouse?: FamilyMember;
  level: number;
}

interface MemberNodeProps {
  member: FamilyMember;
  allMembers: FamilyMember[];
  onEdit: (member: FamilyMember) => void;
  onDelete: (id: string) => void;
  showSpouse?: FamilyMember;
}

const MemberNode = ({ member, allMembers, onEdit, onDelete, showSpouse }: MemberNodeProps) => {
  const father = allMembers.find(m => m.id === member.fatherId);
  const mother = allMembers.find(m => m.id === member.motherId);

  return (
    <div className="flex items-center gap-2">
      <div 
        className={cn(
          "relative bg-card border-2 rounded-xl shadow-lg p-3 min-w-[160px] transition-all duration-300 hover:shadow-xl",
          getBorderColor(member.relation),
          member.deathDate && "opacity-75"
        )}
      >
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white shadow-md">
            {member.photo ? (
              <img src={member.photo} alt={member.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              <User className="w-6 h-6" />
            )}
          </div>
          
          <div>
            <h4 className="font-bold text-sm text-foreground">{member.name}</h4>
            <p className="text-[10px] text-muted-foreground">{relationTranslations[member.relation]}</p>
            {member.deathDate && (
              <span className="text-[10px] bg-muted px-2 py-0.5 rounded-full">متوفى</span>
            )}
          </div>
          
          {member.birthDate && (
            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Cake className="w-3 h-3" />
              {calculateAge(member.birthDate, member.deathDate)}
            </p>
          )}

          {(father || mother) && (
            <div className="text-[10px] text-muted-foreground bg-muted/30 rounded px-2 py-1 w-full">
              {father && <p className="truncate"><span className="text-amber-600">الأب:</span> {father.name}</p>}
              {mother && <p className="truncate"><span className="text-amber-600">الأم:</span> {mother.name}</p>}
            </div>
          )}
          
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => onEdit(member)} className="h-6 w-6 p-0">
              <Pencil className="w-3 h-3" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onDelete(member.id)} className="h-6 w-6 p-0 hover:bg-destructive hover:text-destructive-foreground">
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>

      {showSpouse && (
        <>
          <div className="flex items-center">
            <div className="w-6 h-0.5 bg-pink-400" />
            <div className="w-5 h-5 rounded-full border-2 border-pink-400 bg-pink-100 flex items-center justify-center">
              <span className="text-[8px]">💕</span>
            </div>
            <div className="w-6 h-0.5 bg-pink-400" />
          </div>
          <div 
            className={cn(
              "relative bg-card border-2 rounded-xl shadow-lg p-3 min-w-[160px] transition-all duration-300 hover:shadow-xl",
              "border-pink-400",
              showSpouse.deathDate && "opacity-75"
            )}
          >
            <div className="flex flex-col items-center text-center gap-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-pink-400 to-pink-600 flex items-center justify-center text-white shadow-md">
                {showSpouse.photo ? (
                  <img src={showSpouse.photo} alt={showSpouse.name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  <User className="w-6 h-6" />
                )}
              </div>
              <div>
                <h4 className="font-bold text-sm text-foreground">{showSpouse.name}</h4>
                <p className="text-[10px] text-muted-foreground">{relationTranslations[showSpouse.relation]}</p>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" onClick={() => onEdit(showSpouse)} className="h-6 w-6 p-0">
                  <Pencil className="w-3 h-3" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => onDelete(showSpouse.id)} className="h-6 w-6 p-0 hover:bg-destructive hover:text-destructive-foreground">
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const TreeBranch = ({ 
  node, 
  allMembers, 
  onEdit, 
  onDelete,
  isLast = false 
}: { 
  node: TreeNode; 
  allMembers: FamilyMember[];
  onEdit: (member: FamilyMember) => void;
  onDelete: (id: string) => void;
  isLast?: boolean;
}) => {
  const hasChildren = node.children.length > 0;

  return (
    <div className="flex flex-col items-center">
      <MemberNode 
        member={node.member} 
        allMembers={allMembers}
        onEdit={onEdit} 
        onDelete={onDelete}
        showSpouse={node.spouse}
      />
      
      {hasChildren && (
        <>
          {/* Vertical line down from parent */}
          <div className="w-0.5 h-8 bg-gradient-to-b from-primary/60 to-primary/30" />
          
          {/* Horizontal line connecting children */}
          {node.children.length > 1 && (
            <div 
              className="h-0.5 bg-primary/30" 
              style={{ width: `${(node.children.length - 1) * 200 + 100}px` }} 
            />
          )}
          
          {/* Children container */}
          <div className="flex gap-8 items-start">
            {node.children.map((child, index) => (
              <div key={child.member.id} className="flex flex-col items-center">
                {/* Vertical line up to child */}
                <div className="w-0.5 h-6 bg-primary/30" />
                <TreeBranch 
                  node={child} 
                  allMembers={allMembers}
                  onEdit={onEdit} 
                  onDelete={onDelete}
                  isLast={index === node.children.length - 1}
                />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export const FamilyLineageTree = ({ members, onEditMember, onDeleteMember }: FamilyLineageTreeProps) => {
  const [zoom, setZoom] = useState(1);

  const handleZoomIn = useCallback(() => setZoom(prev => Math.min(prev + 0.15, 2)), []);
  const handleZoomOut = useCallback(() => setZoom(prev => Math.max(prev - 0.15, 0.5)), []);
  const handleResetZoom = useCallback(() => setZoom(1), []);

  // Build tree structure based on parent relationships
  const treeRoots = useMemo(() => {
    const memberMap = new Map<string, TreeNode>();
    const processedIds = new Set<string>();
    
    // Create nodes for all members
    members.forEach(member => {
      memberMap.set(member.id, {
        member,
        children: [],
        level: 0,
      });
    });

    // Find spouse relationships
    members.forEach(member => {
      if (member.spouseId) {
        const node = memberMap.get(member.id);
        const spouse = members.find(m => m.id === member.spouseId);
        if (node && spouse && !processedIds.has(spouse.id)) {
          node.spouse = spouse;
          processedIds.add(spouse.id);
        }
      }
    });

    // Build parent-child relationships
    members.forEach(member => {
      const node = memberMap.get(member.id);
      if (!node) return;

      // Add as child to father
      if (member.fatherId) {
        const fatherNode = memberMap.get(member.fatherId);
        if (fatherNode && !fatherNode.children.find(c => c.member.id === member.id)) {
          fatherNode.children.push(node);
        }
      }
      // Add as child to mother if no father link
      else if (member.motherId) {
        const motherNode = memberMap.get(member.motherId);
        if (motherNode && !motherNode.children.find(c => c.member.id === member.id)) {
          motherNode.children.push(node);
        }
      }
    });

    // Find root nodes (members with no parents in the system, excluding spouses already shown)
    const roots: TreeNode[] = [];
    members.forEach(member => {
      // Skip if already processed as a spouse
      if (processedIds.has(member.id) && !memberMap.get(member.id)?.children.length) return;
      
      const hasParentInSystem = member.fatherId && memberMap.has(member.fatherId) ||
                                member.motherId && memberMap.has(member.motherId);
      
      if (!hasParentInSystem) {
        const node = memberMap.get(member.id);
        if (node && !processedIds.has(member.id)) {
          roots.push(node);
          processedIds.add(member.id);
        }
      }
    });

    // If no roots found but we have members, use members without parents
    if (roots.length === 0 && members.length > 0) {
      members.forEach(member => {
        if (!processedIds.has(member.id)) {
          const node = memberMap.get(member.id);
          if (node) {
            roots.push(node);
            processedIds.add(member.id);
          }
        }
      });
    }

    // Calculate levels
    const setLevels = (node: TreeNode, level: number) => {
      node.level = level;
      node.children.forEach(child => setLevels(child, level + 1));
    };
    roots.forEach(root => setLevels(root, 0));

    return roots;
  }, [members]);

  // Find unlinked members (those not in any tree)
  const unlinkedMembers = useMemo(() => {
    const linkedIds = new Set<string>();
    
    const collectIds = (node: TreeNode) => {
      linkedIds.add(node.member.id);
      if (node.spouse) linkedIds.add(node.spouse.id);
      node.children.forEach(collectIds);
    };
    
    treeRoots.forEach(collectIds);
    
    return members.filter(m => !linkedIds.has(m.id));
  }, [members, treeRoots]);

  if (members.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <div className="w-24 h-24 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
          <User className="w-12 h-12 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-semibold text-foreground mb-2">لا توجد أفراد في شجرة العائلة</h3>
        <p className="text-muted-foreground">ابدأ بإضافة نفسك كـ "الشخص" أولاً ثم أضف الوالدين والأبناء</p>
      </div>
    );
  }

  return (
    <div className="relative" dir="rtl">
      {/* Zoom Controls */}
      <div className="sticky top-0 z-20 flex justify-center gap-2 pb-4 bg-background/80 backdrop-blur-sm pt-2">
        <div className="flex items-center gap-1 bg-card border rounded-lg p-1 shadow-md">
          <Button variant="ghost" size="sm" onClick={handleZoomOut} disabled={zoom <= 0.5} className="h-8 w-8 p-0" title="تصغير">
            <ZoomOut className="w-4 h-4" />
          </Button>
          <div className="px-2 min-w-[50px] text-center text-sm font-medium text-muted-foreground">
            {Math.round(zoom * 100)}%
          </div>
          <Button variant="ghost" size="sm" onClick={handleZoomIn} disabled={zoom >= 2} className="h-8 w-8 p-0" title="تكبير">
            <ZoomIn className="w-4 h-4" />
          </Button>
          <div className="w-px h-6 bg-border mx-1" />
          <Button variant="ghost" size="sm" onClick={handleResetZoom} className="h-8 w-8 p-0" title="إعادة تعيين">
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="text-center mb-4">
        <p className="text-xs text-muted-foreground bg-muted/50 inline-block px-4 py-2 rounded-full">
          🔗 الخطوط تظهر بناءً على روابط الوالدين المحددة لكل فرد
        </p>
      </div>

      {/* Tree Container */}
      <div className="overflow-x-auto overflow-y-auto pb-4" style={{ maxHeight: 'calc(100vh - 320px)' }}>
        <div 
          className="inline-block min-w-full p-6 transition-transform duration-200"
          style={{ 
            transform: `scale(${zoom})`, 
            transformOrigin: 'top center',
            width: zoom !== 1 ? `${100 / zoom}%` : '100%'
          }}
        >
          {/* Main Trees */}
          <div className="flex flex-wrap justify-center gap-12">
            {treeRoots.map((root) => (
              <div key={root.member.id} className="flex flex-col items-center">
                <TreeBranch 
                  node={root} 
                  allMembers={members}
                  onEdit={onEditMember} 
                  onDelete={onDeleteMember}
                />
              </div>
            ))}
          </div>

          {/* Unlinked Members */}
          {unlinkedMembers.length > 0 && (
            <div className="mt-12 pt-8 border-t border-border/50">
              <div className="text-center mb-4">
                <span className="text-xs font-medium text-muted-foreground bg-muted px-3 py-1 rounded-full">
                  أفراد غير مرتبطين (أضف روابط الوالدين لربطهم بالشجرة)
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-4">
                {unlinkedMembers.map((member) => (
                  <MemberNode 
                    key={member.id}
                    member={member} 
                    allMembers={members}
                    onEdit={onEditMember} 
                    onDelete={onDeleteMember}
                  />
                ))}
              </div>
            </div>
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
                <div className="w-8 h-0.5 bg-primary/50" />
                <span>خط النسب</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-8 h-0.5 bg-pink-400" />
                <span>رابط الزواج</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
