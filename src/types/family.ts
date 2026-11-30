export type Gender = 'male' | 'female' | 'other';
export type Relation = 
  | 'father' | 'mother' | 'son' | 'daughter' | 'spouse' | 'sibling' | 'self'
  | 'grandfather' | 'grandmother' | 'grandson' | 'granddaughter'
  | 'uncle' | 'aunt' | 'nephew' | 'niece' | 'cousin';

export type EventType = 
  | 'marriage' | 'graduation' | 'birth' | 'death' | 'job' 
  | 'retirement' | 'award' | 'travel' | 'other';

export interface FamilyEvent {
  id: string;
  type: EventType;
  title: string;
  date?: string;
  description?: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  birthDate?: string;
  deathDate?: string;
  gender: Gender;
  relation: Relation;
  fatherId?: string;
  motherId?: string;
  spouseId?: string;
  photo?: string;
  notes?: string;
  events?: FamilyEvent[];
}
