const mongoose = require('mongoose');

const likeSubSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const commentSubSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    avatarColor: {
      type: String,
      default: '#2563EB',
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      maxlength: [500, 'Comment cannot exceed 500 characters'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
      trim: true,
    },
    authorAvatarColor: {
      type: String,
      default: '#2563EB',
    },
    text: {
      type: String,
      default: '',
      trim: true,
      maxlength: [2000, 'Post text cannot exceed 2000 characters'],
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    likes: {
      type: [likeSubSchema],
      default: [],
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    comments: {
      type: [commentSubSchema],
      default: [],
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    collection: 'posts',
    timestamps: true,
  }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ likesCount: -1, createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });

postSchema.pre('validate', function (next) {
  const hasText = typeof this.text === 'string' && this.text.trim().length > 0;
  const hasImage = typeof this.image === 'string' && this.image.trim().length > 0;

  if (!hasText && !hasImage) {
    this.invalidate('text', 'A post must contain either text, an image, or both.');
  }
  next();
});

module.exports = mongoose.model('Post', postSchema);
