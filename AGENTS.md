# Agent rules

- Cloud trees store the full members array as JSON in `family_trees.data`, with access via `tree_members` roles enforced by RLS; why: keeps the existing local data model unchanged.
- Invites are accepted only through the `accept_tree_invite` security-definer RPC; why: users cannot insert their own memberships.
- GEDCOM conversion is isolated in a tested utility using read-gedcom for parsing and GEDCOM 5.5.1 UTF-8 for export; why: preserves the internal JSON model and standard ancestry links while keeping file parsing out of the UI.
