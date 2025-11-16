const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const db = new sqlite3.Database('mlm.db');

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: 'mlm-secret-key',
  resave: false,
  saveUninitialized: false
}));

// Middleware to check authentication
const isAuthenticated = (req, res, next) => {
  if (req.session.userId) {
    next();
  } else {
    res.redirect('/login');
  }
};

// Home page
app.get('/', (req, res) => {
  res.redirect('/login');
});

// Login page
app.get('/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/login', (req, res) => {
  const { member_code, password } = req.body;
  db.get('SELECT * FROM members WHERE member_code = ?', [member_code], (err, member) => {
    if (err || !member || !bcrypt.compareSync(password, member.password)) {
      res.render('login', { error: 'Invalid credentials' });
    } else {
      req.session.userId = member.id;
      req.session.memberCode = member.member_code;
      res.redirect('/dashboard');
    }
  });
});

// Registration page
app.get('/register', (req, res) => {
  res.render('register', { error: null, success: null });
});

app.post('/register', (req, res) => {
  const { name, email, mobile, sponsor_code, position, password } = req.body;
  
  db.get('SELECT * FROM members WHERE member_code = ?', [sponsor_code], (err, sponsor) => {
    if (err || !sponsor) {
      return res.render('register', { error: 'Invalid Sponsor Code', success: null });
    }
    
    findAvailablePosition(sponsor, position, (finalSponsor) => {
      db.get('SELECT member_code FROM members ORDER BY id DESC LIMIT 1', [], (err, lastMember) => {
        const lastNum = parseInt(lastMember.member_code.replace('MLM', ''));
        const newMemberCode = `MLM${String(lastNum + 1).padStart(3, '0')}`;
        const hashedPassword = bcrypt.hashSync(password, 10);
        
        db.run(`
          INSERT INTO members (member_code, name, email, mobile, password, sponsor_code, position)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [newMemberCode, name, email, mobile, hashedPassword, finalSponsor.member_code, position], (err) => {
          if (err) {
            return res.render('register', { error: err.message, success: null });
          }
          
          const updateField = position === 'Left' ? 'left_member' : 'right_member';
          db.run(`UPDATE members SET ${updateField} = ? WHERE member_code = ?`, 
            [newMemberCode, finalSponsor.member_code], () => {
            updateCounts(finalSponsor.member_code, position, () => {
              res.render('register', { 
                error: null, 
                success: `Registration successful! Your Member Code is: ${newMemberCode}` 
              });
            });
          });
        });
      });
    });
  });
});

// Dashboard
app.get('/dashboard', isAuthenticated, (req, res) => {
  db.get('SELECT * FROM members WHERE id = ?', [req.session.userId], (err, member) => {
    res.render('dashboard', { member });
  });
});

// Profile
app.get('/profile', isAuthenticated, (req, res) => {
  db.get('SELECT * FROM members WHERE id = ?', [req.session.userId], (err, member) => {
    res.render('profile', { member });
  });
});

// Downline view
app.get('/downline', isAuthenticated, (req, res) => {
  db.get('SELECT * FROM members WHERE id = ?', [req.session.userId], (err, member) => {
    getDownlineMembers(member.left_member, (leftMembers) => {
      getDownlineMembers(member.right_member, (rightMembers) => {
        res.render('downline', { member, leftMembers, rightMembers });
      });
    });
  });
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

// Helper: Find available position with spill logic
function findAvailablePosition(sponsor, position, callback) {
  const field = position === 'Left' ? 'left_member' : 'right_member';
  
  if (!sponsor[field]) {
    return callback(sponsor);
  }
  
  db.get('SELECT * FROM members WHERE member_code = ?', [sponsor[field]], (err, childMember) => {
    if (childMember) {
      findAvailablePosition(childMember, position, callback);
    } else {
      callback(sponsor);
    }
  });
}

// Helper: Update counts recursively
function updateCounts(sponsorCode, position, callback) {
  if (!sponsorCode) return callback();
  
  const countField = position === 'Left' ? 'left_count' : 'right_count';
  db.run(`UPDATE members SET ${countField} = ${countField} + 1 WHERE member_code = ?`, 
    [sponsorCode], () => {
    db.get('SELECT sponsor_code, position FROM members WHERE member_code = ?', [sponsorCode], (err, sponsor) => {
      if (sponsor && sponsor.sponsor_code) {
        updateCounts(sponsor.sponsor_code, sponsor.position, callback);
      } else {
        callback();
      }
    });
  });
}

// Helper: Get all downline members
function getDownlineMembers(memberCode, callback) {
  if (!memberCode) return callback([]);
  
  const members = [];
  const queue = [memberCode];
  
  const processQueue = () => {
    if (queue.length === 0) {
      return callback(members);
    }
    
    const code = queue.shift();
    db.get('SELECT * FROM members WHERE member_code = ?', [code], (err, member) => {
      if (member) {
        members.push(member);
        if (member.left_member) queue.push(member.left_member);
        if (member.right_member) queue.push(member.right_member);
      }
      processQueue();
    });
  };
  
  processQueue();
}

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`MLM Application running on http://localhost:${PORT}`);
});
