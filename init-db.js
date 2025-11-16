const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

const db = new sqlite3.Database('mlm.db');

db.serialize(() => {
  // Create members table
  db.run(`
    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_code TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      mobile TEXT NOT NULL,
      password TEXT NOT NULL,
      sponsor_code TEXT,
      position TEXT,
      left_member TEXT,
      right_member TEXT,
      left_count INTEGER DEFAULT 0,
      right_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create root member (admin)
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.run(`
    INSERT OR IGNORE INTO members (member_code, name, email, mobile, password, sponsor_code, position)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, ['MLM001', 'Admin', 'admin@mlm.com', '1234567890', hashedPassword, null, null], (err) => {
    if (err) {
      console.error('Error:', err);
    } else {
      console.log('Database initialized successfully!');
      console.log('Root member created: MLM001 / admin123');
    }
    db.close();
  });
});
