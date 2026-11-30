import { useState, useEffect, useRef, useCallback } from "react";
import { SplashScreen } from "@/components/SplashScreen";
import { FamilyMember, Relation } from "@/types/family";
import { AddMemberForm } from "@/components/AddMemberForm";
import { FamilyTreeView } from "@/components/FamilyTreeView";
import { FamilyTreeVisual } from "@/components/FamilyTreeVisual";
import { FamilyLineageTree } from "@/components/FamilyLineageTree";
import { FamilyStatistics } from "@/components/FamilyStatistics";
import { FamilyTimeline } from "@/components/FamilyTimeline";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SearchFilter } from "@/components/SearchFilter";
import { useFilteredMembers } from "@/hooks/useFilteredMembers";
import { Users, Printer, Share2, LayoutGrid, GitBranch, Network } from "lucide-react";
import { PosterExport } from "@/components/PosterExport";
import { DataExportImport } from "@/components/DataExportImport";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useCloudTree, canEdit } from "@/hooks/useCloudTree";
import { CloudSyncPanel, ROLE_LABEL } from "@/components/CloudSyncPanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const STORAGE_KEY = 'family_tree_members';

const SEED_DATA: FamilyMember[] = [
  {
    id: 'seed-1',
    name: 'محمد أحمد العلي',
    birthDate: '1940-01-15',
    deathDate: '2020-03-10',
    gender: 'male',
    relation: 'grandfather',
    events: [
      { id: 'e1', type: 'marriage', title: 'زواج محمد وفاطمة', date: '1962-06-20', description: 'حفل زواج كبير' },
      { id: 'e2', type: 'job', title: 'تعيين مدير مدرسة', date: '1970-09-01' },
      { id: 'e3', type: 'retirement', title: 'تقاعد عن العمل', date: '2000-07-15' },
    ],
  },
  {
    id: 'seed-2',
    name: 'فاطمة خالد السعيد',
    birthDate: '1945-05-22',
    gender: 'female',
    relation: 'grandmother',
    spouseId: 'seed-1',
    events: [
      { id: 'e4', type: 'award', title: 'جائزة الأم المثالية', date: '1990-03-21' },
    ],
  },
  {
    id: 'seed-3',
    name: 'أحمد محمد العلي',
    birthDate: '1965-11-03',
    gender: 'male',
    relation: 'father',
    fatherId: 'seed-1',
    motherId: 'seed-2',
    events: [
      { id: 'e5', type: 'graduation', title: 'تخرج من الجامعة', date: '1988-06-15' },
      { id: 'e6', type: 'marriage', title: 'زواج أحمد وسارة', date: '1990-12-01' },
      { id: 'e7', type: 'job', title: 'بدء العمل كمهندس', date: '1989-02-10' },
    ],
  },
  {
    id: 'seed-4',
    name: 'سارة عبدالله الراشد',
    birthDate: '1970-08-14',
    gender: 'female',
    relation: 'mother',
    spouseId: 'seed-3',
    events: [
      { id: 'e8', type: 'graduation', title: 'تخرج من كلية الطب', date: '1993-06-20' },
    ],
  },
  {
    id: 'seed-5',
    name: 'خالد أحمد العلي',
    birthDate: '1992-04-18',
    gender: 'male',
    relation: 'self',
    fatherId: 'seed-3',
    motherId: 'seed-4',
    events: [
      { id: 'e9', type: 'graduation', title: 'تخرج من الثانوية', date: '2010-06-15' },
      { id: 'e10', type: 'graduation', title: 'تخرج من الجامعة', date: '2014-06-20' },
      { id: 'e11', type: 'job', title: 'أول وظيفة', date: '2015-01-10' },
      { id: 'e12', type: 'marriage', title: 'زواج خالد ونورة', date: '2018-05-05' },
      { id: 'e13', type: 'travel', title: 'رحلة إلى اليابان', date: '2019-08-01' },
    ],
  },
  {
    id: 'seed-6',
    name: 'نورة سعد المالكي',
    birthDate: '1995-12-25',
    gender: 'female',
    relation: 'spouse',
    spouseId: 'seed-5',
  },
  {
    id: 'seed-7',
    name: 'عمر خالد العلي',
    birthDate: '2020-02-14',
    gender: 'male',
    relation: 'son',
    fatherId: 'seed-5',
    motherId: 'seed-6',
  },
];

