CREATE TABLE saved_characters (
  owner_id TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  revision TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner_id, id)
);
--> statement-breakpoint
CREATE TABLE character_chunks (
  owner_id TEXT NOT NULL,
  character_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  content TEXT NOT NULL,
  PRIMARY KEY (owner_id, character_id, position),
  FOREIGN KEY (owner_id, character_id) REFERENCES saved_characters(owner_id, id)
);
