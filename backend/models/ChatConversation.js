
const mongoose = require("mongoose");

const chatConversationSchema = new mongoose.Schema(
    {
        participant: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        participantRole: {
            type: String,
            enum: ["customer", "provider"],
            required: true
        },

        lastMessage: {
            type: String,
            default: ""
        },

        lastMessageAt: {
            type: Date,
            default: null
        },

        unreadByAdmin: {
            type: Number,
            default: 0,
            min: 0
        },

        unreadByParticipant: {
            type: Number,
            default: 0,
            min: 0
        },

        isClosed: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

chatConversationSchema.index(
    {
        participant: 1,
        participantRole: 1
    },
    {
        unique: true
    }
);

chatConversationSchema.index({
    lastMessageAt: -1
});

module.exports = mongoose.model(
    "ChatConversation",
    chatConversationSchema
);
