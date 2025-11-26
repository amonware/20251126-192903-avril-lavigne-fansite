const express = require('express');
const mysql = require('mysql2/promise');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const port = 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Database connection
const dbConfig = {
  host: process.env.DB_HOST || 'db',
  user: process.env.DB_USER || 'appuser',
  password: process.env.DB_PASSWORD || 'apppass',
  database: process.env.DB_NAME || 'appdb'
};

// Initialize database
async function initDB() {
  try {
    const connection = await mysql.createConnection(dbConfig);
    
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS posts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        author VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    console.log('Database initialized');
    await connection.end();
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

// Routes
app.get('/', (req, res) => {
  res.render('index');
});

app.get('/board', async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [posts] = await connection.execute(
      'SELECT * FROM posts ORDER BY created_at DESC'
    );
    await connection.end();
    res.render('board', { posts });
  } catch (error) {
    console.error('Error fetching posts:', error);
    res.render('board', { posts: [] });
  }
});

app.get('/write', (req, res) => {
  res.render('write');
});

app.post('/write', async (req, res) => {
  const { title, content, author } = req.body;
  
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute(
      'INSERT INTO posts (title, content, author) VALUES (?, ?, ?)',
      [title, content, author]
    );
    await connection.end();
    res.redirect('/board');
  } catch (error) {
    console.error('Error creating post:', error);
    res.redirect('/write');
  }
});

app.get('/post/:id', async (req, res) => {
  const postId = req.params.id;
  
  try {
    const connection = await mysql.createConnection(dbConfig);
    const [posts] = await connection.execute(
      'SELECT * FROM posts WHERE id = ?',
      [postId]
    );
    await connection.end();
    
    if (posts.length > 0) {
      res.render('post', { post: posts[0] });
    } else {
      res.redirect('/board');
    }
  } catch (error) {
    console.error('Error fetching post:', error);
    res.redirect('/board');
  }
});

// Start server
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  initDB();
});