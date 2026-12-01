import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { HubConnectionBuilder } from "@microsoft/signalr";
import { WaitingRoom } from "./components/WaitingRoom.jsx";
import { Chat } from "./components/Chat.jsx";
import Login from "./components/Login.jsx";
import Register from "./components/Register.jsx";
import { ThemeProvider, useTheme } from "./contexts/ThemeContext.jsx";

const AppContent = () => {
    const [connection, setConnection] = useState(null);
    const [messages, setMessages] = useState([]);
    const [chatRoom, setChatRoom] = useState("");
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [loading, setLoading] = useState(true);
    const { theme } = useTheme();

    // Функция для форматирования размера файла
    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    useEffect(() => {
        const savedUser = localStorage.getItem('user');
        const savedToken = localStorage.getItem('token');
        if (savedUser && savedToken) {
            setUser(JSON.parse(savedUser));
            setToken(savedToken);
        } else {
            localStorage.removeItem('user');
            localStorage.removeItem('token');
        }
        setLoading(false);
    }, []);

    const handleLogin = (userData, accessToken) => {
        setUser(userData);
        setToken(accessToken);
        localStorage.setItem('user', JSON.stringify(userData));
        localStorage.setItem('token', accessToken);
    };

    const handleLogout = () => {
        setUser(null);
        setToken(null);
        setConnection(null);
        setMessages([]);
        setChatRoom("");
        localStorage.removeItem('user');
        localStorage.removeItem('token');
    };

    const joinChat = async (chatRoomName) => {
        if (!user || !token) return false;

        var connection = new HubConnectionBuilder()
            .withUrl("http://localhost:5172/chat", {
                accessTokenFactory: () => token
            })
            .withAutomaticReconnect()
            .build();

        // Обработчик текстовых сообщений
        connection.on("ReceiveMessage", (userName, message) => {
            const newMessage = {
                userName,
                message,
                timestamp: new Date().toISOString(),
                id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
            };
            setMessages((messages) => [...messages, newMessage]);
        });

        // Обработчик файловых сообщений
        connection.on("ReceiveFile", (userName, fileName, fileUrl, fileSize) => {
            const fileMessage = {
                userName,
                message: `📎 ${fileName} (${formatFileSize(fileSize)})`,
                fileUrl: `http://localhost:5172${fileUrl}`,
                fileName,
                fileSize,
                isFile: true,
                timestamp: new Date().toISOString(),
                id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
            };
            setMessages((messages) => [...messages, fileMessage]);
        });

        try {
            await connection.start();
            await connection.invoke("JoinChat", chatRoomName);

            setConnection(connection);
            setChatRoom(chatRoomName);
            return true;
        } catch (error) {
            console.log(error);
            return false;
        }
    };

    const sendMessage = async (message) => {
        if (connection) {
            await connection.invoke("SendMessage", message);
        }
    };

    const closeChat = async () => {
        if (connection) {
            await connection.stop();
            setConnection(null);
            setMessages([]);
            setChatRoom("");
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-white dark:bg-gray-900 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 dark:border-blue-400 mx-auto"></div>
                    <p className="mt-4 text-gray-600 dark:text-gray-300">Загрузка...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen transition-colors duration-300 ${
            theme === 'dark' ? 'dark bg-gray-900' : 'bg-gray-100'
        }`}>
            <Router>
                <div className="App">
                    <Routes>
                        <Route 
                            path="/login" 
                            element={
                                !user ? <Login onLogin={handleLogin} /> : <Navigate to="/waiting-room" />
                            } 
                        />
                        <Route 
                            path="/register" 
                            element={
                                !user ? <Register onLogin={handleLogin} /> : <Navigate to="/waiting-room" />
                            } 
                        />
                        <Route 
                            path="/waiting-room" 
                            element={
                                user ? (
                                    <WaitingRoom 
                                        joinChat={joinChat} 
                                        user={user}
                                        onLogout={handleLogout}
                                    />
                                ) : <Navigate to="/login" />
                            } 
                        />
                        <Route 
                            path="/chat" 
                            element={
                                user && connection ? (
                                    <Chat
                                        messages={messages}
                                        sendMessage={sendMessage}
                                        closeChat={closeChat}
                                        chatRoom={chatRoom}
                                        user={user}
                                        token={token}
                                        connection={connection}
                                    />
                                ) : <Navigate to="/waiting-room" />
                            } 
                        />
                        <Route path="/" element={<Navigate to={user ? "/waiting-room" : "/login"} />} />
                    </Routes>
                </div>
            </Router>
        </div>
    );
};

const App = () => {
    return (
        <ThemeProvider>
            <AppContent />
        </ThemeProvider>
    );
};

export default App;