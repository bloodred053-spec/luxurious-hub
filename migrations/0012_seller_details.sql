CREATE TABLE IF NOT EXISTS seller_details(
  seller_id INTEGER PRIMARY KEY REFERENCES sellers(id) ON DELETE CASCADE,
  account_name TEXT DEFAULT '', account_number TEXT DEFAULT '', ifsc TEXT DEFAULT '', upi TEXT DEFAULT '',
  updated_at TEXT NOT NULL
);
