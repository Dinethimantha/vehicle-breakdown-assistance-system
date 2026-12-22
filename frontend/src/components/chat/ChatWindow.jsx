
import { useCallback, useEffect, useRef, useState } from "react";
import {
    MessageCircle,
    Send,
    Search,
    UserRound,
    ArrowLeft,
    RefreshCw,
    Check,
    CheckCheck
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import { getChatSocket } from "../../services/chatSocket";
import "./ChatWindow.css";

function ChatWindow({ role }) {
    const { user, token } = useAuth();

    const isAdmin = role === "admin";

    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageText, setMessageText] = useState("");
    const [loading, setLoading] = useState(true);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [search, setSearch] = useState("");
    const [filterRole, setFilterRole] = useState("all");
    const [error, setError] = useState("");
    const [mobileChatOpen, setMobileChatOpen] = useState(false);

    const messagesEndRef = useRef(null);
    const selectedConversationRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    };

    const getParticipantName = (conversation) => {
        return (
            conversation?.participant?.name ||
            conversation?.participant?.fullName ||
            conversation?.participant?.businessName ||
            "User"
        );
    };

    const formatTime = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const formatDate = (date) => {
        if (!date) return "";

        const messageDate = new Date(date);

        if (messageDate.toDateString() === new Date().toDateString()) {
            return "Today";
        }

        return messageDate.toLocaleDateString([], {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    };

    const fetchAdminConversations = useCallback(async () => {
        if (!isAdmin) return;

        try {
            const params = {
                limit: 100
            };

            if (search.trim()) {
                params.search = search.trim();
            }

            if (filterRole !== "all") {
                params.role = filterRole;
            }

            const response = await api.get("/chat/admin/conversations", {
                params
            });

            setConversations(response.data.conversations || []);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load conversations."
            );
        } finally {
            setLoading(false);
        }
    }, [isAdmin, search, filterRole]);

    const fetchMyConversation = useCallback(async () => {
        if (isAdmin) return;

        try {
            const response = await api.get("/chat/my-conversation");

            const conversation = response.data.conversation;

            if (conversation) {
                setSelectedConversation(conversation);
                selectedConversationRef.current = conversation;
            }

            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your conversation."
            );
        } finally {
            setLoading(false);
        }
    }, [isAdmin]);

    const fetchMessages = useCallback(async (conversationId) => {
        if (!conversationId) return;

        setMessagesLoading(true);

        try {
            const response = await api.get(
                `/chat/${conversationId}/messages`
            );

            setMessages(response.data.messages || []);
            setError("");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load messages."
            );
        } finally {
            setMessagesLoading(false);
        }
    }, []);

    const markAsRead = useCallback(async (conversationId) => {
        if (!conversationId) return;

        try {
            await api.patch(`/chat/${conversationId}/read`);

            setConversations((previous) =>
                previous.map((conversation) =>
                    conversation._id === conversationId
                        ? { ...conversation, unreadByAdmin: 0 }
                        : conversation
                )
            );

            setSelectedConversation((previous) =>
                previous?._id === conversationId
                    ? {
                          ...previous,
                          unreadByParticipant: 0,
                          unreadByAdmin: 0
                      }
                    : previous
            );
        } catch (err) {
            console.error("Failed to mark messages as read:", err);
        }
    }, []);

    const selectConversation = useCallback(async (conversation) => {
        if (!conversation?._id) return;

        setSelectedConversation(conversation);
        selectedConversationRef.current = conversation;
        setMessages([]);
        setMobileChatOpen(true);

        const socket = getChatSocket(token);

        socket?.emit("chat:join-conversation", {
            conversationId: conversation._id
        });

        await fetchMessages(conversation._id);
        await markAsRead(conversation._id);
    }, [token, fetchMessages, markAsRead]);

    useEffect(() => {
        if (isAdmin) {
            fetchAdminConversations();
        } else {
            fetchMyConversation();
        }
    }, [isAdmin, fetchAdminConversations, fetchMyConversation]);

    useEffect(() => {
        if (!isAdmin || !search.trim()) return;

        const timeout = setTimeout(() => {
            fetchAdminConversations();
        }, 350);

        return () => clearTimeout(timeout);
    }, [search, isAdmin, fetchAdminConversations]);

    useEffect(() => {
        if (!token) return;

        const socket = getChatSocket(token);

        if (!socket) return;

        const handleNewMessage = (data) => {
            const incomingMessage = data.message;
            const conversationId = data.conversationId;

            if (!incomingMessage) return;

            if (
                selectedConversationRef.current?._id === conversationId
            ) {
                setMessages((previous) => {
                    const exists = previous.some(
                        (message) => message._id === incomingMessage._id
                    );

                    if (exists) return previous;

                    return [...previous, incomingMessage];
                });

                if (incomingMessage.senderRole !== role) {
                    markAsRead(conversationId);
                }
            }

            if (isAdmin) {
                setConversations((previous) =>
                    previous.map((conversation) =>
                        conversation._id === conversationId
                            ? {
                                  ...conversation,
                                  lastMessage: incomingMessage.message,
                                  lastMessageAt: incomingMessage.createdAt,
                                  unreadByAdmin:
                                      selectedConversationRef.current?._id ===
                                      conversationId
                                          ? 0
                                          : (conversation.unreadByAdmin || 0) + 1
                              }
                            : conversation
                    )
                );

                fetchAdminConversations();
            }
        };

        const handleConversationUpdated = () => {
            if (isAdmin) {
                fetchAdminConversations();
            }
        };

        const handleUnreadUpdated = (data) => {
            if (
                selectedConversationRef.current?._id === data.conversationId
            ) {
                setSelectedConversation((previous) =>
                    previous
                        ? {
                              ...previous,
                              unreadByParticipant:
                                  role === "admin"
                                      ? previous.unreadByParticipant
                                      : data.unreadCount,
                              unreadByAdmin:
                                  role === "admin"
                                      ? data.unreadCount
                                      : previous.unreadByAdmin
                          }
                        : previous
                );
            }

            if (isAdmin) {
                fetchAdminConversations();
            }
        };

        socket.on("chat:new-message", handleNewMessage);
        socket.on("chat:conversation-updated", handleConversationUpdated);
        socket.on("chat:unread-updated", handleUnreadUpdated);

        return () => {
            socket.off("chat:new-message", handleNewMessage);
            socket.off("chat:conversation-updated", handleConversationUpdated);
            socket.off("chat:unread-updated", handleUnreadUpdated);
        };
    }, [
        token,
        role,
        isAdmin,
        fetchAdminConversations,
        markAsRead
    ]);

    useEffect(() => {
        if (!selectedConversation?._id) return;

        const socket = getChatSocket(token);

        socket?.emit("chat:join-conversation", {
            conversationId: selectedConversation._id
        });

        return () => {
            socket?.emit("chat:leave-conversation", {
                conversationId: selectedConversation._id
            });
        };
    }, [selectedConversation?._id, token]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (event) => {
        event.preventDefault();

        const message = messageText.trim();

        if (!message || !selectedConversation || sending) return;

        setSending(true);
        setError("");

        try {
            const response = await api.post(
                `/chat/${selectedConversation._id}/messages`,
                { message }
            );

            const sentMessage = response.data.chatMessage;

            if (sentMessage) {
                setMessages((previous) => {
                    const exists = previous.some(
                        (item) => item._id === sentMessage._id
                    );

                    if (exists) return previous;

                    return [...previous, sentMessage];
                });
            }

            setMessageText("");

            if (isAdmin) {
                fetchAdminConversations();
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Message could not be sent. Please try again."
            );
        } finally {
            setSending(false);
        }
    };

    const getMessageSenderName = (message) => {
        if (message.sender?._id === user?._id) {
            return "You";
        }

        return message.sender?.name || "User";
    };

    const filteredConversations = conversations;

    return (
        <div className="chat-page">
            <div className="chat-page-header">
                <div>
                    <span className="chat-page-eyebrow">
                        {isAdmin ? "ADMINISTRATION" : "SUPPORT CENTER"}
                    </span>

                    <h1>
                        {isAdmin ? "Chat Support" : "Chat with Admin"}
                    </h1>

                    <p>
                        {isAdmin
                            ? "Manage conversations with customers and service providers."
                            : "Contact our administration team for assistance."}
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        className="chat-refresh-button"
                        onClick={fetchAdminConversations}
                        title="Refresh conversations"
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                )}
            </div>

            <div className="chat-container">
                {isAdmin && (
                    <aside
                        className={`chat-conversation-panel ${
                            mobileChatOpen ? "chat-panel-hidden-mobile" : ""
                        }`}
                    >
                        <div className="chat-panel-header">
                            <div>
                                <h2>Conversations</h2>
                                <span>
                                    {conversations.length} conversations
                                </span>
                            </div>
                        </div>

                        <div className="chat-search">
                            <Search size={17} />

                            <input
                                type="text"
                                placeholder="Search conversations..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>

                        <div className="chat-filter-tabs">
                            {[
                                { value: "all", label: "All" },
                                { value: "customer", label: "Customers" },
                                { value: "provider", label: "Providers" }
                            ].map((filter) => (
                                <button
                                    type="button"
                                    key={filter.value}
                                    className={
                                        filterRole === filter.value
                                            ? "active"
                                            : ""
                                    }
                                    onClick={() =>
                                        setFilterRole(filter.value)
                                    }
                                >
                                    {filter.label}
                                </button>
                            ))}
                        </div>

                        <div className="chat-conversation-list">
                            {loading ? (
                                <div className="chat-empty-state">
                                    Loading conversations...
                                </div>
                            ) : filteredConversations.length === 0 ? (
                                <div className="chat-empty-state">
                                    <MessageCircle size={30} />
                                    <p>No conversations found.</p>
                                </div>
                            ) : (
                                filteredConversations.map((conversation) => (
                                    <button
                                        type="button"
                                        key={conversation._id}
                                        className={`chat-conversation-item ${
                                            selectedConversation?._id ===
                                            conversation._id
                                                ? "selected"
                                                : ""
                                        }`}
                                        onClick={() =>
                                            selectConversation(conversation)
                                        }
                                    >
                                        <div className="chat-avatar">
                                            <UserRound size={20} />
                                        </div>

                                        <div className="chat-conversation-info">
                                            <div className="chat-conversation-top">
                                                <strong>
                                                    {getParticipantName(
                                                        conversation
                                                    )}
                                                </strong>

                                                <span>
                                                    {formatTime(
                                                        conversation.lastMessageAt
                                                    )}
                                                </span>
                                            </div>

                                            <div className="chat-conversation-bottom">
                                                <span>
                                                    {conversation.participantRole ===
                                                    "provider"
                                                        ? "Service Provider"
                                                        : "Customer"}
                                                </span>

                                                {(conversation.unreadByAdmin ||
                                                    0) > 0 && (
                                                    <span className="chat-unread-count">
                                                        {conversation.unreadByAdmin >
                                                        99
                                                            ? "99+"
                                                            : conversation.unreadByAdmin}
                                                    </span>
                                                )}
                                            </div>

                                            <p>
                                                {conversation.lastMessage ||
                                                    "Start a conversation"}
                                            </p>
                                        </div>
                                    </button>
                                ))
                            )}
                        </div>
                    </aside>
                )}

                <section
                    className={`chat-message-panel ${
                        isAdmin && !mobileChatOpen
                            ? "chat-message-panel-empty-mobile"
                            : ""
                    }`}
                >
                    {selectedConversation ? (
                        <>
                            <div className="chat-message-header">
                                {isAdmin && (
                                    <button
                                        type="button"
                                        className="chat-back-button"
                                        onClick={() =>
                                            setMobileChatOpen(false)
                                        }
                                    >
                                        <ArrowLeft size={19} />
                                    </button>
                                )}

                                <div className="chat-avatar">
                                    <UserRound size={20} />
                                </div>

                                <div className="chat-header-info">
                                    <h2>
                                        {isAdmin
                                            ? getParticipantName(
                                                  selectedConversation
                                              )
                                            : "Vehicle Assist Admin"}
                                    </h2>

                                    <span>
                                        {isAdmin
                                            ? selectedConversation.participantRole ===
                                              "provider"
                                                ? "Service Provider"
                                                : "Customer"
                                            : "Administration Support"}
                                    </span>
                                </div>
                            </div>

                            <div className="chat-messages">
                                {messagesLoading ? (
                                    <div className="chat-empty-state">
                                        Loading messages...
                                    </div>
                                ) : messages.length === 0 ? (
                                    <div className="chat-welcome">
                                        <div>
                                            <MessageCircle size={32} />
                                        </div>
                                        <h3>Start a conversation</h3>
                                        <p>
                                            Send a message to begin chatting.
                                        </p>
                                    </div>
                                ) : (
                                    messages.map((message, index) => {
                                        const isOwnMessage =
                                            message.sender?._id === user?._id ||
                                            message.sender === user?._id;

                                        const previousMessage =
                                            messages[index - 1];

                                        const showDate =
                                            !previousMessage ||
                                            formatDate(
                                                previousMessage.createdAt
                                            ) !==
                                                formatDate(message.createdAt);

                                        return (
                                            <div key={message._id || index}>
                                                {showDate && (
                                                    <div className="chat-date-divider">
                                                        <span>
                                                            {formatDate(
                                                                message.createdAt
                                                            )}
                                                        </span>
                                                    </div>
                                                )}

                                                <div
                                                    className={`chat-message-row ${
                                                        isOwnMessage
                                                            ? "own-message"
                                                            : "received-message"
                                                    }`}
                                                >
                                                    <div className="chat-message-bubble">
                                                        {!isOwnMessage &&
                                                            isAdmin && (
                                                                <span className="chat-sender-name">
                                                                    {getMessageSenderName(
                                                                        message
                                                                    )}
                                                                </span>
                                                            )}

                                                        <p>{message.message}</p>

                                                        <div className="chat-message-meta">
                                                            <span>
                                                                {formatTime(
                                                                    message.createdAt
                                                                )}
                                                            </span>

                                                            {isOwnMessage && (
                                                                <span>
                                                                    {message.isRead ? (
                                                                        <CheckCheck
                                                                            size={14}
                                                                        />
                                                                    ) : (
                                                                        <Check
                                                                            size={14}
                                                                        />
                                                                    )}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}

                                <div ref={messagesEndRef} />
                            </div>

                            {error && (
                                <div className="chat-inline-error">
                                    {error}
                                </div>
                            )}

                            <form
                                className="chat-message-form"
                                onSubmit={handleSendMessage}
                            >
                                <input
                                    type="text"
                                    placeholder="Type your message..."
                                    value={messageText}
                                    onChange={(event) =>
                                        setMessageText(event.target.value)
                                    }
                                    maxLength={2000}
                                    disabled={sending}
                                />

                                <button
                                    type="submit"
                                    disabled={
                                        !messageText.trim() ||
                                        sending
                                    }
                                    aria-label="Send message"
                                >
                                    <Send size={19} />
                                </button>
                            </form>
                        </>
                    ) : (
                        <div className="chat-welcome">
                            <div>
                                <MessageCircle size={34} />
                            </div>

                            <h3>
                                {isAdmin
                                    ? "Select a conversation"
                                    : "Welcome to Chat Support"}
                            </h3>

                            <p>
                                {isAdmin
                                    ? "Choose a customer or provider to view messages."
                                    : "You can contact the administration team here."}
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {!isAdmin && !selectedConversation && !loading && (
                <div className="chat-inline-error">
                    {error || "Your conversation could not be loaded."}
                </div>
            )}
        </div>
    );
}

export default ChatWindow;
