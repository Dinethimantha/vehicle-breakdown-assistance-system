
const express = require("express");
const router = express.Router();

const {
    getMyConversation,
    getAdminConversations,
    getConversationMessages,
    sendMessage,
    markConversationAsRead
} = require("../controllers/chatController");

const { protect } = require("../middleware/authMiddleware");

router.use(protect);

// Customer / Provider - Get or create own conversation
router.get("/my-conversation", getMyConversation);

// Admin - Get all customer and provider conversations
router.get("/admin/conversations", getAdminConversations);

// Get messages in a conversation
router.get("/:conversationId/messages", getConversationMessages);

// Send a message
router.post("/:conversationId/messages", sendMessage);

// Mark conversation messages as read
router.patch("/:conversationId/read", markConversationAsRead);

module.exports = router;
