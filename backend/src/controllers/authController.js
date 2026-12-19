const User = require('../models/User');
const { pickAvatarColor } = require('../models/User');
const { generateToken } = require('../middleware/auth');

function deriveUsernameFromEmail(email) {
  const localPart = String(email || '').split('@')[0] || 'user';
  const cleaned = localPart.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24);
  return cleaned.length >= 2 ? cleaned : `user_${cleaned || 'member'}`;
}

async function signup(req, res) {
  try {
    const rawEmail = String(req.body.email || '').trim().toLowerCase();
    const rawPassword = String(req.body.password || '');
    const rawUsername = String(req.body.username || '').trim();

    if (!rawEmail || !rawPassword) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(rawEmail)) {
      return res.status(400).json({
        message: 'Please provide a valid email address.',
      });
    }

    if (rawPassword.length < 6) {
      return res.status(400).json({
        message: 'Password must be at least 6 characters long.',
      });
    }

    const existingEmail = await User.findOne({ email: rawEmail });
    if (existingEmail) {
      return res.status(409).json({
        message: 'An account with this email already exists. Please log in.',
      });
    }

    let username = rawUsername || deriveUsernameFromEmail(rawEmail);
    if (username.length < 2 || username.length > 30) {
      return res.status(400).json({
        message: 'Username must be between 2 and 30 characters.',
      });
    }

    // Check case-insensitive username collision
    const existingUsername = await User.findOne({ username }).collation({
      locale: 'en',
      strength: 2,
    });
    if (existingUsername) {
      if (rawUsername) {
        return res.status(409).json({
          message: 'That username is already taken. Please choose another one.',
        });
      }
      // If derived automatically from email, append short suffix
      username = `${username.slice(0, 24)}${Math.floor(100 + Math.random() * 900)}`;
    }

    const user = await User.create({
      username,
      email: rawEmail,
      password: rawPassword,
      avatarColor: pickAvatarColor(username),
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      message: 'Account created successfully!',
      token,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0] || 'field';
      return res.status(409).json({
        message: `That ${field} is already registered.`,
      });
    }
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({
        message: firstError ? firstError.message : 'Invalid signup details.',
      });
    }
    console.error('Signup error:', error);
    return res.status(500).json({
      message: 'Could not create account. Please try again.',
    });
  }
}

async function login(req, res) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      message: 'Logged in successfully!',
      token,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      message: 'Could not log in. Please try again.',
    });
  }
}

async function getMe(req, res) {
  return res.status(200).json({
    user: req.user.toPublicJSON(),
  });
}

async function updateProfile(req, res) {
  try {
    const bio = String(req.body.bio ?? '').trim();
    if (bio.length > 160) {
      return res.status(400).json({
        message: 'Bio cannot exceed 160 characters.',
      });
    }

    req.user.bio = bio;
    await req.user.save();

    return res.status(200).json({
      message: 'Profile updated.',
      user: req.user.toPublicJSON(),
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({
      message: 'Could not update profile.',
    });
  }
}

module.exports = { signup, login, getMe, updateProfile };
