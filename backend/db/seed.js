const bcrypt = require('bcrypt');
const config = require('../config');

const SEED_USERS = [
  {
    user_id: 'admin',
    name: 'System Administrator',
    password_plain: 'admin123',
    role: config.ROLES.ADMIN
  },
  {
    user_id: 'librarian1',
    name: 'Chief Librarian',
    password_plain: 'lib123',
    role: config.ROLES.LIBRARIAN
  },
  {
    user_id: 'member1',
    name: 'Library Member',
    password_plain: 'mem123',
    role: config.ROLES.MEMBER
  }
];

const SEED_CATEGORIES = [
  'Education',
  'Entertainment',
  'Technology',
  'Sports',
  'Music'
];

const SEED_VIDEOS = [
  // Education (5 videos)
  {
    title: 'Foundations of Software Engineering',
    description: 'Comprehensive lecture covering SDLC models, requirements engineering, SRS documentation, and modular software design principles.',
    category: 'Education',
    genre: 'Lecture',
    language: 'English',
    director: 'Dr. Ananya Sharma',
    release_year: 2024,
    duration: '18:40',
    thumbnail: '/uploads/thumbnails/education-1.svg',
    file_path: '/uploads/videos/sample-edu.mp4',
    status: 'Available'
  },
  {
    title: 'Database Normalization and Indexing',
    description: 'Step-by-step walkthrough of 1NF, 2NF, 3NF, BCNF, and how B-tree indexes accelerate relational query execution.',
    category: 'Education',
    genre: 'Tutorial',
    language: 'English',
    director: 'Prof. Vikram Patel',
    release_year: 2023,
    duration: '24:15',
    thumbnail: '/uploads/thumbnails/education-2.svg',
    file_path: '/uploads/videos/sample-edu.mp4',
    status: 'Issued'
  },
  {
    title: 'Linear Algebra Visualized',
    description: 'Geometric intuition behind vectors, matrices, eigenvalues, and transformations for computer science students.',
    category: 'Education',
    genre: 'Mathematics',
    language: 'English',
    director: 'Dr. Elena Vance',
    release_year: 2022,
    duration: '31:10',
    thumbnail: '/uploads/thumbnails/education-3.svg',
    file_path: '/uploads/videos/sample-edu.mp4',
    status: 'Available'
  },
  {
    title: 'World History: The Printing Press',
    description: 'Documentary examining how movable type transformed literacy, science, and global communication.',
    category: 'Education',
    genre: 'Documentary',
    language: 'French',
    director: 'Claire Dubois',
    release_year: 2021,
    duration: '42:00',
    thumbnail: '/uploads/thumbnails/education-4.svg',
    file_path: '/uploads/videos/sample-edu.mp4',
    status: 'Reserved'
  },
  {
    title: 'Missing Lecture Archive (File Not Found Demo)',
    description: 'Test record whose referenced MP4 file is intentionally absent on disk to demonstrate the Video File Not Found error case.',
    category: 'Education',
    genre: 'Lecture',
    language: 'English',
    director: 'VLMS QA Lab',
    release_year: 2024,
    duration: '05:00',
    thumbnail: '/uploads/thumbnails/education-5.svg',
    file_path: '/uploads/videos/missing-lecture.mp4',
    status: 'Available'
  },

  // Technology (5 videos)
  {
    title: 'Node.js & Express Architecture',
    description: 'Practical guide to building layered REST APIs with Express middleware, routing, and parameterized SQLite persistence.',
    category: 'Technology',
    genre: 'Programming',
    language: 'English',
    director: 'Arjun Mehta',
    release_year: 2024,
    duration: '22:30',
    thumbnail: '/uploads/thumbnails/technology-1.svg',
    file_path: '/uploads/videos/sample-tech.mp4',
    status: 'Available'
  },
  {
    title: 'Introduction to Neural Networks',
    description: 'Understanding perceptrons, activation functions, backpropagation, and gradient descent from scratch.',
    category: 'Technology',
    genre: 'AI & ML',
    language: 'English',
    director: 'Dr. Sophia Chen',
    release_year: 2023,
    duration: '29:50',
    thumbnail: '/uploads/thumbnails/technology-2.svg',
    file_path: '/uploads/videos/sample-tech.mp4',
    status: 'Available'
  },
  {
    title: 'Modern Cybersecurity Essentials',
    description: 'Covers password hashing with bcrypt, session management, SQL injection prevention, and role-based access control.',
    category: 'Technology',
    genre: 'Security',
    language: 'German',
    director: 'Lukas Weber',
    release_year: 2024,
    duration: '19:45',
    thumbnail: '/uploads/thumbnails/technology-3.svg',
    file_path: '/uploads/videos/sample-tech.mp4',
    status: 'Issued'
  },
  {
    title: 'Cloud Containers & Microservices',
    description: 'Deploying isolated services, container networking, and automated health checks for scalable web systems.',
    category: 'Technology',
    genre: 'DevOps',
    language: 'English',
    director: 'Marcus Reid',
    release_year: 2022,
    duration: '27:05',
    thumbnail: '/uploads/thumbnails/technology-4.svg',
    file_path: '/uploads/videos/sample-tech.mp4',
    status: 'Reserved'
  },
  {
    title: 'Legacy AVI Codec Showcase (Unsupported Format Demo)',
    description: 'Test record using an unsupported .avi container format to demonstrate the Unsupported Video Format error case.',
    category: 'Technology',
    genre: 'Systems',
    language: 'English',
    director: 'VLMS QA Lab',
    release_year: 2019,
    duration: '04:20',
    thumbnail: '/uploads/thumbnails/technology-5.svg',
    file_path: '/uploads/videos/legacy-archive.avi',
    status: 'Available'
  },

  // Entertainment (5 videos)
  {
    title: 'Starlight Over Horizon',
    description: 'An atmospheric sci-fi short film following a deep-space cartographer charting an uncharted nebula.',
    category: 'Entertainment',
    genre: 'Sci-Fi',
    language: 'English',
    director: 'Nolan Mercer',
    release_year: 2023,
    duration: '14:25',
    thumbnail: '/uploads/thumbnails/entertainment-1.svg',
    file_path: '/uploads/videos/sample-tech.mp4',
    status: 'Available'
  },
  {
    title: 'The Midnight Express Mystery',
    description: 'Classic whodunit set aboard a snowbound mountain train where every passenger hides a secret.',
    category: 'Entertainment',
    genre: 'Mystery',
    language: 'English',
    director: 'Priya Kapoor',
    release_year: 2021,
    duration: '52:10',
    thumbnail: '/uploads/thumbnails/entertainment-2.svg',
    file_path: '/uploads/videos/sample-edu.mp4',
    status: 'Issued'
  },
  {
    title: 'Monsoon Chronicles',
    description: 'Heartwarming drama capturing life, resilience, and friendship in a coastal town during the rainy season.',
    category: 'Entertainment',
    genre: 'Drama',
    language: 'Hindi',
    director: 'Rohan Kulkarni',
    release_year: 2022,
    duration: '48:35',
    thumbnail: '/uploads/thumbnails/entertainment-3.svg',
    file_path: '/uploads/videos/sample-edu.mp4',
    status: 'Available'
  },
  {
    title: 'Paper Planes and Origami',
    description: 'Animated short story about a young inventor who builds wings from folded blueprints.',
    category: 'Entertainment',
    genre: 'Animation',
    language: 'Japanese',
    director: 'Kenji Sato',
    release_year: 2020,
    duration: '11:50',
    thumbnail: '/uploads/thumbnails/entertainment-4.svg',
    file_path: '/uploads/videos/sample-music.mp4',
    status: 'Reserved'
  },
  {
    title: 'Corrupted Stream Test (Playback Failed Demo)',
    description: 'Test record pointing to a malformed MP4 stream to demonstrate the Video Playback Failed error case.',
    category: 'Entertainment',
    genre: 'Drama',
    language: 'English',
    director: 'VLMS QA Lab',
    release_year: 2024,
    duration: '03:15',
    thumbnail: '/uploads/thumbnails/entertainment-5.svg',
    file_path: '/uploads/videos/corrupted-stream.mp4',
    status: 'Available'
  },

  // Sports (4 videos)
  {
    title: 'Championship Athletics Highlights',
    description: 'Exciting sprint finals, relay handoffs, and photo-finish moments from the inter-university track meet.',
    category: 'Sports',
    genre: 'Athletics',
    language: 'English',
    director: 'Devon Brooks',
    release_year: 2024,
    duration: '16:00',
    thumbnail: '/uploads/thumbnails/sports-1.svg',
    file_path: '/uploads/videos/sample-sports.mp4',
    status: 'Available'
  },
  {
    title: 'Tactical Football Breakdown',
    description: 'Analysis of high-pressing formations, counter-attacks, and midfield spatial control in modern football.',
    category: 'Sports',
    genre: 'Football',
    language: 'Spanish',
    director: 'Carlos Mendez',
    release_year: 2023,
    duration: '21:30',
    thumbnail: '/uploads/thumbnails/sports-2.svg',
    file_path: '/uploads/videos/sample-sports.mp4',
    status: 'Issued'
  },
  {
    title: 'Cricket Spin Bowling Masterclass',
    description: 'Slow-motion biomechanics study of wrist spin, flight variation, and crease positioning.',
    category: 'Sports',
    genre: 'Cricket',
    language: 'Hindi',
    director: 'Suresh Iyer',
    release_year: 2022,
    duration: '26:40',
    thumbnail: '/uploads/thumbnails/sports-3.svg',
    file_path: '/uploads/videos/sample-sports.mp4',
    status: 'Available'
  },
  {
    title: 'Alpine Cycling Endurance',
    description: 'Documentary following mountain stage cyclists conquering steep gradients and rapid descents.',
    category: 'Sports',
    genre: 'Cycling',
    language: 'French',
    director: 'Luc Moreau',
    release_year: 2021,
    duration: '34:20',
    thumbnail: '/uploads/thumbnails/sports-4.svg',
    file_path: '/uploads/videos/sample-sports.mp4',
    status: 'Reserved'
  },

  // Music (3 videos -> total 22 videos across all 5 categories)
  {
    title: 'Acoustic Guitar Fingerpicking Session',
    description: 'Intimate studio performance demonstrating alternating basslines, harmonics, and percussive acoustic techniques.',
    category: 'Music',
    genre: 'Acoustic',
    language: 'English',
    director: 'Maya Lin',
    release_year: 2024,
    duration: '15:10',
    thumbnail: '/uploads/thumbnails/music-1.svg',
    file_path: '/uploads/videos/sample-music.mp4',
    status: 'Available'
  },
  {
    title: 'Symphony Orchestra Live Rehearsal',
    description: 'Behind-the-scenes rehearsal of brass, strings, and woodwinds preparing for the autumn concert.',
    category: 'Music',
    genre: 'Classical',
    language: 'German',
    director: 'Hans Richter',
    release_year: 2022,
    duration: '38:55',
    thumbnail: '/uploads/thumbnails/music-2.svg',
    file_path: '/uploads/videos/sample-music.mp4',
    status: 'Issued'
  },
  {
    title: 'Raga and Rhythm Fusion',
    description: 'Contemporary instrumental fusion blending classical sitar melodies with modern jazz percussion.',
    category: 'Music',
    genre: 'Fusion',
    language: 'Hindi',
    director: 'Aarav Sen',
    release_year: 2023,
    duration: '20:05',
    thumbnail: '/uploads/thumbnails/music-3.svg',
    file_path: '/uploads/videos/sample-music.mp4',
    status: 'Available'
  }
];

