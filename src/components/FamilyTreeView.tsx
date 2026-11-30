import { FamilyMember } from "@/types/family";
import { FamilyMemberCard } from "./FamilyMemberCard";
import { GitBranch } from "lucide-react";

interface FamilyTreeViewProps {
  members: FamilyMember[];
  onEditMember: (member: FamilyMember) => void;
  onDeleteMember: (id: string) => void;
}

export const FamilyTreeView = ({ members, onEditMember, onDeleteMember }: FamilyTreeViewProps) => {
  if (members.length === 0) {
    return (
      <div className="text-center py-16 px-4">
        <GitBranch className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-50" />
        <h3 className="text-xl font-semibold text-foreground mb-2">لا توجد أفراد في شجرة العائلة</h3>
        <p className="text-muted-foreground">ابدأ بإضافة أول فرد من عائلتك</p>
      </div>
    );
  }

  // Group members by relation for better organization
  const groupedMembers = {
    self: members.filter(m => m.relation === 'self'),
    parents: members.filter(m => m.relation === 'father' || m.relation === 'mother'),
    children: members.filter(m => m.relation === 'son' || m.relation === 'daughter'),
    spouse: members.filter(m => m.relation === 'spouse'),
    siblings: members.filter(m => m.relation === 'sibling'),
  };

  const renderSection = (title: string, membersList: FamilyMember[]) => {
    if (membersList.length === 0) return null;
    
    return (
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-foreground flex items-center gap-2 px-2">
          <div className="w-1 h-6 bg-gradient-to-b from-primary to-accent rounded-full" />
          {title}
        </h3>
        <div className="flex flex-wrap gap-2 justify-center">
          {membersList.map((member) => (
            <FamilyMemberCard
              key={member.id}
              member={member}
              allMembers={members}
              onEdit={onEditMember}
              onDelete={onDeleteMember}
            />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8" dir="rtl">
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 rounded-3xl blur-3xl -z-10" />
        
        <div className="space-y-8 p-6 bg-[hsl(var(--tree-bg))] rounded-2xl border-2 border-border/50">
          {renderSection('أنت', groupedMembers.self)}
          {renderSection('الأزواج', groupedMembers.spouse)}
          {renderSection('الوالدين', groupedMembers.parents)}
          {renderSection('الأبناء', groupedMembers.children)}
          {renderSection('الإخوة', groupedMembers.siblings)}
        </div>
      </div>
    </div>
  );
};
