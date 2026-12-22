
import { io } from "socket.io-client";

let chatSocket = null;
let currentToken = null;

const getSocketUrl = () => {
    return (
        import.meta.env.VITE_API_URL || "http://localhost:5000/api"
    ).replace(/\/api\/?$/, "");
};

export const getChatSocket = (token) => {
    if (!token) {
        return null;
    }

    if (
        chatSocket &&
        currentToken === token &&
        chatSocket.connected
    ) {
        return chatSocket;
    }

    if (chatSocket && currentToken !== token) {
        chatSocket.disconnect();
        chatSocket = null;
    }

    if (!chatSocket) {
        currentToken = token;

        chatSocket = io(getSocketUrl(), {
            auth: {
                token
            },
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionAttempts: Infinity,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000
        });
    }

    return chatSocket;
};

export const disconnectChatSocket = () => {
    if (chatSocket) {
        chatSocket.disconnect();
        chatSocket = null;
        currentToken = null;
    }
};

export const getCurrentChatSocket = () => chatSocket;