const Index = () => {
  const [localMembers, setLocalMembers] = useState<FamilyMember[]>([]);
  const { user } = useAuth();
  const cloud = useCloudTree(user);
  const inCloud = !!cloud.active;
  const readOnly = inCloud && !canEdit(cloud.active?.role);
  const members = inCloud ? cloud.members : localMembers;
  const setMembers = inCloud ? cloud.setMembers : setLocalMembers;
  const [editingMember, setEditingMember] = useState<FamilyMember | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [relationFilter, setRelationFilter] = useState<Relation | 'all'>('all');
  const [showSplash, setShowSplash] = useState(true);
  const treeViewRef = useRef<HTMLDivElement>(null);
  const handleSplashFinished = useCallback(() => setShowSplash(false), []);

  // Filter members based on search and relation
  const filteredMembers = useFilteredMembers(members, searchQuery, relationFilter);

  // Load members from localStorage on mount, or use seed data
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.length > 0) {
          setLocalMembers(parsed);
          return;
        }
      } catch (error) {
        console.error('Failed to load family members:', error);
      }
    }
    // Load seed data if no existing data
    setLocalMembers(SEED_DATA);
  }, []);

  // Save members to localStorage whenever they change (skip initial empty state)
  useEffect(() => {
    if (localMembers.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localMembers));
    }
  }, [localMembers]);

  const handleAddMember = (memberData: Omit<FamilyMember, 'id'>) => {
    if (editingMember) {
      // Update existing member
      setMembers(members.map(m => 
        m.id === editingMember.id 
          ? { ...memberData, id: editingMember.id }
          : m
      ));
      setEditingMember(null);
    } else {
      // Add new member
      const newMember: FamilyMember = {
        ...memberData,
        id: Date.now().toString(),
      };
      setMembers([...members, newMember]);
    }
  };

  const handleEditMember = (member: FamilyMember) => {
    if (readOnly) { toast.error('لديك صلاحية المشاهدة فقط'); return; }
    setEditingMember(member);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMember = (id: string) => {
    if (readOnly) { toast.error('لديك صلاحية المشاهدة فقط'); return; }
    if (confirm('هل أنت متأكد من حذف هذا الفرد؟')) {
      setMembers(members.filter(m => m.id !== id));
      toast.success('تم حذف الفرد بنجاح');
    }
  };

  const handleCancelEdit = () => {
    setEditingMember(null);
  };

  const handleReorderMembers = (newMembers: FamilyMember[]) => {
    if (readOnly) return;
    setMembers(newMembers);
    toast.success('تم إعادة ترتيب الأفراد');
  };

  const handlePrint = () => {
    window.print();
    toast.success('جاري الطباعة...');
  };

  const handleShare = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default;
      if (treeViewRef.current) {
        const canvas = await html2canvas(treeViewRef.current, {
          backgroundColor: '#ffffff',
          scale: 2,
        });
        
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = 'family-tree.png';
            link.href = url;
            link.click();
            URL.revokeObjectURL(url);
            toast.success('تم تحميل صورة الشجرة');
          }
        });
      }
    } catch (error) {
      toast.error('حدث خطأ أثناء التصدير');
    }
  };

  return (
    <>
      {showSplash && <SplashScreen onFinished={handleSplashFinished} />}
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30" dir="rtl">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border/50 shadow-sm">
        <div className="container mx-auto px-3 sm:px-4 py-3 sm:py-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-primary via-accent to-secondary flex items-center justify-center shadow-lg shrink-0">
                <Users className="w-5 h-5 sm:w-7 sm:h-7 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-3xl font-bold bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent truncate">
                  شجرة العائلة
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground hidden sm:block">احفظ تاريخ عائلتك للأجيال القادمة</p>
              </div>
            </div>
            <div className="flex gap-1 sm:gap-2 print:hidden shrink-0">
              <ThemeToggle />
              <CloudSyncPanel cloud={cloud} localMembers={localMembers} />
              <DataExportImport members={members} onImport={setMembers} readOnly={readOnly} />
              <PosterExport members={members} />
              {members.length > 0 && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrint}
                    className="gap-1 sm:gap-2 hidden sm:flex"
                  >
                    <Printer className="w-4 h-4" />
                    <span className="hidden md:inline">طباعة</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleShare}
                    className="gap-1 sm:gap-2 hidden sm:flex"
                  >
                    <Share2 className="w-4 h-4" />
                    <span className="hidden md:inline">تصدير كصورة</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
          {/* Form Section */}
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-24">
              {inCloud && (
                <div className="mb-4 rounded-xl border border-border bg-card p-3 text-sm">
                  ☁️ <b>{cloud.active?.name}</b> — صلاحيتك: <b>{ROLE_LABEL[cloud.active!.role]}</b>
                  {readOnly && <p className="text-muted-foreground mt-1">يمكنك عرض الشجرة فقط، ولا يمكنك التعديل عليها.</p>}
                </div>
              )}
              {!readOnly && (
                <AddMemberForm 
                  onAddMember={handleAddMember}
                  editingMember={editingMember}
                  onCancelEdit={handleCancelEdit}
                  existingMembers={members}
                />
              )}
              
              {members.length > 0 && (
                <>
                  <FamilyStatistics members={members} />
                  <FamilyTimeline members={members} />
                </>
              )}
            </div>
          </div>

          {/* Tree Section */}
          <div className="lg:col-span-2" ref={treeViewRef}>
            {/* Search and Filter */}
            {members.length > 0 && (
              <SearchFilter
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                relationFilter={relationFilter}
                onRelationFilterChange={setRelationFilter}
              />
            )}

            {/* Filter Results Info */}
            {(searchQuery || relationFilter !== 'all') && (
              <div className="mb-4 text-sm text-muted-foreground text-center">
                تم العثور على <span className="font-bold text-primary">{filteredMembers.length}</span> من أصل {members.length} فرد
              </div>
            )}

            <Tabs defaultValue="visual" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-4 text-xs sm:text-sm">
                <TabsTrigger value="visual" className="gap-2">
                  <GitBranch className="w-4 h-4" />
                  عرض الشجرة
                </TabsTrigger>
                <TabsTrigger value="lineage" className="gap-2">
                  <Network className="w-4 h-4" />
                  شجرة النسب
                </TabsTrigger>
                <TabsTrigger value="cards" className="gap-2">
                  <LayoutGrid className="w-4 h-4" />
                  عرض البطاقات
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="visual">
                <FamilyTreeVisual
                  members={filteredMembers}
                  onEditMember={handleEditMember}
                  onDeleteMember={handleDeleteMember}
                  onReorderMembers={handleReorderMembers}
                />
              </TabsContent>

              <TabsContent value="lineage">
                <FamilyLineageTree
                  members={filteredMembers}
                  onEditMember={handleEditMember}
                  onDeleteMember={handleDeleteMember}
                />
              </TabsContent>
              
              <TabsContent value="cards">
                <FamilyTreeView
                  members={filteredMembers}
                  onEditMember={handleEditMember}
                  onDeleteMember={handleDeleteMember}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-16 py-8 border-t border-border/50 bg-card/30 backdrop-blur-sm">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-muted-foreground">
            {inCloud ? 'الشجرة محفوظة في السحابة ومتزامنة مع أفراد العائلة' : 'جميع البيانات محفوظة محلياً في متصفحك'}
          </p>
        </div>
      </footer>
    </div>
    </>
  );
};

export default Index;
