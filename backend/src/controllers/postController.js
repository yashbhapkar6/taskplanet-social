const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');

const DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_DATA_LENGTH = 6 * 1024 * 1024; // ~4.5 MB binary image

function validateImageInput(rawImage) {
  const image = String(rawImage || '').trim();
  if (!image) {
    return { valid: true, value: '' };
  }

  if (DATA_IMAGE_REGEX.test(image)) {
    if (image.length > MAX_IMAGE_DATA_LENGTH) {
      return {
        valid: false,
        message: 'Image is too large. Please choose an image under 4 MB.',
      };
    }
    return { valid: true, value: image };
  }

  try {
    const parsed = new URL(image);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        valid: false,
        message: 'Image URL must start with http:// or https://.',
      };
    }
    if (image.length > 2048) {
      return { valid: false, message: 'Image URL is too long.' };
    }
    return { valid: true, value: image };
  } catch (_err) {
    return {
      valid: false,
      message: 'Please provide a valid image file or http(s) image URL.',
    };
  }
}

function serializePost(postDoc) {
  const p = postDoc.toObject ? postDoc.toObject() : postDoc;
  const likes = Array.isArray(p.likes) ? p.likes : [];
  const comments = Array.isArray(p.comments) ? p.comments : [];

  return {
    id: String(p._id),
    authorId: String(p.author),
    username: p.username,
    authorAvatarColor: p.authorAvatarColor || '#2563EB',
    text: p.text || '',
    image: p.image || '',
    likes: likes.map((like) => ({
      userId: String(like.user),
      username: like.username,
      createdAt: like.createdAt,
    })),
    likedUsernames: likes.map((like) => like.username),
    likesCount: likes.length,
    comments: comments.map((comment) => ({
      id: String(comment._id),
      userId: String(comment.user),
      username: comment.username,
      avatarColor: comment.avatarColor || '#2563EB',
      text: comment.text,
      createdAt: comment.createdAt,
    })),
    commentsCount: comments.length,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function buildCommunityStats() {
  const [totalUsers, aggregateResult, topContributors, recentPostsForActivity] =
    await Promise.all([
      User.countDocuments(),
      Post.aggregate([
        {
          $group: {
            _id: null,
            totalPosts: { $sum: 1 },
            totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
            totalComments: { $sum: { $size: { $ifNull: ['$comments', []] } } },
          },
        },
      ]),
      Post.aggregate([
        {
          $group: {
            _id: '$author',
            username: { $first: '$username' },
            avatarColor: { $first: '$authorAvatarColor' },
            postsCount: { $sum: 1 },
            likesReceived: { $sum: { $size: { $ifNull: ['$likes', []] } } },
            commentsReceived: {
              $sum: { $size: { $ifNull: ['$comments', []] } },
            },
          },
        },
        {
          $addFields: {
            score: {
              $add: [
                { $multiply: ['$postsCount', 10] },
                { $multiply: ['$likesReceived', 3] },
                { $multiply: ['$commentsReceived', 2] },
              ],
            },
          },
        },
        { $sort: { score: -1, likesReceived: -1 } },
        { $limit: 5 },
      ]),
      Post.find({})
        .sort({ updatedAt: -1 })
        .limit(12)
        .select('username likes comments text createdAt updatedAt')
        .lean(),
    ]);

  const totals = aggregateResult[0] || {
    totalPosts: 0,
    totalLikes: 0,
    totalComments: 0,
  };

  // Build lightweight activity feed solely from the posts collection
  const activity = [];
  for (const post of recentPostsForActivity) {
    const snippet = post.text ? post.text.slice(0, 42) : 'an image post';
    if (Array.isArray(post.likes)) {
      for (const like of post.likes.slice(-3)) {
        activity.push({
          type: 'like',
          id: `like-${post._id}-${like.user}`,
          postId: String(post._id),
          username: like.username,
          targetUsername: post.username,
          snippet,
          createdAt: like.createdAt || post.updatedAt,
        });
      }
    }
    if (Array.isArray(post.comments)) {
      for (const comment of post.comments.slice(-3)) {
        activity.push({
          type: 'comment',
          id: `comment-${comment._id}`,
          postId: String(post._id),
          username: comment.username,
          targetUsername: post.username,
          snippet: comment.text.slice(0, 48),
          createdAt: comment.createdAt || post.updatedAt,
        });
      }
    }
  }

  activity.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return {
    totalUsers,
    totalPosts: totals.totalPosts,
    totalLikes: totals.totalLikes,
    totalComments: totals.totalComments,
    topContributors: topContributors.map((item) => ({
      id: String(item._id),
      username: item.username,
      avatarColor: item.avatarColor || '#2563EB',
      postsCount: item.postsCount,
      likesReceived: item.likesReceived,
      score: item.score,
    })),
    recentActivity: activity.slice(0, 8),
  };
}

async function getPosts(req, res) {
  try {
    const filter = String(req.query.filter || 'all').toLowerCase();
    const search = String(req.query.search || '').trim();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const query = {};
    let sort = { createdAt: -1 };

    if (filter === 'trending') {
      sort = { likesCount: -1, commentsCount: -1, createdAt: -1 };
    } else if (filter === 'images') {
      query.image = { $ne: '' };
    } else if (filter === 'my') {
      if (!req.user) {
        return res.status(401).json({
          message: 'Please log in to view your posts.',
        });
      }
      query.author = req.user._id;
    }

    if (search) {
      const safe = escapeRegex(search);
      query.$or = [
        { text: { $regex: safe, $options: 'i' } },
        { username: { $regex: safe, $options: 'i' } },
        { 'comments.text': { $regex: safe, $options: 'i' } },
      ];
    }

    const [posts, total, stats] = await Promise.all([
      Post.find(query).sort(sort).skip(skip).limit(limit).lean(),
      Post.countDocuments(query),
      buildCommunityStats(),
    ]);

    return res.status(200).json({
      posts: posts.map(serializePost),
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      stats,
    });
  } catch (error) {
    console.error('Get posts error:', error);
    return res.status(500).json({
      message: 'Failed to load feed posts.',
    });
  }
}

async function getPostById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id).lean();
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    return res.status(200).json({ post: serializePost(post) });
  } catch (error) {
    console.error('Get post error:', error);
    return res.status(500).json({ message: 'Failed to load post.' });
  }
}

