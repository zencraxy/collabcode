import { useEffect, useRef } from 'react';
import { useStore } from '../store';
import { socket } from './useSocket';
import { transformList } from '../utils/ot';

/**
 * Synchronization hook for editor keystrokes using OT state machine.
 * 
 * @param {object} editor - Monaco Editor instance
 * @param {object} monaco - Monaco namespace object
 */
export function useEditorSync(editor, monaco) {
  const { roomId, userId, revision, setRevision, setCode } = useStore();
  
  const revisionRef = useRef(revision);
  const outstandingRef = useRef(null); // List of operations sent but not yet acknowledged
  const pendingRef = useRef([]);      // List of operations accumulated while waiting for ack
  const isApplyingRemoteEditRef = useRef(false);

  // Keep revisionRef in sync with store changes (e.g. on initial join)
  useEffect(() => {
    revisionRef.current = revision;
  }, [revision]);

  useEffect(() => {
    if (!editor || !monaco || !roomId) return;

    const model = editor.getModel();

    // 1. Listen to Local Changes from Monaco
    const changeListener = editor.onDidChangeModelContent((event) => {
      // Avoid reacting to edits applied programmatically from remote sockets
      if (isApplyingRemoteEditRef.current) return;

      const store = useStore.getState();
      const currentRoomId = store.roomId;
      const currentUserId = store.userId;

      if (!currentRoomId || !currentUserId) return;

      const ops = event.changes.map((change) => ({
        offset: change.rangeOffset,
        deleteLength: change.rangeLength,
        insertText: change.text
      }));

      // Update Zustand store's cached code representation
      setCode(model.getValue());

      if (outstandingRef.current === null) {
        // Send immediately
        outstandingRef.current = ops;
        socket.emit('code-change', {
          roomId: currentRoomId,
          revision: revisionRef.current,
          changes: ops,
          userId: currentUserId
        });
      } else {
        // Queue until acknowledgment is received
        pendingRef.current.push(...ops);
      }
    });

    // 2. Handle Server Acknowledgment
    function onCodeChangeAck({ revision: ackRevision, originalChanges, transformedChanges }) {
      const store = useStore.getState();
      revisionRef.current = ackRevision;
      setRevision(ackRevision);
      
      // Clear current outstanding buffer
      outstandingRef.current = null;

      // If we have pending edits, promote them to outstanding and transmit
      if (pendingRef.current.length > 0) {
        outstandingRef.current = [...pendingRef.current];
        pendingRef.current = [];

        socket.emit('code-change', {
          roomId: store.roomId,
          revision: revisionRef.current,
          changes: outstandingRef.current,
          userId: store.userId
        });
      }
    }

    // 3. Handle Remote Edits
    function onRemoteCodeChange({ changes: remoteChanges, revision: newServerRevision, userId: senderId }) {
      const store = useStore.getState();
      const currentUserId = store.userId;
      if (senderId === currentUserId) return; // Skip if self

      let transformedRemote = [...remoteChanges];

      // Transform remote operation against local in-flight edits
      if (outstandingRef.current !== null) {
        const originalRemote = [...transformedRemote];
        // 1. Transform remote against outstanding
        transformedRemote = transformList(transformedRemote, outstandingRef.current, senderId, currentUserId);
        // 2. Transform outstanding against original remote
        outstandingRef.current = transformList(outstandingRef.current, originalRemote, currentUserId, senderId);
      }

      if (pendingRef.current.length > 0) {
        const originalRemote = [...transformedRemote];
        // 1. Transform remote against pending
        transformedRemote = transformList(transformedRemote, pendingRef.current, senderId, currentUserId);
        // 2. Transform pending against original remote
        pendingRef.current = transformList(pendingRef.current, originalRemote, currentUserId, senderId);
      }

      // Apply the transformed remote changes to Monaco
      isApplyingRemoteEditRef.current = true;
      
      const monacoEdits = transformedRemote.map((op) => {
        const startPos = model.getPositionAt(op.offset);
        const endPos = model.getPositionAt(op.offset + op.deleteLength);
        
        return {
          range: new monaco.Range(
            startPos.lineNumber,
            startPos.column,
            endPos.lineNumber,
            endPos.column
          ),
          text: op.insertText || '',
          forceMoveMarkers: true
        };
      });

      // Apply changes via executeEdits to preserve user cursor where possible
      model.executeEdits('remote-sync', monacoEdits);

      isApplyingRemoteEditRef.current = false;
      
      // Update revision values
      revisionRef.current = newServerRevision;
      setRevision(newServerRevision);
      setCode(model.getValue());
    }

    socket.on('code-change-ack', onCodeChangeAck);
    socket.on('code-change', onRemoteCodeChange);

    return () => {
      changeListener.dispose();
      socket.off('code-change-ack', onCodeChangeAck);
      socket.off('code-change', onRemoteCodeChange);
    };
  }, [editor, monaco, roomId, userId, setCode, setRevision]);
}
