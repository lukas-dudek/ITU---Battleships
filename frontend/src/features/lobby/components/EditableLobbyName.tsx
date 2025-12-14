import { useState, useRef, useEffect } from 'react';

interface EditableLobbyNameProps {
    name: string;
    lobbyId: string;
    isCreator: boolean;
    onNameChange: (newName: string) => void;
}

export function EditableLobbyName({
    name,
    isCreator,
    onNameChange,
}: EditableLobbyNameProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [editValue, setEditValue] = useState(name);
    const inputRef = useRef<HTMLInputElement>(null);

    // Update editValue when name prop changes
    useEffect(() => {
        if (!isEditing) {
            setEditValue(name);
        }
    }, [name, isEditing]);

    // Focus input when entering edit mode
    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    const handleDoubleClick = () => {
        if (isCreator) {
            setIsEditing(true);
            setEditValue(name);
        }
    };

    const handleSave = () => {
        const trimmedValue = editValue.trim();
        if (trimmedValue && trimmedValue !== name) {
            onNameChange(trimmedValue);
        }
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditValue(name);
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSave();
        } else if (e.key === 'Escape') {
            handleCancel();
        }
    };

    if (isEditing) {
        return (
            <input
                ref={inputRef}
                type="text"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={handleSave}
                onKeyDown={handleKeyDown}
                maxLength={50}
                className="mt-2 w-full max-w-md rounded-lg border-2 border-brand-mint bg-slate-900/80 px-4 py-2 text-4xl font-bold text-white focus:outline-none focus:ring-2 focus:ring-brand-mint"
            />
        );
    }

    return (
        <h2
            onDoubleClick={handleDoubleClick}
            className={`mt-2 text-4xl font-bold ${isCreator
                    ? 'cursor-pointer transition-colors hover:text-brand-mint group'
                    : ''
                }`}
            title={isCreator ? 'Double-click to edit lobby name' : undefined}
        >
            {name}
            {isCreator && (
                <span className="ml-3 text-xl opacity-0 transition-opacity group-hover:opacity-60">
                    ✏️
                </span>
            )}
        </h2>
    );
}