async function createPost(req, res) {
  try {
    const text = String(req.body.text || '').trim();
    const imageCheck = validateImageInput(req.body.image);

    if (!imageCheck.valid) {
      return res.status(400).json({ message: imageCheck.message });
    }

    const image = imageCheck.value;

    if (!text && !image) {
      return res.status(400).json({
        message: 'Please write some text or add an image before posting.',
      });
    }

    if (text.length > 2000) {
      return res.status(400).json({
        message: 'Post text cannot exceed 2000 characters.',
      });
    }

    const post = await Post.create({
      author: req.user._id,
      username: req.user.username,
      authorAvatarColor: req.user.avatarColor || '#2563EB',
      text,
      image,
      likes: [],
      likesCount: 0,
      comments: [],
      commentsCount: 0,
    });

    return res.status(201).json({
      message: 'Post published!',
      post: serializePost(post),
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({
        message: firstError ? firstError.message : 'Invalid post data.',
      });
    }
    console.error('Create post error:', error);
    return res.status(500).json({
      message: 'Could not publish post. Please try again.',
    });
  }
}

async function deletePost(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    if (String(post.author) !== String(req.user._id)) {
      return res.status(403).json({
        message: 'You can only delete your own posts.',
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      message: 'Post deleted.',
      deletedId: id,
    });
  } catch (error) {
    console.error('Delete post error:', error);
    return res.status(500).json({ message: 'Could not delete post.' });
  }
}

async function toggleLike(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const userId = req.user._id;
    const username = req.user.username;

    // Atomic unlike if user already liked this post
    let updatedPost = await Post.findOneAndUpdate(
      { _id: id, 'likes.user': userId },
      {
        $pull: { likes: { user: userId } },
        $inc: { likesCount: -1 },
      },
      { new: true }
    );

    let liked = false;

    if (!updatedPost) {
      // Atomic like if user hasn't liked it yet
      updatedPost = await Post.findOneAndUpdate(
        { _id: id, 'likes.user': { $ne: userId } },
        {
          $push: {
            likes: {
              user: userId,
              username,
              createdAt: new Date(),
            },
          },
          $inc: { likesCount: 1 },
        },
        { new: true }
      );
      liked = true;
    }

    if (!updatedPost) {
      const exists = await Post.exists({ _id: id });
      if (!exists) {
        return res.status(404).json({ message: 'Post not found.' });
      }
      // Edge case fallback: refetch current state
      updatedPost = await Post.findById(id);
      liked = updatedPost.likes.some((l) => String(l.user) === String(userId));
    }

    // Keep denormalized count strictly accurate
    const actualCount = updatedPost.likes.length;
    if (updatedPost.likesCount !== actualCount) {
      updatedPost.likesCount = actualCount;
      await updatedPost.save();
    }

    return res.status(200).json({
      liked,
      post: serializePost(updatedPost),
    });
  } catch (error) {
    console.error('Toggle like error:', error);
    return res.status(500).json({ message: 'Could not update like.' });
  }
}

async function addComment(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid post ID.' });
    }

    const text = String(req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({ message: 'Comment text cannot be empty.' });
    }
    if (text.length > 500) {
      return res.status(400).json({
        message: 'Comment cannot exceed 500 characters.',
      });
    }

    const commentDoc = {
      user: req.user._id,
      username: req.user.username,
      avatarColor: req.user.avatarColor || '#2563EB',
      text,
      createdAt: new Date(),
    };

    const updatedPost = await Post.findByIdAndUpdate(
      id,
      {
        $push: { comments: commentDoc },
        $inc: { commentsCount: 1 },
      },
      { new: true }
    );

    if (!updatedPost) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const actualCount = updatedPost.comments.length;
    if (updatedPost.commentsCount !== actualCount) {
      updatedPost.commentsCount = actualCount;
      await updatedPost.save();
    }

    const serialized = serializePost(updatedPost);
    const createdComment = serialized.comments[serialized.comments.length - 1];

    return res.status(201).json({
      message: 'Comment added!',
      comment: createdComment,
      post: serialized,
    });
  } catch (error) {
    console.error('Add comment error:', error);
    return res.status(500).json({ message: 'Could not add comment.' });
  }
}

async function deleteComment(req, res) {
  try {
    const { id, commentId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(commentId)) {
      return res.status(400).json({ message: 'Invalid ID.' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found.' });
    }

    const comment = post.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }

    const isCommentOwner = String(comment.user) === String(req.user._id);
    const isPostOwner = String(post.author) === String(req.user._id);
    if (!isCommentOwner && !isPostOwner) {
      return res.status(403).json({
        message: 'You can only delete your own comments.',
      });
    }

    post.comments.pull(commentId);
    post.commentsCount = post.comments.length;
    await post.save();

    return res.status(200).json({
      message: 'Comment deleted.',
      post: serializePost(post),
    });
  } catch (error) {
    console.error('Delete comment error:', error);
    return res.status(500).json({ message: 'Could not delete comment.' });
  }
}

module.exports = {
  getPosts,
  getPostById,
  createPost,
  deletePost,
  toggleLike,
  addComment,
  deleteComment,
};
