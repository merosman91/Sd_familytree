import { useState } from "react";
import { FamilyMember } from "@/types/family";
import { User, Pencil, Trash2, Cake, MapPin, FileText, Calendar } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { calculateAge, formatDateWithHijri } from "@/utils/dateUtils";
import { getEventIcon, getEventColor, getEventLabel } from "./EventsManager";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FamilyMemberCardProps {
  member: FamilyMember;
  allMembers?: FamilyMember[];
  onEdit?: (member: FamilyMember) => void;
  onDelete?: (id: string) => void;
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

const getGenerationGradient = (relation: string, isDeceased: boolean) => {
  if (isDeceased) return "bg-gradient-to-br from-gray-400 to-gray-500";
  switch (relation) {
    case 'self': return "bg-gradient-to-br from-violet-500 to-purple-600 ring-2 ring-violet-300/50";
    case 'spouse': return "bg-gradient-to-br from-rose-400 to-pink-600";
    case 'father':
    case 'mother': return "bg-gradient-to-br from-amber-400 to-orange-500";
    case 'grandfather':
    case 'grandmother': return "bg-gradient-to-br from-purple-400 to-indigo-600";
    case 'son':
    case 'daughter': return "bg-gradient-to-br from-emerald-400 to-green-600";
    case 'grandson':
    case 'granddaughter': return "bg-gradient-to-br from-teal-400 to-cyan-600";
    case 'sibling': return "bg-gradient-to-br from-blue-400 to-blue-600";
    case 'uncle':
    case 'aunt':
    case 'nephew':
    case 'niece':
    case 'cousin': return "bg-gradient-to-br from-orange-400 to-amber-600";
    default: return "bg-gradient-to-br from-primary to-accent";
  }
};

export const FamilyMemberCard = ({ member, allMembers = [], onEdit, onDelete }: FamilyMemberCardProps) => {
  const [showDetails, setShowDetails] = useState(false);
  const isDeceased = !!member.deathDate;

  const father = allMembers.find(m => m.id === member.fatherId);
  const mother = allMembers.find(m => m.id === member.motherId);
  const spouse = allMembers.find(m => m.id === member.spouseId);

  return (
    <>
      <motion.div
        className="group flex flex-col items-center text-center p-1 sm:p-2"
        initial={{ opacity: 0, scale: 0.5, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
        whileHover={{ y: -4 }}
        drag
        dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
        dragElastic={0.3}
        whileDrag={{ scale: 1.15, zIndex: 50 }}
      >
        {/* Circular Card */}
        <div 
          onClick={() => setShowDetails(true)}
          className={cn(
            "relative w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center shadow-lg cursor-pointer transition-all duration-300 hover:scale-110 hover:shadow-xl ring-2 ring-background",
            getGenerationGradient(member.relation, isDeceased)
          )}
        >
          {member.photo ? (
            <img 
              src={member.photo} 
              alt={member.name} 
              className={cn(
                "w-full h-full rounded-full object-cover",
                isDeceased && "opacity-70 grayscale"
              )} 
            />
          ) : (
            <User className="w-8 h-8 sm:w-10 sm:h-10 text-white/90" />
          )}
          
          {/* Events badge */}
          {member.events && member.events.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 sm:w-6 sm:h-6 bg-amber-500 text-white text-[10px] sm:text-xs rounded-full flex items-center justify-center font-bold shadow-md border-2 border-background">
              {member.events.length}
            </span>
          )}
          
          {/* Deceased indicator */}
          {isDeceased && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-muted text-muted-foreground text-[8px] px-1.5 py-0.5 rounded-full border border-border shadow-sm whitespace-nowrap">
              متوفى
            </span>
          )}

          {/* Relation badge at bottom */}
          {!isDeceased && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-card text-[9px] sm:text-[10px] text-muted-foreground px-2 py-0.5 rounded-full border border-border shadow-sm whitespace-nowrap">
              {relationTranslations[member.relation]}
            </span>
          )}
        </div>
        
        {/* Name */}
        <h3 className="mt-3 text-xs sm:text-sm font-semibold text-foreground truncate max-w-[90px] sm:max-w-[110px] leading-tight" title={member.name}>
          {member.name}
        </h3>

        {isDeceased && (
          <p className="text-[9px] sm:text-[10px] text-muted-foreground">
            {relationTranslations[member.relation]}
          </p>
        )}
        
        {/* Action buttons on hover */}
        <div className="flex gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          {onEdit && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => { e.stopPropagation(); onEdit(member); }}
              className="h-6 w-6 rounded-full"
            >
              <Pencil className="w-3 h-3" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => { e.stopPropagation(); onDelete(member.id); }}
              className="h-6 w-6 rounded-full hover:bg-destructive hover:text-destructive-foreground"
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          )}
        </div>
      </motion.div>

      {/* Detail Popup */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-center">{member.name}</DialogTitle>
          </DialogHeader>
          
          <div className="flex flex-col items-center gap-4">
            {/* Large Avatar */}
            <div className={cn(
              "w-24 h-24 rounded-full flex items-center justify-center shadow-lg",
              getGenerationGradient(member.relation, isDeceased)
            )}>
              {member.photo ? (
                <img src={member.photo} alt={member.name} className={cn("w-full h-full rounded-full object-cover", isDeceased && "opacity-70 grayscale")} />
              ) : (
                <User className="w-10 h-10 text-white" />
              )}
            </div>

            <span className="text-sm text-muted-foreground bg-muted px-3 py-1 rounded-full">
              {relationTranslations[member.relation]}
            </span>

            {isDeceased && (
              <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full">متوفى</span>
            )}

            {/* Info Section */}
            <div className="w-full space-y-2 text-sm">
              {member.birthDate && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Cake className="w-4 h-4 shrink-0" />
                  <span>{calculateAge(member.birthDate, member.deathDate)}</span>
                </div>
              )}
              {member.birthDate && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="w-4 h-4 shrink-0" />
                  <span>{formatDateWithHijri(member.birthDate)}</span>
                </div>
              )}
              {father && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span className="text-amber-600 font-medium">الأب:</span>
                  <span>{father.name}</span>
                </div>
              )}
              {mother && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span className="text-amber-600 font-medium">الأم:</span>
                  <span>{mother.name}</span>
                </div>
              )}
              {spouse && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span className="text-pink-500 font-medium">الزوج/ة:</span>
                  <span>{spouse.name}</span>
                </div>
              )}
              {member.notes && (
                <div className="flex items-start gap-2 text-muted-foreground">
                  <FileText className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="text-xs">{member.notes}</span>
                </div>
              )}
            </div>

            {/* Events */}
            {member.events && member.events.length > 0 && (
              <div className="w-full space-y-2">
                <h4 className="text-sm font-semibold text-foreground">الأحداث المهمة</h4>
                <div className="space-y-1.5">
                  {member.events.map(event => (
                    <div key={event.id} className={cn("flex items-center gap-2 text-xs p-2 rounded-lg", getEventColor(event.type))}>
                      <span className="shrink-0">{getEventIcon(event.type)}</span>
                      <span className="font-medium">{event.title}</span>
                      {event.date && <span className="mr-auto text-muted-foreground">{event.date}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 w-full">
              {onEdit && (
                <Button variant="outline" size="sm" className="flex-1" onClick={() => { setShowDetails(false); onEdit(member); }}>
                  <Pencil className="w-3 h-3 ml-1" /> تعديل
                </Button>
              )}
              {onDelete && (
                <Button variant="outline" size="sm" className="flex-1 hover:bg-destructive hover:text-destructive-foreground" onClick={() => { setShowDetails(false); onDelete(member.id); }}>
                  <Trash2 className="w-3 h-3 ml-1" /> حذف
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
