CREATE TABLE IF NOT EXISTS search_misses (
  query_type TEXT NOT NULL CHECK (query_type IN ('catalog', 'other')),
  query_key TEXT NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0 CHECK (result_count = 0),
  miss_count INTEGER NOT NULL CHECK (miss_count > 0),
  last_seen_date TEXT NOT NULL,
  PRIMARY KEY (query_type, query_key),
  CHECK (query_type <> 'other' OR query_key = '')
);
