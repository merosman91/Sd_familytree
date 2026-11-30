import { useState, useEffect } from "react";
import { FamilyMember, Gender, Relation, FamilyEvent } from "@/types/family";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UserPlus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { EventsManager } from "./EventsManager";

interface AddMemberFormProps {
  onAddMember: (member: Omit<FamilyMember, 'id'>) => void;
  editingMember?: FamilyMember | null;
  onCancelEdit?: () => void;
  existingMembers?: FamilyMember[];
}

const relationOptions: { value: Relation; label: string; group: string }[] = [
  // الشخص
  { value: 'self', label: 'الشخص', group: 'الرئيسي' },
  { value: 'spouse', label: 'الزوج/الزوجة', group: 'الرئيسي' },
  // الوالدين
  { value: 'father', label: 'الأب', group: 'الوالدين' },
  { value: 'mother', label: 'الأم', group: 'الوالدين' },
  // الأجداد
  { value: 'grandfather', label: 'الجد', group: 'الأجداد' },
  { value: 'grandmother', label: 'الجدة', group: 'الأجداد' },
  // الأبناء
  { value: 'son', label: 'الابن', group: 'الأبناء' },
  { value: 'daughter', label: 'الابنة', group: 'الأبناء' },
  // الأحفاد
  { value: 'grandson', label: 'الحفيد', group: 'الأحفاد' },
  { value: 'granddaughter', label: 'الحفيدة', group: 'الأحفاد' },
  // الإخوة
  { value: 'sibling', label: 'الأخ/الأخت', group: 'الإخوة' },
  // الأعمام والأخوال
  { value: 'uncle', label: 'العم/الخال', group: 'العائلة الممتدة' },
  { value: 'aunt', label: 'العمة/الخالة', group: 'العائلة الممتدة' },
  { value: 'nephew', label: 'ابن الأخ/الأخت', group: 'العائلة الممتدة' },
  { value: 'niece', label: 'ابنة الأخ/الأخت', group: 'العائلة الممتدة' },
  { value: 'cousin', label: 'ابن/ابنة العم/الخال', group: 'العائلة الممتدة' },
];

const genderOptions: { value: Gender; label: string }[] = [
  { value: 'male', label: 'ذكر' },
  { value: 'female', label: 'أنثى' },
  { value: 'other', label: 'آخر' },
];

