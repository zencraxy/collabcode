import { useEffect, useRef } from 'react';
import { useStore } from '../store';
import { socket } from './useSocket';

/**
 * Hook to synchronize cursor positions and display remote cursors.
 * 
 * @param {object} editor - Monaco Editor instance
 * @param {object} monaco - Monaco namespace object
 */
export function useCursorTracking(editor, monaco) {
  const { roomId, userId, username, userColor, remoteCursors } = useStore();
  const decorationsRef = useRef([]); // Store active decoration IDs

  // 1. Listen to Local Cursor Movement
  useEffect(() => {
    if (!editor || !monaco || !roomId || !userId) return;

    const cursorListener = editor.onDidChangeCursorPosition((e) => {
      const position = {
        line: e.position.lineNumber,
        column: e.position.column,
        userId,
        username,
        color: userColor
      };

      // Emit coordinates
      socket.emit('cursor-move', {
        roomId,
        cursorPosition: position
      });
    });

    return () => {
      cursorListener.dispose();
    };
  }, [editor, monaco, roomId, userId, username, userColor]);

  // 2. Render and Sync Remote Cursors
  useEffect(() => {
    if (!editor || !monaco) return;

    const activeUserIds = Object.keys(remoteCursors);
    
    // Create new decorations list
    const newDecorations = [];

    // Inject dynamic CSS rules for cursor color styling
    activeUserIds.forEach((cursorUserId) => {
      const cursor = remoteCursors[cursorUserId];
      const { line, column, username: otherUsername, color } = cursor;

      const styleId = `cursor-style-${cursorUserId}`;
      let styleEl = document.getElementById(styleId);
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = styleId;
        document.head.appendChild(styleEl);
      }

      // Inject cursor line styles and floating name badge styles
      styleEl.innerHTML = `
        .remote-cursor-${cursorUserId} {
          border-left: 2px solid ${color} !important;
          position: relative;
        }
        .remote-cursor-${cursorUserId}::after {
          content: "${otherUsername}";
          position: absolute;
          top: -14px;
          left: 0;
          background-color: ${color};
          color: white;
          font-size: 8px;
          font-weight: 700;
          padding: 1px 4px;
          border-radius: 2px;
          white-space: nowrap;
          pointer-events: none;
          z-index: 50;
          opacity: 0.9;
          line-height: 10px;
          height: 12px;
          animation: fade-out-badge 3s forwards;
          transition: opacity 0.2s ease;
        }
        .remote-cursor-${cursorUserId}:hover::after {
          opacity: 0.95 !important;
        }
      `;

      // Define Range (zero-width character slot)
      const range = new monaco.Range(line, column, line, column);

      newDecorations.push({
        range,
        options: {
          className: `remote-cursor-${cursorUserId}`,
          hoverMessage: { value: `${otherUsername}'s cursor` }
        }
      });
    });

    // Apply the decorations to Monaco
    decorationsRef.current = editor.deltaDecorations(
      decorationsRef.current,
      newDecorations
    );

    // Clean up style blocks of departed users
    return () => {
      // Clean up style tags of users that are no longer in remoteCursors
      const styleTags = document.querySelectorAll('[id^="cursor-style-"]');
      styleTags.forEach((tag) => {
        const idSuffix = tag.id.replace('cursor-style-', '');
        if (!remoteCursors[idSuffix]) {
          tag.remove();
        }
      });
    };
  }, [editor, monaco, remoteCursors]);

  // Cleanup all decorations on unmount
  useEffect(() => {
    return () => {
      if (editor && decorationsRef.current.length > 0) {
        editor.deltaDecorations(decorationsRef.current, []);
      }
      
      // Wipe all style tags
      const styleTags = document.querySelectorAll('[id^="cursor-style-"]');
      styleTags.forEach((tag) => tag.remove());
    };
  }, [editor]);
}
