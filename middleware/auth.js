const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * @desc    Protect routes / Verify JWT Token
 * @access  Private
 */
exports.protect = async (req, res, next) => {
  let token;

  // Check if token exists in the Authorization header
  // Expected format: "Bearer <actual_token>"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Extract token from "Bearer <token>"
      token = req.headers.authorization.split(' ')[1];

      // Verify token using secret from .env
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Fetch user from DB using ID inside token
      // .select('-password') ensures password isn't attached to req.user
      req.user = await User.findById(decoded.id).select('-password');

      // Proceed to the next middleware or route handler
      next();
    } catch (error) {
      console.error(' Auth Middleware Error:', error.message);
      return res.status(401).json({ message: 'Not authorized, token failed or expired' });
    }
  }

  // If no token is provided
  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token provided' });
  }
};

/**
 * @desc    Restrict access to specific roles (RBAC)
 * @usage   middleware.protect, middleware.restrictTo('admin', 'hospital')
 * @access  Private
 */
exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    // roles is an array, e.g., ['admin', 'hospital']
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Role '${req.user.role}' is not authorized for this action.`,
      });
    }
    next();
  };
};