export const AddMemberForm = ({ onAddMember, editingMember, onCancelEdit, existingMembers = [] }: AddMemberFormProps) => {
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [deathDate, setDeathDate] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [relation, setRelation] = useState<Relation>('self');
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState('');
  const [fatherId, setFatherId] = useState('');
  const [motherId, setMotherId] = useState('');
  const [spouseId, setSpouseId] = useState('');
  const [events, setEvents] = useState<FamilyEvent[]>([]);
  // Filter potential parents and spouses from existing members
  const potentialFathers = existingMembers.filter(
    (m) => m.gender === 'male' && m.id !== editingMember?.id
  );
  const potentialMothers = existingMembers.filter(
    (m) => m.gender === 'female' && m.id !== editingMember?.id
  );
  const potentialSpouses = existingMembers.filter(
    (m) => m.id !== editingMember?.id
  );

  // Reference person ("الشخص") used for auto-linking
  const selfMember = existingMembers.find((m) => m.relation === 'self');

  // Which fields make sense for each relation
  const relationsWithParents: Relation[] = [
    'son', 'daughter', 'self', 'sibling',
    'father', 'mother',
    'nephew', 'niece', 'cousin',
    'grandson', 'granddaughter',
  ];
  const relationsWithSpouse: Relation[] = [
    'self', 'spouse', 'father', 'mother',
    'grandfather', 'grandmother', 'son', 'daughter',
    'uncle', 'aunt',
  ];
  const showParentFields = relationsWithParents.includes(relation);
  const showSpouseField = relationsWithSpouse.includes(relation);

  // Update form when editingMember changes
  useEffect(() => {
    if (editingMember) {
      setName(editingMember.name);
      setBirthDate(editingMember.birthDate || '');
      setDeathDate(editingMember.deathDate || '');
      setGender(editingMember.gender);
      setRelation(editingMember.relation);
      setNotes(editingMember.notes || '');
      setPhoto(editingMember.photo || '');
      setFatherId(editingMember.fatherId || '');
      setMotherId(editingMember.motherId || '');
      setSpouseId(editingMember.spouseId || '');
      setEvents(editingMember.events || []);
    }
  }, [editingMember]);

  // Auto-fill gender + parent/spouse links when relation changes (new members only)
  useEffect(() => {
    if (editingMember) return;

    const femaleRelations: Relation[] = ['mother', 'daughter', 'grandmother', 'granddaughter', 'aunt', 'niece'];
    const maleRelations: Relation[] = ['father', 'son', 'grandfather', 'grandson', 'uncle', 'nephew'];
    if (femaleRelations.includes(relation)) setGender('female');
    else if (maleRelations.includes(relation)) setGender('male');

    if (!selfMember) return;
    const selfFatherId = selfMember.fatherId;
    const selfMotherId = selfMember.motherId;
    const selfSpouseId = selfMember.spouseId;

    switch (relation) {
      case 'son':
      case 'daughter': {
        if (selfMember.gender === 'male') {
          setFatherId(selfMember.id);
          setMotherId(selfSpouseId || '');
        } else {
          setMotherId(selfMember.id);
          setFatherId(selfSpouseId || '');
        }
        setSpouseId('');
        break;
      }
      case 'sibling': {
        setFatherId(selfFatherId || '');
        setMotherId(selfMotherId || '');
        setSpouseId('');
        break;
      }
      case 'spouse': {
        setSpouseId(selfMember.id);
        setFatherId('');
        setMotherId('');
        break;
      }
      case 'grandson':
      case 'granddaughter': {
        const children = existingMembers.filter(
          (m) => m.fatherId === selfMember.id || m.motherId === selfMember.id
        );
        if (children.length === 1) {
          const c = children[0];
          if (c.gender === 'male') {
            setFatherId(c.id);
            setMotherId(c.spouseId || '');
          } else {
            setMotherId(c.id);
            setFatherId(c.spouseId || '');
          }
        } else {
          setFatherId('');
          setMotherId('');
        }
        setSpouseId('');
        break;
      }
      default: {
        setFatherId('');
        setMotherId('');
        setSpouseId('');
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [relation, editingMember]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast.error('الرجاء إدخال الاسم');
      return;
    }

    onAddMember({
      name: name.trim(),
      birthDate: birthDate || undefined,
      deathDate: deathDate || undefined,
      gender,
      relation,
      notes: notes.trim() || undefined,
      photo: photo || undefined,
      fatherId: fatherId && fatherId !== 'none' ? fatherId : undefined,
      motherId: motherId && motherId !== 'none' ? motherId : undefined,
      spouseId: spouseId && spouseId !== 'none' ? spouseId : undefined,
      events: events.length > 0 ? events : undefined,
    });

    // Reset form
    setName('');
    setBirthDate('');
    setDeathDate('');
    setGender('male');
    setRelation('self');
    setNotes('');
    setPhoto('');
    setFatherId('');
    setMotherId('');
    setSpouseId('');
    setEvents([]);
    
    toast.success(editingMember ? 'تم تحديث الفرد بنجاح' : 'تم إضافة فرد جديد');
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('حجم الصورة يجب أن يكون أقل من 5 ميجابايت');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = () => {
    setPhoto('');
  };

  return (
    <Card className="bg-gradient-to-br from-card to-card/50 backdrop-blur-sm border-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <UserPlus className="w-5 h-5" />
          {editingMember ? 'تعديل فرد من العائلة' : 'إضافة فرد جديد'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" dir="rtl">
          <div className="space-y-2">
            <Label htmlFor="name">الاسم *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="أدخل الاسم الكامل"
              required
              className="text-right"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="photo">الصورة الشخصية</Label>
            <div className="flex flex-col gap-2">
              {photo ? (
                <div className="relative w-32 h-32 mx-auto">
                  <img
                    src={photo}
                    alt="Preview"
                    className="w-full h-full rounded-full object-cover border-4 border-primary/20"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="absolute -top-2 -right-2 w-8 h-8 rounded-full"
                    onClick={removePhoto}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center justify-center w-32 h-32 mx-auto rounded-full bg-muted border-2 border-dashed border-border">
                  <Upload className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
              <Input
                id="photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="text-right"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="gender">الجنس</Label>
              <Select value={gender} onValueChange={(value) => setGender(value as Gender)}>
                <SelectTrigger id="gender">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {genderOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="relation">العلاقة</Label>
              <Select value={relation} onValueChange={(value) => setRelation(value as Relation)}>
                <SelectTrigger id="relation">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {/* Group options by category */}
                  {['الرئيسي', 'الوالدين', 'الأجداد', 'الأبناء', 'الأحفاد', 'الإخوة', 'العائلة الممتدة'].map((group) => {
                    const groupOptions = relationOptions.filter(o => o.group === group);
                    if (groupOptions.length === 0) return null;
                    return (
                      <div key={group}>
                        <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/50">
                          {group}
                        </div>
                        {groupOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </div>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="birthDate">تاريخ الميلاد</Label>
              <Input
                id="birthDate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="text-right"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="deathDate">تاريخ الوفاة</Label>
              <Input
                id="deathDate"
                type="date"
                value={deathDate}
                onChange={(e) => setDeathDate(e.target.value)}
                className="text-right"
              />
            </div>
          </div>

          {/* Parent Links */}
          {showParentFields && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fatherId">الأب</Label>
              <Select value={fatherId} onValueChange={setFatherId}>
                <SelectTrigger id="fatherId">
                  <SelectValue placeholder="اختر الأب" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون</SelectItem>
                  {potentialFathers.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="motherId">الأم</Label>
              <Select value={motherId} onValueChange={setMotherId}>
                <SelectTrigger id="motherId">
                  <SelectValue placeholder="اختر الأم" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون</SelectItem>
                  {potentialMothers.map((member) => (
                    <SelectItem key={member.id} value={member.id}>
                      {member.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          )}

          {/* Spouse Link */}
          {showSpouseField && (
          <div className="space-y-2">
            <Label htmlFor="spouseId">الزوج/الزوجة</Label>
            <Select value={spouseId} onValueChange={setSpouseId}>
              <SelectTrigger id="spouseId">
                <SelectValue placeholder="اختر الزوج/الزوجة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">بدون</SelectItem>
                {potentialSpouses.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          )}

          {/* Events Manager */}
          <EventsManager events={events} onChange={setEvents} />

          <div className="space-y-2">
            <Label htmlFor="notes">ملاحظات</Label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="أضف أي ملاحظات أو معلومات إضافية..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-right"
              dir="rtl"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="submit" className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90">
              {editingMember ? 'تحديث' : 'إضافة'}
            </Button>
            {editingMember && onCancelEdit && (
              <Button type="button" variant="outline" onClick={onCancelEdit}>
                إلغاء
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
