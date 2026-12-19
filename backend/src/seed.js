require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const { pickAvatarColor } = require('./models/User');
const Post = require('./models/Post');

const SAMPLE_USERS = [
  { username: 'aarav_patel', email: 'aarav@taskplanet.demo', password: 'password123', bio: 'Building web apps & completing daily streaks on TaskPlanet.' },
  { username: 'priya_sharma', email: 'priya@taskplanet.demo', password: 'password123', bio: 'UI designer who loves clean feeds and creative challenges.' },
  { username: 'rohan_verma', email: 'rohan@taskplanet.demo', password: 'password123', bio: 'MERN stack learner | Sharing coding tips every day.' },
  { username: 'ananya_k', email: 'ananya@taskplanet.demo', password: 'password123', bio: 'Community enthusiast & coffee lover.' },
];

async function seedDatabase({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  const existingPosts = await Post.countDocuments();

  if (!force && (existingUsers > 0 || existingPosts > 0)) {
    console.log('Database already has data; skipping seed.');
    return { seeded: false };
  }

  if (force) {
    await Post.deleteMany({});
    await User.deleteMany({});
  }

  const users = [];
  for (const data of SAMPLE_USERS) {
    const user = await User.create({
      username: data.username,
      email: data.email,
      password: data.password,
      bio: data.bio,
      avatarColor: pickAvatarColor(data.username),
    });
    users.push(user);
  }

  const [aarav, priya, rohan, ananya] = users;
  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000);

  const samplePosts = [
    {
      author: priya._id,
      username: priya.username,
      authorAvatarColor: priya.avatarColor,
      text: 'Just explored the new TaskPlanet Social feed design! Love how clean the cards, instant likes, and mobile bottom bar feel. What feature should we build next?',
      image: 'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&w=1000&q=80',
      likes: [
        { user: aarav._id, username: aarav.username, createdAt: minsAgo(16) },
        { user: rohan._id, username: rohan.username, createdAt: minsAgo(12) },
        { user: ananya._id, username: ananya.username, createdAt: minsAgo(8) },
      ],
      comments: [
        {
          user: aarav._id,
          username: aarav.username,
          avatarColor: aarav.avatarColor,
          text: 'The blue-violet gradient + instant heart animation looks super smooth!',
          createdAt: minsAgo(14),
        },
        {
          user: rohan._id,
          username: rohan.username,
          avatarColor: rohan.avatarColor,
          text: 'Image upload + caption working cleanly too. Great work!',
          createdAt: minsAgo(9),
        },
      ],
      createdAt: minsAgo(25),
      updatedAt: minsAgo(8),
    },
    {
      author: aarav._id,
      username: aarav.username,
      authorAvatarColor: aarav.avatarColor,
      text: 'Quick tip for anyone deploying MERN apps on Render free tier: compress uploaded images on the client and keep only 2 clean MongoDB collections (users + posts) so reads stay blazing fast!',
      image: '',
      likes: [
        { user: priya._id, username: priya.username, createdAt: minsAgo(48) },
        { user: ananya._id, username: ananya.username, createdAt: minsAgo(36) },
      ],
      comments: [
        {
          user: ananya._id,
          username: ananya.username,
          avatarColor: ananya.avatarColor,
          text: 'So helpful! Saved me from losing images when the server restarts.',
          createdAt: minsAgo(32),
        },
      ],
      createdAt: minsAgo(65),
      updatedAt: minsAgo(32),
    },
    {
      author: rohan._id,
      username: rohan.username,
      authorAvatarColor: rohan.avatarColor,
      text: 'Late-night coding setup finally sorted. Pushing my React + Express social app live today!',
      image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80',
      likes: [
        { user: aarav._id, username: aarav.username, createdAt: minsAgo(110) },
        { user: priya._id, username: priya.username, createdAt: minsAgo(98) },
        { user: rohan._id, username: rohan.username, createdAt: minsAgo(95) },
      ],
      comments: [
        {
          user: priya._id,
          username: priya.username,
          avatarColor: priya.avatarColor,
          text: 'Clean desk energy! All the best for your deployment.',
          createdAt: minsAgo(90),
        },
      ],
      createdAt: minsAgo(140),
      updatedAt: minsAgo(90),
    },
    {
      author: ananya._id,
      username: ananya.username,
      authorAvatarColor: ananya.avatarColor,
      text: 'Evening walk after hitting today’s milestone. Small consistent wins every day make a huge difference.',
      image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1000&q=80',
      likes: [
        { user: priya._id, username: priya.username, createdAt: minsAgo(195) },
      ],
      comments: [],
      createdAt: minsAgo(230),
      updatedAt: minsAgo(195),
    },
    {
      author: priya._id,
      username: priya.username,
      authorAvatarColor: priya.avatarColor,
      text: 'Drop your favorite project idea below! We can like the best ones and build them this weekend.',
      image: '',
      likes: [
        { user: aarav._id, username: aarav.username, createdAt: minsAgo(310) },
        { user: rohan._id, username: rohan.username, createdAt: minsAgo(305) },
      ],
      comments: [
        {
          user: rohan._id,
          username: rohan.username,
          avatarColor: rohan.avatarColor,
          text: 'A daily streak tracker + mini quiz leaderboard!',
          createdAt: minsAgo(298),
        },
        {
          user: aarav._id,
          username: aarav.username,
          avatarColor: aarav.avatarColor,
          text: 'Voice note posts or polls inside the social feed would be awesome.',
          createdAt: minsAgo(280),
        },
      ],
      createdAt: minsAgo(360),
      updatedAt: minsAgo(280),
    },
  ];

  for (const postData of samplePosts) {
    await Post.create({
      ...postData,
      likesCount: postData.likes.length,
      commentsCount: postData.comments.length,
    });
  }

  console.log(`Seeded ${users.length} users and ${samplePosts.length} posts.`);
  return { seeded: true, users: users.length, posts: samplePosts.length };
}

if (require.main === module) {
  const connectDB = require('./config/db');
  connectDB()
    .then(() => seedDatabase({ force: process.argv.includes('--force') }))
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = seedDatabase;
