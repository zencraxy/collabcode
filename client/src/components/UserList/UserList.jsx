import React, { useState, useEffect } from 'react';
import { Users, Edit2 } from 'lucide-react';
import { useStore } from '../../store';
import { useSocket } from '../../hooks/useSocket';

export default function UserList() {
  const { users, userId, username, roomId } = useStore();
  const { updateUsername } = useSocket();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(username || '');

  useEffect(() => {
    if (username) {
      setEditName(username);
    }
  }, [username]);

  const handleRenameSubmit = (e) => {
    if (e) e.preventDefault();
    const cleanName = editName.trim();
    if (cleanName && cleanName !== username) {
      updateUsername(roomId, cleanName);
    }
    setIsEditing(false);
  };

  const getInitials = (name) => {
    if (!name) return '?';
    const parts = name.split(/[\s_-]+/);
    const initials = parts.map(p => p.charAt(0)).join('');
    return initials.substring(0, 2).toUpperCase() || name.charAt(0).toUpperCase();
  };

  return (
    <div className="flex flex-col h-1/3 border-b border-earthy-sand dark:border-earthy-sand/15 bg-white dark:bg-[#191d17] p-4 transition-colors duration-200">
      
      {/* Section Header */}
      <div className="flex items-center gap-2 mb-3 text-earthy-bark dark:text-earthy-ivory">
        <Users className="h-4.5 w-4.5 text-earthy-moss dark:text-earthy-sage" />
        <h3 className="text-xs font-bold uppercase tracking-wider text-earthy-bark/50 dark:text-earthy-ivory/50">
          Collaborators ({users.length})
        </h3>
      </div>

      {/* Users Scroll List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
        {users.map((u) => {
          const isMe = u.userId === userId;
          
          return (
            <div 
              key={u.socketId || u.userId}
              className="flex items-center justify-between rounded-lg p-1.5 hover:bg-earthy-linen dark:hover:bg-earthy-shadow/40 transition-colors"
            >
              <div className="flex items-center gap-3">
                {/* Colored Avatar */}
                <div 
                  className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                  style={{ backgroundColor: u.color }}
                >
                  {getInitials(u.username)}
                </div>

                {/* Name Label */}
                {isMe ? (
                  isEditing ? (
                    <form onSubmit={handleRenameSubmit} className="flex items-center">
                      <input
                        type="text"
                        maxLength={15}
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onBlur={handleRenameSubmit}
                        autoFocus
                        className="rounded bg-white dark:bg-earthy-shadow border border-earthy-sand dark:border-earthy-sand/20 px-2 py-0.5 text-xs text-earthy-bark dark:text-earthy-ivory font-bold focus:outline-none focus:border-earthy-moss"
                      />
                    </form>
                  ) : (
                    <span 
                      onClick={() => setIsEditing(true)}
                      title="Click to rename yourself"
                      className="text-sm font-semibold text-earthy-bark dark:text-earthy-ivory truncate max-w-[130px] hover:underline cursor-pointer flex items-center gap-1 group"
                    >
                      {u.username}
                      <span className="ml-1.5 text-[9px] font-bold text-earthy-clay dark:text-earthy-sage bg-earthy-clay/10 dark:bg-earthy-sage/20 px-1.5 py-0.5 rounded uppercase tracking-wider">
                        You
                      </span>
                      <Edit2 className="h-3 w-3 text-earthy-bark/30 group-hover:text-earthy-bark dark:text-earthy-ivory/30 dark:group-hover:text-earthy-ivory opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  )
                ) : (
                  <span className="text-sm font-semibold text-earthy-bark dark:text-earthy-ivory truncate max-w-[130px]">
                    {u.username}
                  </span>
                )}
              </div>

              {/* Colored status indicator dot */}
              <span 
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: u.color }}
                title={`${u.username}'s cursor color`}
              />
            </div>
          );
        })}

        {users.length === 0 && (
          <div className="text-center py-4 text-xs text-earthy-bark/40 dark:text-earthy-ivory/40 font-semibold italic">
            Waiting for users to connect...
          </div>
        )}
      </div>

    </div>
  );
}
