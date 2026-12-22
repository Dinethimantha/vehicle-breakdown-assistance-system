
const mongoose = require("mongoose");

const ChatConversation = require("../models/ChatConversation");
const ChatMessage = require("../models/ChatMessage");
const ServiceProvider = require("../models/ServiceProvider");
const User = require("../models/User");

const {
    notifyAdmins,
    notifyProvider,
    notifyCustomer
} = require("../utils/notificationUtils");

// Get or create conversation for logged-in customer/provider
const getMyConversation = async (req, res) => {
    try {
        if (!["customer", "provider"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Customer or provider access required."
            });
        }

        let conversation = await ChatConversation.findOne({
            participant: req.user._id,
            participantRole: req.user.role
        });

        if (!conversation) {
            try {
                conversation = await ChatConversation.create({
                    participant: req.user._id,
                    participantRole: req.user.role
                });
            } catch (error) {
                if (error.code !== 11000) {
                    throw error;
                }

                conversation = await ChatConversation.findOne({
                    participant: req.user._id,
                    participantRole: req.user.role
                });
            }
        }

        return res.status(200).json({
            success: true,
            message: "Chat conversation retrieved successfully.",
            conversation
        });

    } catch (error) {
        console.error("Get My Conversation Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve chat conversation."
        });
    }
};

// Get all conversations for administrators
const getAdminConversations = async (req, res) => {
    try {
        if (req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Administrator access required."
            });
        }

        const {
            role,
            search,
            page = 1,
            limit = 20
        } = req.query;

        const pageNumber = Math.max(1, parseInt(page, 10) || 1);
        const limitNumber = Math.min(
            100,
            Math.max(1, parseInt(limit, 10) || 20)
        );

        const filter = {};

        if (role !== undefined) {
            if (!["customer", "provider"].includes(role)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid participant role."
                });
            }

            filter.participantRole = role;
        }

        if (search && search.trim()) {
            const matchingUsers = await User.find({
                role: { $in: ["customer", "provider"] },
                $or: [
                    { name: { $regex: search.trim(), $options: "i" } },
                    { email: { $regex: search.trim(), $options: "i" } },
                    { phone: { $regex: search.trim(), $options: "i" } }
                ]
            }).select("_id");

            filter.participant = {
                $in: matchingUsers.map(user => user._id)
            };
        }

        const totalRecords = await ChatConversation.countDocuments(filter);

        const conversations = await ChatConversation.find(filter)
            .populate("participant", "name email phone role accountStatus")
            .sort({ lastMessageAt: -1, updatedAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber)
            .lean();

        const providerIds = conversations
            .filter(item => item.participantRole === "provider")
            .map(item => item.participant?._id)
            .filter(Boolean);

        const providers = await ServiceProvider.find({
            user: { $in: providerIds }
        }).select("user businessName");

        const providerMap = new Map(
            providers.map(provider => [
                provider.user.toString(),
                provider.businessName
            ])
        );

        const formattedConversations = conversations.map(conversation => ({
            ...conversation,
            businessName:
                conversation.participantRole === "provider"
                    ? providerMap.get(conversation.participant?._id?.toString()) || ""
                    : ""
        }));

        return res.status(200).json({
            success: true,
            message: "Chat conversations retrieved successfully.",
            pagination: {
                currentPage: pageNumber,
                totalPages: Math.ceil(totalRecords / limitNumber),
                totalRecords,
                limit: limitNumber
            },
            conversations: formattedConversations
        });

    } catch (error) {
        console.error("Get Admin Conversations Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve chat conversations."
        });
    }
};

// Get messages of a conversation
const getConversationMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        const conversation = await ChatConversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Chat conversation not found."
            });
        }

        const isAdmin = req.user.role === "admin";

        const isParticipant =
            ["customer", "provider"].includes(req.user.role) &&
            conversation.participant.toString() === req.user._id.toString() &&
            conversation.participantRole === req.user.role;

        if (!isAdmin && !isParticipant) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this conversation."
            });
        }

        const {
            page = 1,
            limit = 50
        } = req.query;

        const pageNumber = Math.max(1, parseInt(page, 10) || 1);
        const limitNumber = Math.min(
            100,
            Math.max(1, parseInt(limit, 10) || 50)
        );

        const totalRecords = await ChatMessage.countDocuments({
            conversation: conversationId
        });

        const messages = await ChatMessage.find({
            conversation: conversationId
        })
            .populate("sender", "name role")
            .sort({ createdAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber)
            .lean();

        messages.reverse();

        return res.status(200).json({
            success: true,
            message: "Chat messages retrieved successfully.",
            conversation,
            pagination: {
                currentPage: pageNumber,
                totalPages: Math.ceil(totalRecords / limitNumber),
                totalRecords,
                limit: limitNumber
            },
            messages
        });

    } catch (error) {
        console.error("Get Conversation Messages Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve chat messages."
        });
    }
};

