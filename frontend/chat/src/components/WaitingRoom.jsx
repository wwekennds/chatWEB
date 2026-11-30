import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Button, Input, Heading, VStack, Box, Text } from "@chakra-ui/react";
import { useTheme } from "../contexts/ThemeContext"; // Добавьте этот импорт

export const WaitingRoom = ({ joinChat, user, onLogout }) => {
    const [chatRoom, setChatRoom] = useState("");
    const navigate = useNavigate();
    const { isDark, toggleTheme } = useTheme(); // Добавьте этот хук

    const handleJoinChat = async () => {
        if (chatRoom.trim()) {
            const success = await joinChat(chatRoom.trim());
            if (success) {
                navigate('/chat');
            } else {
                alert("Не удалось подключиться к чату");
            }
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter') {
            handleJoinChat();
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 w-full max-w-md transition-colors duration-300">
                <div className="text-center mb-8">
                    <Heading size="lg" className="text-gray-800 dark:text-white mb-2">
                        Добро пожаловать в чат!
                    </Heading>
                    <Text className="text-gray-600 dark:text-gray-300 mb-4">
                        Вы вошли как: <span className="font-semibold text-purple-600 dark:text-purple-400">{user.login}</span>
                    </Text>
                </div>

                <VStack spacing={6}>
                    <div className="w-full">
                        <label htmlFor="chatRoom" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Название комнаты
                        </label>
                        <Input
                            type="text"
                            id="chatRoom"
                            value={chatRoom}
                            onChange={(e) => setChatRoom(e.target.value)}
                            onKeyPress={handleKeyPress}
                            placeholder="Введите название комнаты"
                            className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white transition-colors duration-300"
                        />
                    </div>

                    <Button
                        colorScheme="purple"
                        onClick={handleJoinChat}
                        isDisabled={!chatRoom.trim()}
                        className="w-full py-3 font-semibold"
                    >
                        Присоединиться к чату
                    </Button>

                    <div className="flex gap-3 w-full">
                        <Button
                            onClick={toggleTheme}
                            colorScheme="gray"
                            variant="outline"
                            className="flex-1 py-3 font-semibold flex items-center justify-center gap-2"
                        >
                            {isDark ? (
                                <>
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
                                    </svg>
                                    Светлая
                                </>
                            ) : (
                                <>
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
                                    </svg>
                                    Темная
                                </>
                            )}
                        </Button>
                        <Button
                            colorScheme="red"
                            variant="outline"
                            onClick={onLogout}
                            className="flex-1 py-3 font-semibold"
                        >
                            Выйти
                        </Button>
                    </div>
                </VStack>

                <Box mt={6} className="text-center">
                    <Text className="text-sm text-gray-500 dark:text-gray-400">
                        Введите название комнаты, чтобы начать общение
                    </Text>
                </Box>
            </div>
        </div>
    );
};