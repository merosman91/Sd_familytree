import { useMemo } from "react";
import { FamilyMember, Relation } from "@/types/family";

export const useFilteredMembers = (
  members: FamilyMember[],
  searchQuery: string,
  relationFilter: Relation | 'all'
) => {
  return useMemo(() => {
    let filtered = members;

    // Filter by search query (name)
    if (searchQuery.trim()) {
      const query = searchQuery.trim().toLowerCase();
      filtered = filtered.filter((member) =>
        member.name.toLowerCase().includes(query)
      );
    }

    // Filter by relation
    if (relationFilter !== 'all') {
      filtered = filtered.filter((member) => member.relation === relationFilter);
    }

    return filtered;
  }, [members, searchQuery, relationFilter]);
};