// Send a message
const sendMessage = async (req, res) => {
    try {
        const { conversationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        if (typeof req.body?.message !== "string") {
            return res.status(400).json({
                success: false,
                message: "Message must be a valid text string."
            });
        }

        const messageText = req.body.message.trim();

        if (!messageText || messageText.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Message must contain between 1 and 2000 characters."
            });
        }

        if (!["admin", "customer", "provider"].includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Chat access is not permitted."
            });
        }

        const conversation = await ChatConversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Chat conversation not found."
            });
        }

        const isAdmin = req.user.role === "admin";

        const isParticipant =
            ["customer", "provider"].includes(req.user.role) &&
            conversation.participant.toString() === req.user._id.toString() &&
            conversation.participantRole === req.user.role;

        if (!isAdmin && !isParticipant) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to send messages in this conversation."
            });
        }

        if (conversation.isClosed) {
            return res.status(403).json({
                success: false,
                message: "This conversation is closed."
            });
        }

        const newMessage = await ChatMessage.create({
            conversation: conversation._id,
            sender: req.user._id,
            senderRole: req.user.role,
            message: messageText
        });

        if (isAdmin) {
            conversation.unreadByParticipant += 1;
        } else {
            conversation.unreadByAdmin += 1;
        }

        conversation.lastMessage = messageText;
        conversation.lastMessageAt = new Date();

        await conversation.save();

        const populatedMessage = await ChatMessage.findById(newMessage._id)
            .populate("sender", "name role")
            .lean();

        const io = req.app.get("io");

        if (io) {
            io.to(`chat:conversation:${conversation._id}`).emit(
                "chat:new-message",
                {
                    conversationId: conversation._id,
                    message: populatedMessage
                }
            );

            if (isAdmin) {
                io.to(`chat:user:${conversation.participant}`).emit(
                    "chat:conversation-updated",
                    {
                        conversationId: conversation._id,
                        lastMessage: messageText,
                        lastMessageAt: conversation.lastMessageAt,
                        unreadCount: conversation.unreadByParticipant
                    }
                );
            } else {
                io.to("chat:admins").emit(
                    "chat:conversation-updated",
                    {
                        conversationId: conversation._id,
                        participant: conversation.participant,
                        participantRole: conversation.participantRole,
                        lastMessage: messageText,
                        lastMessageAt: conversation.lastMessageAt,
                        unreadCount: conversation.unreadByAdmin
                    }
                );
            }
        }

        if (isAdmin) {
            if (conversation.participantRole === "provider") {
                await notifyProvider({
                    providerUserId: conversation.participant,
                    title: "New Chat Message",
                    message: "You have received a new message from the administrator."
                });
            } else {
                await notifyCustomer({
                    customerUserId: conversation.participant,
                    title: "New Chat Message",
                    message: "You have received a new message from the administrator."
                });
            }
        } else {
            await notifyAdmins({
                title: "New Chat Message",
                message: `A ${conversation.participantRole} has sent a new support message.`
            });
        }

        return res.status(201).json({
            success: true,
            message: "Chat message sent successfully.",
            chatMessage: populatedMessage,
            conversation
        });

    } catch (error) {
        console.error("Send Chat Message Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to send chat message."
        });
    }
};

// Mark messages as read
const markConversationAsRead = async (req, res) => {
    try {
        const { conversationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        const conversation = await ChatConversation.findById(conversationId);

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Chat conversation not found."
            });
        }

        const isAdmin = req.user.role === "admin";

        const isParticipant =
            ["customer", "provider"].includes(req.user.role) &&
            conversation.participant.toString() === req.user._id.toString() &&
            conversation.participantRole === req.user.role;

        if (!isAdmin && !isParticipant) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this conversation."
            });
        }

        const senderRole = isAdmin
            ? { $in: ["customer", "provider"] }
            : "admin";

        const result = await ChatMessage.updateMany(
            {
                conversation: conversation._id,
                senderRole,
                isRead: false
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date()
                }
            }
        );

        if (isAdmin) {
            conversation.unreadByAdmin = 0;
        } else {
            conversation.unreadByParticipant = 0;
        }

        await conversation.save();

        const io = req.app.get("io");

        if (io) {
            io.to(`chat:conversation:${conversation._id}`).emit(
                "chat:messages-read",
                {
                    conversationId: conversation._id,
                    readerId: req.user._id,
                    readerRole: req.user.role
                }
            );

            if (isAdmin) {
                io.to(`chat:user:${conversation.participant}`).emit(
                    "chat:unread-updated",
                    {
                        conversationId: conversation._id,
                        unreadCount: conversation.unreadByParticipant
                    }
                );
            } else {
                io.to("chat:admins").emit(
                    "chat:unread-updated",
                    {
                        conversationId: conversation._id,
                        unreadCount: conversation.unreadByAdmin
                    }
                );
            }
        }

        return res.status(200).json({
            success: true,
            message: "Messages marked as read successfully.",
            modifiedCount: result.modifiedCount,
            unreadCount: isAdmin
                ? conversation.unreadByAdmin
                : conversation.unreadByParticipant
        });

    } catch (error) {
        console.error("Mark Chat Messages As Read Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to mark chat messages as read."
        });
    }
};

module.exports = {
    getMyConversation,
    getAdminConversations,
    getConversationMessages,
    sendMessage,
    markConversationAsRead
};
