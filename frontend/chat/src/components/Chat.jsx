import { Button, CloseButton, Heading, Input, Box, VStack, Text, Avatar, IconButton } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { Message } from "./Message";
import { useTheme } from "../contexts/ThemeContext";
import { useSoundNotification } from "../hooks/useSoundNotification"; 
import { AttachmentIcon } from "@chakra-ui/icons";

export const Chat = ({ messages, chatRoom, sendMessage, closeChat, user, token, connection }) => {
    const [message, setMessage] = useState("");
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [fileUploading, setFileUploading] = useState(false);
    const messagesEndRef = useRef(null);
    const fileInputRef = useRef(null);
    const { isDark, toggleTheme } = useTheme();
    const { playNotification } = useSoundNotification(); 
    const previousMessagesLength = useRef(0); 

    const API_BASE_URL = 'http://localhost:5172';

    // Функция для загрузки пользователей из комнаты
    const loadOnlineUsers = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/UsersChat/${chatRoom}/users`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const userList = await response.json();
            setOnlineUsers(userList.userInRoom || []);
        } catch (error) {
            console.error('Error loading online users:', error);
        }
    };

    const handleFileUpload = async (event) => {
        const file = event.target.files[0];
        if (!file) return;

        console.log('Выбран файл:', file.name, 'Размер:', file.size);

        // Проверка размера файла (10MB)
        if (file.size > 10 * 1024 * 1024) {
            alert('Файл слишком большой (максимум 10MB)');
            return;
        }

        setFileUploading(true);

        try {
            const formData = new FormData();
            formData.append('file', file);

            console.log('Отправка файла на сервер...');

            const response = await fetch(`${API_BASE_URL}/api/File/upload`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: formData
            });

            console.log('Ответ сервера:', response.status, response.statusText);

            if (!response.ok) {
                const errorText = await response.text();
                console.error('Ошибка сервера:', errorText);
                throw new Error(`Ошибка загрузки: ${response.status} ${response.statusText}`);
            }

            const fileInfo = await response.json();
            console.log('Файл загружен успешно:', fileInfo);
            
            // Отправляем информацию о файле через SignalR
            if (connection) {
                console.log('Отправка через SignalR...', {
                    fileName: fileInfo.fileName,
                    fileUrl: fileInfo.fileUrl,
                    fileSize: fileInfo.fileSize
                });
                
                await connection.invoke("SendFileMessage", fileInfo.fileName, fileInfo.fileUrl, fileInfo.fileSize);
                console.log('Информация о файле отправлена через SignalR');
            } else {
                console.error('SignalR connection не доступен');
            }

        } catch (error) {
            console.error('Error uploading file:', error);
            alert(`Ошибка загрузки файла: ${error.message}`);
        } finally {
            setFileUploading(false);
            // Очищаем input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const formatFileSize = (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    // Обработка получения файлов через SignalR
    useEffect(() => {
        if (connection) {
            const handleReceiveFile = (userName, fileName, fileUrl, fileSize) => {
                console.log('ReceiveFile получен:', { userName, fileName, fileUrl, fileSize });
                
                // Создаем сообщение о файле с временной меткой
                const fileMessage = {
                    userName,
                    message: `📎 ${fileName} (${formatFileSize(fileSize)})`,
                    fileUrl: `${API_BASE_URL}${fileUrl}`,
                    fileName,
                    fileSize,
                    isFile: true,
                    timestamp: new Date().toISOString(),
                    id: `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` // уникальный ID
                };

                console.log('File message created:', fileMessage);
                
                if (userName !== user.login) {
                    playNotification();
                }
            };

            connection.on("ReceiveFile", handleReceiveFile);

            return () => {
                connection.off("ReceiveFile", handleReceiveFile);
            };
        }
    }, [connection, user.login, playNotification, API_BASE_URL]);

    useEffect(() => {
        if (messages.length > previousMessagesLength.current && previousMessagesLength.current > 0) {
            const lastMessage = messages[messages.length - 1];
            if (lastMessage && lastMessage.userName !== user.login) {
                playNotification(); 
            }
        }
        
        previousMessagesLength.current = messages.length;
    }, [messages, user.login, playNotification]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Загружаем пользователей при изменении комнаты
    useEffect(() => {
        if (chatRoom) {
            loadOnlineUsers();
            
            // Обновляем список пользователей каждые 10 секунд
            const interval = setInterval(loadOnlineUsers, 10000);
            return () => clearInterval(interval);
        }
    }, [chatRoom]);

    // Обновляем список пользователей при системных сообщениях
    useEffect(() => {
        const lastMessage = messages[messages.length - 1];
        if (lastMessage && lastMessage.userName === "Admin" && 
            (lastMessage.message.includes("присоединился") || lastMessage.message.includes("покинул"))) {
            // Задержка для обновления после изменения на сервере
            setTimeout(loadOnlineUsers, 500);
        }
    }, [messages]);

    const onSendMessage = () => {
        if (message.trim()) {
            sendMessage(message.trim());
            setMessage("");
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            onSendMessage();
        }
    };

    return (
        <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4 transition-colors duration-300">
            <div className="w-full max-w-6xl bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 transition-colors duration-300 flex gap-6">
                
                {/* Основная область чата */}
                <div className="flex-1 flex flex-col">
                    {/* Header */}
                    <div className="flex flex-row justify-between items-center mb-6 pb-4 border-b border-gray-200 dark:border-gray-700">
                        <div>
                            <Heading size="lg" className="text-gray-800 dark:text-white">
                                {chatRoom}
                            </Heading>
                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                Вы: <span className="font-semibold">{user.login}</span>
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            {/* Кнопка переключения темы */}
                            <button
                                onClick={toggleTheme}
                                className="p-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors duration-200"
                                title={isDark ? "Переключить на светлую тему" : "Переключить на темную тему"}
                            >
                                {isDark ? (
                                    <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
                                    </svg>
                                ) : (
                                    <svg className="w-5 h-5 text-gray-700" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                                    </svg>
                                )}
                            </button>
                            <CloseButton 
                                onClick={closeChat} 
                                size="lg"
                                className="hover:bg-red-100 dark:hover:bg-red-900 rounded-full p-2 transition-colors duration-200"
                            />
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-auto mb-4 border rounded-lg p-4 bg-gray-50 dark:bg-gray-700 dark:border-gray-600 transition-colors duration-300 min-h-[400px]">
                        {messages.length === 0 ? (
                            <div className="flex-1 flex items-center justify-center h-full">
                                <p className="text-gray-500 dark:text-gray-400 text-center">
                                    Пока нет сообщений. Будьте первым, кто напишет в чате!
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {messages.map((messageInfo, index) => (
                                    <Message 
                                        messageInfo={messageInfo} 
                                        key={messageInfo.id || index} 
                                        currentUser={user.login}
                                    />
                                ))}
                            </div>
                        )}
                        <span ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="flex gap-3 items-center">
                        {/* Скрытый input для файлов */}
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            style={{ display: 'none' }}
                            accept="*/*" // Принимаем все типы файлов
                        />
                        
                        {/* Кнопка прикрепления файла */}
                        <IconButton
                            aria-label="Прикрепить файл"
                            icon={<AttachmentIcon />}
                            onClick={() => fileInputRef.current?.click()}
                            isLoading={fileUploading}
                            colorScheme="gray"
                            variant="outline"
                        />
                        
                        <Input
                            type="text"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Введите сообщение..."
                            className="flex-1 py-3 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors duration-300"
                        />
                        <Button 
                            colorScheme="blue" 
                            onClick={onSendMessage}
                            isDisabled={!message.trim()}
                            className="px-6 py-3 font-semibold"
                        >
                            Отправить
                        </Button>
                    </div>
                </div>

                {/* Список онлайн пользователей */}
                <Box 
                    width="300px" 
                    bg={isDark ? "gray.700" : "gray.50"} 
                    borderRadius="lg" 
                    p={4}
                    border="1px"
                    borderColor={isDark ? "gray.600" : "gray.200"}
                >
                    <VStack align="stretch" spacing={4}>
                        <Heading size="md" color={isDark ? "white" : "gray.800"}>
                            Участники ({onlineUsers.length})
                        </Heading>
                        
                        <Box 
                            maxH="400px" 
                            overflowY="auto"
                            css={{
                                '&::-webkit-scrollbar': {
                                    width: '4px',
                                },
                                '&::-webkit-scrollbar-track': {
                                    background: isDark ? '#374151' : '#f3f4f6',
                                },
                                '&::-webkit-scrollbar-thumb': {
                                    background: isDark ? '#6b7280' : '#d1d5db',
                                    borderRadius: '2px',
                                },
                            }}
                        >
                            <VStack align="stretch" spacing={2}>
                                {onlineUsers.map((username, index) => (
                                    <Box
                                        key={index}
                                        display="flex"
                                        alignItems="center"
                                        gap={3}
                                        p={3}
                                        borderRadius="md"
                                        bg={username === user.login ? 
                                            (isDark ? "blue.800" : "blue.100") : 
                                            "transparent"
                                        }
                                        borderLeft="4px"
                                        borderColor={username === user.login ? "blue.500" : "transparent"}
                                    >
                                        <Avatar 
                                            size="sm" 
                                            name={username}
                                            bg={username === user.login ? "blue.500" : "gray.500"}
                                        />
                                        <Text 
                                            fontWeight={username === user.login ? "bold" : "normal"}
                                            color={isDark ? "white" : "gray.800"}
                                        >
                                            {username}
                                            {username === user.login && " (Вы)"}
                                        </Text>
                                    </Box>
                                ))}
                                
                                {onlineUsers.length === 0 && (
                                    <Text 
                                        color={isDark ? "gray.400" : "gray.500"} 
                                        textAlign="center" 
                                        py={4}
                                    >
                                        Нет участников в комнате
                                    </Text>
                                )}
                            </VStack>
                        </Box>
                        
                        {/* Кнопка обновления */}
                        <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={loadOnlineUsers}
                            colorScheme="blue"
                        >
                            Обновить список
                        </Button>
                    </VStack>
                </Box>
            </div>
        </div>
    );
};