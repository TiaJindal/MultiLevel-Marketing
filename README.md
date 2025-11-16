# MLM Binary Tree Application

A Multilevel Marketing application with Binary Tree structure where each member can have one left and one right member.

## Features

- Member registration with sponsor code validation
- Binary tree structure (Left/Right positions)
- Automatic spill logic when positions are occupied
- Left and right downline count tracking
- Login system with authentication
- Profile view
- Downline member listing

## Installation

1. Install dependencies:
```
npm install
```

2. Initialize database:
```
npm run init-db
```

3. Start the application:
```
npm start
```

4. Open browser: http://localhost:3000

## Default Login

- Member Code: MLM001
- Password: admin123

## How It Works

1. New members register with a sponsor code and choose Left or Right position
2. If the position is occupied, the system automatically finds the next available slot (spill logic)
3. Each member's left_count and right_count are updated recursively up the tree
4. Members can view their profile and downline members after login