/**
 * Seeds users, categories, and sample videos idempotently inside a transaction.
 */
function seedDatabase(db) {
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (user_id, name, password_hash, role, failed_attempts, is_blocked)
    VALUES (@user_id, @name, @password_hash, @role, 0, 0)
  `);

  const insertCategory = db.prepare(`
    INSERT OR IGNORE INTO categories (name) VALUES (?)
  `);

  const getCategoryByName = db.prepare(`
    SELECT category_id FROM categories WHERE name = ?
  `);

  const insertVideo = db.prepare(`
    INSERT OR IGNORE INTO videos (
      title, description, category_id, genre, language,
      director, release_year, duration, thumbnail, file_path, status
    ) VALUES (
      @title, @description, @category_id, @genre, @language,
      @director, @release_year, @duration, @thumbnail, @file_path, @status
    )
  `);

  const runSeed = db.transaction(() => {
    for (const user of SEED_USERS) {
      const password_hash = bcrypt.hashSync(user.password_plain, config.BCRYPT_SALT_ROUNDS);
      insertUser.run({
        user_id: user.user_id,
        name: user.name,
        password_hash,
        role: user.role
      });
    }

    for (const categoryName of SEED_CATEGORIES) {
      insertCategory.run(categoryName);
    }

    for (const video of SEED_VIDEOS) {
      const categoryRow = getCategoryByName.get(video.category);
      if (!categoryRow) {
        continue;
      }
      insertVideo.run({
        title: video.title,
        description: video.description,
        category_id: categoryRow.category_id,
        genre: video.genre,
        language: video.language,
        director: video.director,
        release_year: video.release_year,
        duration: video.duration,
        thumbnail: video.thumbnail,
        file_path: video.file_path,
        status: video.status
      });
    }
  });

  runSeed();
}

// Allow direct execution via `npm run seed`
if (require.main === module) {
  const { getDatabase, closeDatabase } = require('./database');
  try {
    const db = getDatabase();
    seedDatabase(db);
    console.log('VLMS database seeded successfully.');
  } catch (err) {
    console.error('Failed to seed VLMS database:', err.message);
    process.exitCode = 1;
  } finally {
    closeDatabase();
  }
}

module.exports = {
  seedDatabase,
  SEED_USERS,
  SEED_CATEGORIES,
  SEED_VIDEOS
};
