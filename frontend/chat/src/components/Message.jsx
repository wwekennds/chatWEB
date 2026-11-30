export const Message = ({ messageInfo, currentUser }) => {
    const isCurrentUser = messageInfo.userName === currentUser;

    const handleFileDownload = () => {
        if (messageInfo.fileUrl) {
            window.open(messageInfo.fileUrl, '_blank');
        }
    };

    return (
        <div className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs lg:max-w-md ${isCurrentUser ? 'order-2' : 'order-1'}`}>
                {!isCurrentUser && (
                    <span className="text-sm text-gray-600 dark:text-gray-300 block mb-1">
                        {messageInfo.userName}
                    </span>
                )}
                <div 
                    className={`
                        p-3 rounded-2xl shadow-sm transition-colors duration-300 cursor-pointer
                        ${isCurrentUser 
                            ? 'bg-blue-500 text-white rounded-br-none' 
                            : 'bg-gray-100 dark:bg-gray-600 text-gray-800 dark:text-white rounded-bl-none'
                        }
                        ${messageInfo.isFile ? 'hover:opacity-80' : ''}
                    `}
                    onClick={messageInfo.isFile ? handleFileDownload : undefined}
                >
                    {messageInfo.message}
                    {messageInfo.isFile && (
                        <div className="mt-2 text-xs opacity-80">
                            📎 Нажмите для скачивания
                        </div>
                    )}
                </div>
                {isCurrentUser && (
                    <span className="text-xs text-gray-500 dark:text-gray-400 block mt-1 text-right">
                        Вы
                    </span>
                )}
            </div>
        </div>
    );
};